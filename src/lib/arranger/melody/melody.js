/**
 * Melody: a tune written in ABC notation (parsed by abcjs), played on the
 * guitar samples alongside the arrangement.
 *
 * The two are written separately and only meet in time: both count quarter
 * notes from the first downbeat. The melody's bar 1 starts with the
 * arrangement's bar 1, at the arranger's tempo (the ABC's Q: is ignored),
 * and it loops with the arrangement. A pickup (anacrusis) plays before the
 * band comes in, and again at the end of each pass, leading back to the top.
 * If the two don't add up to the same length they still start together; the
 * melody is cut at the end of each pass, or leaves a gap.
 */
import { MAX_FRET, midiNote, strumOffsets } from '../instruments/guitar.js';
import { rhythm } from '../chart/timeline.js';
import { MELODY_CHANNEL, voiceChannels } from './harmony/partChannels.js';
import { secondsPerQuarter } from '../chart/tempo.js';
import { ARTICULATIONS } from '../instruments/articulation.js';
import { slurredInto } from './slurs.js';
import { withGracesAsCuts, withoutGraces } from './graceNotes.js';

/*
 * Register. Guitar music is written an octave above where it sounds, so a
 * fiddle tune's G (G4 in ABC) is played on the open G string (G3).
 */
const MELODY_OCTAVE = -12;
const LOWEST = midiNote(0, 0); // open low E
const HIGHEST_SAMPLE = midiNote(5, MAX_FRET); // high e, 12th fret
/** Above the highest sample, notes are resampled up from it (at most this far, then an octave down). */
const MAX_RESAMPLE = 7;

/*
 * Left hand. The hand sits in a position covering HAND_SPAN frets (index
 * finger on `hand`) and plays each note on whichever string needs the least
 * shifting, staying low on the neck when it can. Open strings are always
 * in reach, as in bluegrass melody playing.
 */
const HOME_FRET = 1; // first position
const HAND_SPAN = 4; // frets under the fingers without shifting
const SHIFT_COST = 1; // per fret the hand moves
const HEIGHT_COST = 0.1; // per fret up the neck, so low positions win ties
const OPEN_STRING_COST = 0.3;

/* Touch */
const MELODY_LEVEL_DB = -2;
const ACCENT_VELOCITY = 105; // abcjs's downbeat velocity: plays at MELODY_LEVEL_DB
const VELOCITY_DEPTH = 1; // 1 = follow abcjs's accents as written, 0 = all even
const GATE = 0.95; // fraction of its written length a note rings (unless its string is needed)
const MOST_GATED = 0.1; // seconds at most a note stops early, so a long held note (a pad's) rings to the next chord
const SEPARATION = 0.04; // seconds a note running into the next of its voice stops before it, so two notes are heard

/**
 * @typedef {{
 *   time: number, length: number, pitch: number, volume: number, channel: string,
 *   hammered?: boolean, startChar?: number
 * }} MelodyNote
 *   time/length in quarter notes from bar 1's downbeat (pickup notes are
 *   negative); pitch is MIDI as written (60 = middle C); volume 0–127;
 *   channel: the mixer channel its voice plays through (see harmony/partChannels.js);
 *   hammered: a slur leads into it, so it isn't picked again (slurs.js);
 *   startChar: where it's written in the ABC (none: a grace note)
 * @typedef {{ notes: MelodyNote[], pickup: number, length: number }} Melody
 *   pickup: quarters before bar 1; length: quarters from bar 1 to the last note's end
 * @typedef {{
 *   time: number, stop: number, stringStop: number, string: number, fret: number, rate: number, levelDb: number,
 *   written: number, channel: string, articulation: import('../instruments/articulation.js').ArticulationId
 * }} MelodyEvent
 *   seconds; rate: playback rate for notes above the highest sample;
 *   written: the pitch as the piano roll shows it, moved by the Key setting
 *   (string, fret and rate are the guitar's, folded into its range);
 *   articulation: plucked, hammered when a slur leads into it, or grazed when strummed in a stack
 * @typedef {{ events: MelodyEvent[], intro: MelodyEvent[], leadIn: number, period: number }} MelodyPart
 *   events: one pass, 0 ≤ time < period, sorted; intro: the pickup before
 *   the first pass (negative times); leadIn: seconds the band waits for it
 */

/**
 * The melody of a tune parsed by abcjs (renderAbc or parseOnly), with
 * repeats and endings played out. Every voice is included, each on its
 * own channel, so harmony parts play too; chord symbols are left to the
 * arrangement.
 * @param {import('abcjs').TuneObject} tune
 * @returns {Melody}
 */
export function melodyFromTune(tune) {
	return melodyOf(tune, withGracesAsCuts);
}

/**
 * The melody as written, for writing it out again (sections/playedOut.js):
 * repeats played out as melodyFromTune does, but grace notes left out and
 * each note at its written time and length.
 * @param {import('abcjs').TuneObject} tune
 * @returns {Melody}
 */
export function writtenMelody(tune) {
	return melodyOf(tune, withoutGraces);
}

/**
 * @param {import('abcjs').TuneObject} tune
 * @param {(voice: MelodyNote[]) => MelodyNote[]} graces what becomes of grace notes
 * @returns {Melody}
 */
function melodyOf(tune, graces) {
	const audio = tune.setUpAudio({ chordsOff: true });
	const channels = voiceChannels(tune);
	const hammered = slurredInto(tune);
	const voices = audio.tracks.map((track, index) =>
		graces(trackNotes(track, channels[index] ?? MELODY_CHANNEL, hammered))
	);
	// The first voice is the melody: harmony parts may start differently
	const pickup = pickupLength(tune, voices[0] ?? []);
	const notes = voices
		.flat()
		.map((note) => ({ ...note, time: note.time - pickup }))
		.sort((a, b) => a.time - b.time || a.pitch - b.pitch);
	const length = Math.max(0, ...notes.map((note) => note.time + note.length));
	return { notes, pickup, length };
}

/**
 * One voice's notes as abcjs plays them (setUpAudio's track).
 * @param {any[]} track
 * @param {string} channel
 * @param {Set<number>} hammered where the notes a slur leads into start
 * @returns {MelodyNote[]}
 */
function trackNotes(track, channel, hammered) {
	return track
		.filter((item) => item.cmd === 'note')
		.map((item) => ({
			time: item.start * 4,
			length: item.duration * 4,
			pitch: item.pitch,
			volume: item.volume,
			channel,
			hammered: hammered.has(item.startChar),
			startChar: item.startChar
		}));
}

/**
 * Quarters of music before the first bar line, when that's less than a full
 * bar. (abcjs's own getPickupLength misses a pickup written after a `|:`.)
 * @param {import('abcjs').TuneObject} tune
 * @param {{ time: number, startChar?: number }[]} notes
 */
function pickupLength(tune, notes) {
	const firstBar = firstBarLine(tune);
	if (firstBar === null) return 0;
	const after = notes.filter((note) => (note.startChar ?? -1) >= firstBar).map((note) => note.time);
	const meter = tune.getMeterFraction();
	const bar = meter.den ? (meter.num * 4) / meter.den : 4;
	// With nothing to measure by (only rests, or bar 1 empty), ask abcjs
	const firstAfter = after.length === 0 ? Infinity : Math.min(...after);
	const pickup = firstAfter < bar ? firstAfter : tune.getPickupLength() * 4;
	return pickup > 0 && pickup < bar - 1e-9 ? pickup : 0;
}

/**
 * Where (as a character in the ABC) the first bar line after some music is.
 * @param {import('abcjs').TuneObject} tune
 * @returns {number | null}
 */
function firstBarLine(tune) {
	let music = false;
	for (const line of tune.lines) {
		for (const item of line.staff?.[0]?.voices?.[0] ?? []) {
			if (item.el_type === 'note') music = true;
			else if (item.el_type === 'bar' && music) return item.startChar;
		}
	}
	return null;
}

/**
 * Turn the melody into guitar notes for one pass of the arrangement (or of
 * a loop region within it).
 * @param {Melody} melody
 * @param {{
 *   sections: import('../chart/timeline.js').Section[], offset?: number, bpm?: number, shift?: number,
 *   loop?: boolean
 * }} options sections: what's playing; offset: quarters of the full
 *   arrangement before it (for a loop region); shift: semitones to move
 *   the melody: the Key setting (the ABC is in the chart's key, and the
 *   capo never moves it); loop: repeat the pickup
 *   at the end of the pass, leading back to the top (off for a single pass
 *   that just ends, like the MIDI export)
 * @returns {MelodyPart}
 */
export function melodyEvents(melody, { sections, offset = 0, bpm = 120, shift = 0, loop = true }) {
	const { quarters } = rhythm(sections);
	const quarter = secondsPerQuarter(bpm);
	const period = quarters * quarter;
	// The pickup leads into bar 1, so it belongs only to a pass that starts there
	const from = offset === 0 ? -melody.pickup : 0;

	const notes = melody.notes
		.map((note) => ({ ...note, time: note.time - offset }))
		.filter((note) => note.time >= from - 1e-9 && note.time < quarters - 1e-9)
		.map((note) => ({ ...note, length: Math.min(note.length, quarters - note.time) }));

	const fingered = finger(notes, shift);
	const comingRound = loop ? notes.filter((note) => note.time < 0) : [];
	const followers = [
		...notes,
		...comingRound.map((note) => ({ ...note, time: note.time + quarters }))
	];
	/** @type {MelodyEvent[]} */
	const all = notes.map((note, i) => {
		const articulation = note.hammered ? 'hammer' : 'pluck';
		return {
			time: note.time * quarter,
			stop: Math.min(
				(note.time + note.length) * quarter -
					Math.min(MOST_GATED, note.length * (1 - GATE) * quarter),
				nextInVoice(note, followers) * quarter - Math.min(SEPARATION, (note.length * quarter) / 4)
			),
			...fingered[i],
			written: note.pitch + shift,
			channel: note.channel,
			articulation: /** @type {import('../instruments/articulation.js').ArticulationId} */ (
				articulation
			),
			levelDb:
				MELODY_LEVEL_DB +
				ARTICULATIONS[articulation].levelDb +
				VELOCITY_DEPTH * 20 * Math.log10(Math.max(1, note.volume) / ACCENT_VELOCITY)
		};
	});
	strumStacks(all, bpm);
	all.sort((a, b) => a.time - b.time);
	cutOnStringReuse(all);

	const intro = all.filter((event) => event.time < 0);
	const wrapped = (loop ? intro : []).map((event) => ({
		...event,
		time: event.time + period,
		stop: event.stop + period
	}));
	const events = [...all.filter((event) => event.time >= 0), ...wrapped].sort(
		(a, b) => a.time - b.time
	);
	cutOnStringReuse(events);

	return { events, intro, leadIn: intro.length > 0 ? -intro[0].time : 0, period };
}

/**
 * When the next note of this note's voice starts, in quarters (Infinity if none).
 * @param {MelodyNote} note
 * @param {MelodyNote[]} notes every note that may follow it, the pickup coming round included
 */
function nextInVoice(note, notes) {
	const later = notes.filter(
		(other) => other.channel === note.channel && other.time > note.time + 1e-9
	);
	return Math.min(Infinity, ...later.map((other) => other.time));
}

/**
 * Notes that start together in one voice (a double stop, a chord) are
 * strummed, not struck at once: a downstroke, low string first, by the
 * same right hand as the band's guitar, so the faster the tempo the
 * tighter the strum, and grazed, not plucked. Changes the notes in place.
 * @param {MelodyEvent[]} events sorted by time
 * @param {number} bpm
 */
function strumStacks(events, bpm) {
	/** @type {Map<string, MelodyEvent[]>} */
	const stacks = new Map();
	for (const event of events) {
		const key = `${event.channel} ${event.time}`;
		stacks.set(key, [...(stacks.get(key) ?? []), event]);
	}
	for (const stack of stacks.values()) {
		if (stack.length < 2) continue;
		const offsets = strumOffsets(
			stack.map((event) => event.string),
			bpm
		);
		stack.forEach((event, i) => {
			event.time += offsets[i];
			event.articulation = 'graze';
			event.levelDb += ARTICULATIONS.graze.levelDb;
		});
	}
}

/**
 * The true pitch (MIDI, 60 = middle C) a melody note sounds at.
 * @param {MelodyEvent} event
 */
export function melodyPitch(event) {
	return midiNote(event.string, event.fret) + Math.round(12 * Math.log2(event.rate));
}

/** The guitar sounds the tune an octave below the way it's written (and the piano roll shows it). */
const GUITAR_SOUNDS_BELOW = 12;

/**
 * The note a tune instrument plays: the band's guitar plays it where its
 * fingering put it (folded into its range); every other instrument plays it
 * as the piano roll shows it.
 * @param {MelodyEvent} event
 * @param {boolean} onGuitar
 */
export function pitchToPlay(event, onGuitar) {
	return onGuitar ? melodyPitch(event) + GUITAR_SOUNDS_BELOW : event.written;
}

/**
 * Pick a string and fret for each note (sorted by time), keeping the hand
 * near where it is and giving notes that sound together different strings.
 * @param {MelodyNote[]} notes
 * @param {number} shift semitones
 * @returns {{ string: number, fret: number, rate: number }[]}
 */
export function finger(notes, shift) {
	let hand = HOME_FRET;
	/** @type {{ time: number, strings: Set<number> }} */
	let chord = { time: NaN, strings: new Set() };

	return notes.map((note) => {
		if (note.time !== chord.time) chord = { time: note.time, strings: new Set() };
		let pitch = note.pitch + MELODY_OCTAVE + shift;
		while (pitch < LOWEST) pitch += 12;
		while (pitch > HIGHEST_SAMPLE + MAX_RESAMPLE) pitch -= 12;

		if (pitch > HIGHEST_SAMPLE) {
			chord.strings.add(5);
			return { string: 5, fret: MAX_FRET, rate: 2 ** ((pitch - HIGHEST_SAMPLE) / 12) };
		}

		let best = null;
		for (let string = 0; string < 6; string++) {
			const fret = pitch - midiNote(string, 0);
			if (fret < 0 || fret > MAX_FRET || chord.strings.has(string)) continue;
			const cost =
				fret === 0 ? OPEN_STRING_COST : SHIFT_COST * reach(hand, fret) + HEIGHT_COST * fret;
			if (!best || cost < best.cost) best = { string, fret, cost };
		}
		// Every string is taken by the chord: double up on the nearest one
		if (!best) {
			const string = [5, 4, 3, 2, 1, 0].find((s) => pitch - midiNote(s, 0) >= 0) ?? 0;
			best = { string, fret: Math.min(MAX_FRET, pitch - midiNote(string, 0)), cost: 0 };
		}
		// Shift only as far as needed to bring the fret under a finger
		if (best.fret > 0 && best.fret < hand) hand = best.fret;
		if (best.fret >= hand + HAND_SPAN) hand = best.fret - HAND_SPAN + 1;
		chord.strings.add(best.string);
		return { string: best.string, fret: best.fret, rate: 1 };
	});
}

/**
 * How many frets the hand must move for a finger to reach `fret`.
 * @param {number} hand index finger's fret
 * @param {number} fret
 */
function reach(hand, fret) {
	if (fret < hand) return hand - fret;
	if (fret >= hand + HAND_SPAN) return fret - (hand + HAND_SPAN - 1);
	return 0;
}

/**
 * On a guitar, a string playing again cuts off its previous note. Only
 * notes of the same voice share strings: each voice is its own guitar.
 * Sets `stringStop`, which only a guitar plays to (band.js); `stop` stays
 * as written.
 * @param {MelodyEvent[]} events sorted by time
 */
function cutOnStringReuse(events) {
	events.forEach((event, i) => {
		const next = events
			.slice(i + 1)
			.find(
				(other) =>
					other.channel === event.channel &&
					other.string === event.string &&
					other.time > event.time
			);
		event.stringStop = next ? Math.min(event.stop, next.time) : event.stop;
	});
}
