import { buildEvents, guitarTuning, midiNote } from '../instruments/guitar.js';
import { guitarChords } from '../instruments/guitarPlan.js';
import { endBeforeStops, sectionsToPlay, stops, withoutStops } from '../chart/noChord.js';
import { DEFAULT_METER, barQuarters, rhythm, slotPositions } from '../chart/timeline.js';
import { melodyEvents, melodyPitch } from '../melody/melody.js';
import { EXTRA_PARTS } from '../melody/extraParts.js';
import { partName } from '../melody/partNames.js';
import { bassPart } from '../bass/songBass.js';
import { mod12 } from '../chart/key.js';
import { chopNotes } from '../instruments/mandolin.js';
import { secondsPerQuarter } from '../chart/tempo.js';

/** Ticks per quarter note. */
const PPQ = 480;

/**
 * Shift from true guitar pitch to the user's Logic sampler mapping: E0.mp3
 * (low E, MIDI 40) sits on the key Logic labels E2 (MIDI 52, middle C = C3).
 */
const GUITAR_OFFSET = 12;
/**
 * Same convention for the mandolin: each note sits on the key Logic labels
 * with its real name, so the open G string (G3, MIDI 55) is on Logic's G3
 * (MIDI 67), ready to map the G0.mp3 sample there.
 */
const MANDO_OFFSET = 12;
/** Same for the bass: the upright's open E (E1, MIDI 28) on Logic's E1 (MIDI 40). */
const BASS_OFFSET = 12;
/** A chop is short; the samples' recorded choke does the rest. */
const CHOP_LENGTH = 0.5; // quarter notes

const GUITAR_CHANNEL = 0;
const BASS_CHANNEL = 1;
const MANDO_CHANNEL = 2;
const MELODY_CHANNEL = 3;
/** General MIDI keeps channel 10 (9 counting from 0) for drums: no tune part goes there. */
const DRUM_CHANNEL = 9;

/*
 * Track names match the Logic instruments they're meant for. A MIDI file
 * can't load a Logic patch, so these are labels; the General MIDI programs
 * (0-based) give other players a sensible default sound.
 */
const GUITAR_TRACK = { name: 'Bluegrass Guitar', program: 25 }; // GM 26: Acoustic Guitar (steel)
const BASS_TRACK = { name: 'Roots Upright', program: 32 }; // GM 33: Acoustic Bass
const MANDO_TRACK = { name: 'Mandolin Chop', program: 25 }; // no GM mandolin; steel guitar is closest
const MELODY_TRACK = { name: 'Melody', program: 25 }; // played on the guitar samples, like Bluegrass Guitar
/* The melody and the extra parts (yours and generated), by mixer channel id, on MIDI channels from MELODY_CHANNEL up */
const TUNE_TRACKS = ['melody', ...EXTRA_PARTS.map((part) => part.id)];
const TUNE_CHANNELS = TUNE_TRACKS.map((_, index) => MELODY_CHANNEL + index).map((channel) =>
	channel >= DRUM_CHANNEL ? channel + 1 : channel
);

/**
 * @typedef {{ tick: number, end: number, note: number, velocity: number }} MidiNote
 */

/**
 * Velocity from a mixer level in dB (0 dB = 100).
 * @param {number} db
 */
export function velocityFromDb(db) {
	if (!Number.isFinite(db)) return 1;
	return Math.max(1, Math.min(127, Math.round(100 * 10 ** (db / 20))));
}

/**
 * One pass of the arrangement as a Standard MIDI File (format 1):
 * a tempo track, the guitar (bass notes + strums, channel 1), a
 * bluegrass bass part (channel 2, see bassline.js), the mandolin chop
 * (channel 3, see mandolin.js) and, when there is one, the ABC melody
 * (channel 4, see melody.js) and each extra part, generated harmony lines
 * included (from channel 5, skipping the drums' 10), on the same
 * guitar-sampler mapping. A part's track is named as the song names it.
 *
 * A file can't start before its first tick, so when the melody has a
 * pickup, everything moves one bar later: the pickup ends that bar and the
 * arrangement starts on the next bar line.
 *
 * @param {import('../chart/timeline.js').Section[]} sections
 * @param {{
 *   capo?: number, transpose?: number, bpm?: number,
 *   melody?: import('../melody/melody.js').Melody | null, tuneDb?: Record<string, number>,
 *   bass?: import('../instruments/bassline.js').BassNote[] | null,
 *   chops?: import('../instruments/chopEdits.js').ChopEdits,
 *   guitar?: import('../instruments/guitarEdits.js').GuitarEdits, style?: string,
 *   partNames?: import('../melody/partNames.js').PartNames
 * }} options bass: the edited bass line, or null for the band's own; tuneDb: the Melody's and each harmony part's fader, by channel id; partNames: the names you gave the parts
 * @returns {Uint8Array}
 */
export function arrangementToMidi(
	sections,
	{
		capo = 0,
		transpose = 0,
		bpm = 120,
		melody = null,
		tuneDb = {},
		bass: writtenBass = null,
		chops = {},
		guitar: guitarEdits = {},
		style,
		partNames = {}
	} = {}
) {
	const shift = transpose; // the capo never changes the sound
	// No-chord bars (N.C.): worked out as if the chord before carried on, then left silent
	const playable = sectionsToPlay(sections);
	const silent = stops(sections);
	const passQuarters = rhythm(sections).quarters;
	const quarter = secondsPerQuarter(bpm);
	/** @template {{ time: number }} T @param {T[]} notes */
	const quiet = (notes) => withoutStops(notes, silent, (note) => note.time / quarter, passQuarters);
	const guitarPlayed = guitarChords(playable, {
		edits: guitarEdits,
		style,
		shift: transpose - capo
	});
	const tuning = guitarTuning(guitarPlayed, capo);
	const events = quiet(
		buildEvents(playable, { chords: guitarPlayed, capo: tuning.capo, bpm }).events
	).map((event) => ({
		...event,
		stop: endBeforeStops(event.time / quarter, event.stop / quarter, silent, passQuarters) * quarter
	}));
	/** @param {number} seconds */
	const toTicks = (seconds) => Math.round((seconds / quarter) * PPQ);

	/** @type {MidiNote[]} */
	const guitar = events.map((event) => ({
		tick: toTicks(event.time),
		end: toTicks(event.stop),
		note: midiNote(event.string, event.fret) + GUITAR_OFFSET + tuning.detune,
		velocity: velocityFromDb(event.levelDb) // the player's touch: booms plucked, strums grazed
	}));

	// Bass player: the edited line, or its own root and fifth
	/** @type {MidiNote[]} */
	const bass = bassPart(sections, { transpose, written: writtenBass }).notes.map((note) => ({
		tick: Math.round(note.beat * PPQ),
		end: Math.round((note.beat + note.length * note.gate) * PPQ),
		note: note.pitch + BASS_OFFSET,
		velocity: note.velocity
	}));

	// Mandolin chops on the off-beats, one note per string, strummed G → E
	/** @type {MidiNote[]} */
	const mando = quiet(chopNotes(playable, { shift: mod12(shift), bpm, edits: chops })).map(
		(note) => ({
			tick: toTicks(note.time),
			end: toTicks(note.time) + Math.round(CHOP_LENGTH * PPQ),
			note: note.pitch + MANDO_OFFSET,
			velocity: velocityFromDb(note.levelDb)
		})
	);

	// The melody, fingered and timed as it plays in the browser, ending with the pass
	const tune = melody
		? melodyEvents(melody, { sections, bpm, shift: transpose, loop: false })
		: null;
	// One track per voice: the melody, then each harmony and extra part it has
	const tuneEvents = tune ? [...tune.intro, ...tune.events] : [];
	const voiceTracks = TUNE_TRACKS.map((id, index) => ({
		track: { name: partName(id, partNames), program: MELODY_TRACK.program },
		channel: TUNE_CHANNELS[index],
		/** @type {MidiNote[]} */
		notes: tuneEvents
			.filter((event) => event.channel === id)
			.map((event) => ({
				tick: toTicks(event.time),
				end: toTicks(event.stop),
				note: melodyPitch(event) + GUITAR_OFFSET,
				velocity: velocityFromDb((tuneDb[id] ?? 0) + event.levelDb)
			}))
	})).filter((voice) => voice.notes.length > 0);

	// A bar of lead-in for the pickup
	const firstMeter = slotPositions(sections)[0]?.meter ?? DEFAULT_METER;
	const lead = tune && tune.intro.length > 0 ? barQuarters(firstMeter) * PPQ : 0;
	/** @param {MidiNote[]} notes */
	const later = (notes) => notes.map((n) => ({ ...n, tick: n.tick + lead, end: n.end + lead }));
	const markers = sectionMarkers(sections).map((m) => ({ ...m, tick: m.tick + lead }));
	// The first time signature also covers the lead-in bar
	const meters = meterChanges(sections).map((m, i) => ({
		...m,
		tick: i === 0 ? 0 : m.tick + lead
	}));

	const title = sections
		.map((section) => section.name)
		.filter(Boolean)
		.join(' / ');

	return writeSmf([
		tempoTrack(bpm, title, markers, meters),
		noteTrack(GUITAR_TRACK, GUITAR_CHANNEL, later(guitar)),
		noteTrack(
			{ ...BASS_TRACK, name: partNames.bass?.trim() || BASS_TRACK.name },
			BASS_CHANNEL,
			later(bass)
		),
		noteTrack(MANDO_TRACK, MANDO_CHANNEL, later(mando)),
		...voiceTracks.map((voice) => noteTrack(voice.track, voice.channel, later(voice.notes)))
	]);
}

/**
 * @param {number} bpm
 * @param {string} title
 * @param {{ tick: number, name: string }[]} markers
 * @param {{ tick: number, meter: import('../chart/timeline.js').Meter }[]} meters
 */
function tempoTrack(bpm, title, markers, meters) {
	const usPerQuarter = Math.round(60_000_000 / bpm);
	const bytes = [
		...metaText(0x03, title || 'Arrangement'),
		...[
			0x00,
			0xff,
			0x51,
			0x03,
			(usPerQuarter >> 16) & 0xff,
			(usPerQuarter >> 8) & 0xff,
			usPerQuarter & 0xff
		]
	];

	// Time signatures (FF 58) wherever the meter changes, and markers (FF 06),
	// which Logic and most DAWs import as markers
	/** @type {{ tick: number, data: number[] }[]} */
	const events = [
		...meters.map(({ tick, meter }) => ({
			tick,
			// numerator, denominator as a power of 2, clocks per click, 32nds per quarter
			data: [0xff, 0x58, 0x04, meter.beats, Math.log2(meter.unit), (24 * 4) / meter.unit, 8]
		})),
		...markers.map(({ tick, name }) => {
			const text = [...new TextEncoder().encode(name)];
			return { tick, data: [0xff, 0x06, ...vlq(text.length), ...text] };
		})
	].sort((a, b) => a.tick - b.tick);

	let last = 0;
	for (const event of events) {
		bytes.push(...vlq(event.tick - last), ...event.data);
		last = event.tick;
	}

	bytes.push(0x00, 0xff, 0x2f, 0x00);
	return bytes;
}

/**
 * A marker at the first chord of each section, named after it.
 * @param {{ name?: string, measures: string[][] }[]} sections
 * @returns {{ tick: number, name: string }[]}
 */
function sectionMarkers(sections) {
	/** @type {{ tick: number, name: string }[]} */
	const markers = [];
	const slots = slotPositions(sections);
	slots.forEach((slot, k) => {
		if (k === 0 || slot.section !== slots[k - 1].section) {
			markers.push({
				tick: slot.start * PPQ,
				name: slot.sectionName || `Section ${slot.section + 1}`
			});
		}
	});
	return markers;
}

/**
 * A time signature at the start, then at every bar where it changes.
 * @param {import('../chart/timeline.js').Section[]} sections
 */
function meterChanges(sections) {
	/** @type {{ tick: number, meter: import('../chart/timeline.js').Meter }[]} */
	const changes = [];
	for (const slot of slotPositions(sections)) {
		const previous = changes.at(-1)?.meter;
		if (previous && previous.beats === slot.meter.beats && previous.unit === slot.meter.unit)
			continue;
		changes.push({ tick: slot.barStart * PPQ, meter: slot.meter });
	}
	return changes;
}

/**
 * @param {{ name: string, program: number }} track
 * @param {number} channel 0–15
 * @param {MidiNote[]} notes
 */
function noteTrack({ name, program }, channel, notes) {
	/** @type {{ tick: number, on: boolean, note: number, velocity: number }[]} */
	const messages = notes.flatMap((n) => [
		{ tick: n.tick, on: true, note: n.note, velocity: n.velocity },
		{ tick: Math.max(n.end, n.tick + 1), on: false, note: n.note, velocity: 0 }
	]);
	// Note-offs before note-ons on the same tick so repeated pitches retrigger cleanly
	messages.sort((a, b) => a.tick - b.tick || Number(a.on) - Number(b.on));

	const bytes = [...metaText(0x03, name), 0x00, 0xc0 | channel, program & 0x7f];
	let last = 0;
	for (const message of messages) {
		bytes.push(...vlq(message.tick - last));
		bytes.push((message.on ? 0x90 : 0x80) | channel, message.note & 0x7f, message.velocity & 0x7f);
		last = message.tick;
	}
	bytes.push(0x00, 0xff, 0x2f, 0x00);
	return bytes;
}

/**
 * Delta-time 0 meta event carrying text.
 * @param {number} type
 * @param {string} text
 */
function metaText(type, text) {
	const data = [...new TextEncoder().encode(text)];
	return [0x00, 0xff, type, ...vlq(data.length), ...data];
}

/**
 * MIDI variable-length quantity.
 * @param {number} value
 */
function vlq(value) {
	const bytes = [value & 0x7f];
	while ((value >>= 7) > 0) bytes.unshift((value & 0x7f) | 0x80);
	return bytes;
}

/** @param {number} n */
function u32(n) {
	return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

/** @param {number[][]} tracks */
function writeSmf(tracks) {
	const header = [
		0x4d,
		0x54,
		0x68,
		0x64,
		...u32(6),
		0,
		1,
		0,
		tracks.length,
		(PPQ >> 8) & 0xff,
		PPQ & 0xff
	];
	const body = tracks.flatMap((track) => [0x4d, 0x54, 0x72, 0x6b, ...u32(track.length), ...track]);
	return new Uint8Array([...header, ...body]);
}
