/**
 * Everything the band plays for a song, as plain data: every note of every
 * instrument, in seconds, with the sample each one needs. Nothing here makes
 * sound (band.js does that), so the same notes feed live playback
 * (playback/livePlayback.js) and an exported file (export/renderSong.js).
 *
 * Looping (live): notes repeat; the guitar's ringing notes wrap into the
 * next repeat, and the guitar and bass line each span several passes so
 * they vary.
 * Not looping (export): exactly one pass, the last chord ringing on, like the
 * MIDI file.
 */
import { buildEvents, guitarTuning, sampleUrl, touch } from './guitar.js';
import { guitarChords } from './guitarPlan.js';
import { bassEvents } from './upright.js';
import { bassPart } from '../bass/songBass.js';
import { bassVoiceOf } from './bassVoices.js';
import { chopNotes, mandoSampleUrl } from './mandolin.js';
import { mod12 } from '../chart/key.js';
import { rhythm } from '../chart/timeline.js';
import { endBeforeStops, sectionsToPlay, stops, withoutStops } from '../chart/noChord.js';
import { secondsPerQuarter } from '../chart/tempo.js';
import { SWING_STRAIGHT, swungTime } from '../chart/swing.js';
import { tempoClock } from '../chart/tempoCurve.js';

/**
 * @typedef {ReturnType<typeof preparePerformance>} Performance
 * @typedef {{ time: number }} TimedNote
 */

/**
 * @param {import('../chart/timeline.js').Section[]} sections
 * @param {{
 *   bpm?: number, capo?: number, transpose?: number, loop?: boolean,
 *   melody?: import('../melody/melody.js').MelodyPart | null,
 *   bass?: import('./bassline.js').BassNote[] | null, offset?: number,
 *   bassVoice?: import('./bassVoices.js').BassVoice,
 *   chops?: import('./chopEdits.js').ChopEdits,
 *   guitar?: import('./guitarEdits.js').GuitarEdits,
 *   swing?: number, style?: string,
 *   tempoCurve?: import('../chart/tempoCurve.js').TempoPoint[]
 * }} options
 *   capo: the guitar's only, it never changes the sound; transpose: the Key, semitones for every instrument;
 *   melody: from melodyEvents() for these sections at this tempo (looping
 *   to match), played on the guitar samples, each voice through its own
 *   channel (Melody, or a harmony part's);
 *   bass: the song's edited bass line (BassState.written), or null for the
 *   band's own; bassVoice: what the bass plays on (the mix's; the upright when
 *   not given), whose range the band's own line is written in; offset: where these sections start in the song (quarters),
 *   for the edited bass and chops; chops: the mandolin chops you've changed; guitar: what you've changed about the guitar's chords;
 *   swing: how long-short the eighths are (chart/swing.js), for every instrument;
 *   style: the song's (styles/styles.js), for the guitar's shapes so far;
 *   tempoCurve: the tempo lane's points (chart/tempoCurve.js), a ritard say
 */
export function preparePerformance(
	written,
	{
		bpm = 120,
		capo = 0,
		transpose = 0,
		loop = true,
		melody = null,
		bass = null,
		bassVoice = bassVoiceOf(undefined),
		offset = 0,
		chops = {},
		guitar = {},
		swing = SWING_STRAIGHT,
		style,
		tempoCurve = []
	} = {}
) {
	// Every part is written at the song's steady tempo, then each note's time is swung and bent by the tempo lane, once, here
	const quarter = secondsPerQuarter(bpm);
	const passQuarters = rhythm(written).quarters;
	const clock = tempoClock(tempoCurve, bpm, passQuarters, offset);
	/** @param {number} seconds at the steady tempo */
	const timeOnTheClock = (seconds) => clock.secondsAt(swungTime(seconds, quarter, swing) / quarter);
	/** @template {{ time: number, stop: number }} T @param {T[]} notes */
	const onTheClock = (notes) =>
		notes.map((note) => ({
			...note,
			time: timeOnTheClock(note.time),
			stop: timeOnTheClock(note.stop)
		}));
	const steadyPass = passQuarters * quarter;
	const passLength = clock.passSeconds;
	const shift = transpose;
	// No-chord bars (N.C.): every part is worked out as if the chord before
	// carried on, then the notes starting in them are left out
	const sections = sectionsToPlay(written);
	const silent = stops(written);
	/** @template {{ time: number }} T @param {T[]} notes */
	const quiet = (notes) => withoutStops(notes, silent, (note) => note.time / quarter, passQuarters);

	// Guitar: the shapes for the Key less the capo, played with the capo (resampling only if the neck runs out)
	const guitarPlayed = guitarChords(sections, {
		edits: guitar,
		offset,
		style,
		shift: transpose - capo
	});
	const tuning = guitarTuning(guitarPlayed, capo);
	const built = buildEvents(sections, { chords: guitarPlayed, bpm, capo: tuning.capo, loop });
	const guitarPeriod = clock.secondsAt(built.duration / quarter);
	const events = onTheClock(
		quiet(built.events).map((event) => ({
			...event,
			stop:
				endBeforeStops(event.time / quarter, event.stop / quarter, silent, passQuarters) * quarter
		}))
	);

	// Bass and mandolin work in concert pitch and pick their own register
	const concert = { bpm, shift: mod12(shift) };
	const bassLine = bassEvents(
		bassPart(written, {
			transpose,
			written: bass,
			offset,
			passes: loop ? 2 : 1,
			range: bassVoice.range
		}),
		{ bpm }
	);
	const chopped = quiet(chopNotes(sections, { ...concert, edits: chops, offset })).map((note) => ({
		...note,
		time: timeOnTheClock(note.time)
	}));
	const bassNotes = bassLine.notes.map((note) => {
		const time = timeOnTheClock(note.time);
		return { ...note, time, duration: timeOnTheClock(note.time + note.duration) - time };
	});

	if (melody && loop && Math.abs(melody.period - steadyPass) > 1e-6) {
		throw new Error('The melody was prepared for a different arrangement or tempo');
	}

	return {
		bpm,
		quarter,
		/** The song's time (quarters) to seconds and back, the tempo lane's bends included. */
		clock,
		/** One pass of the arrangement, in seconds. */
		passLength,
		guitar: {
			events,
			urls: events.map((event) => sampleUrl(event.string, event.fret)),
			/** When looping, the guitar repeats every this many seconds (it spans several passes). */
			period: loop ? guitarPeriod : passLength,
			/** Any transposition the capo can't reach is made by resampling. */
			rate: 2 ** (tuning.detune / 12),
			/** A lighter pick stroke at faster tempos (level, filter, attack). */
			feel: touch(bpm)
		},
		mandolin: {
			chops: chopped,
			urls: chopped.map((note) => mandoSampleUrl(note.course, note.fret))
		},
		bass: {
			voice: bassVoice,
			notes: loop ? bassNotes : bassNotes.filter((note) => note.time < passLength),
			/** The bass line repeats every this many seconds (the band's own spans several passes). */
			period: bassLine.passes * passLength
		},
		melody: melody
			? {
					events: onTheClock(melody.events),
					/** The pickup before bar 1 (negative times). */
					intro: onTheClock(melody.intro),
					/** How long the band waits for the pickup, in seconds. */
					leadIn: -clock.secondsAt(-melody.leadIn / quarter)
				}
			: null
	};
}
