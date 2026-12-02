/**
 * Bluesy: the chords a generated line is written over, heard the way the
 * blues hears them (docs/theory/applying-the-theory.md §10). Every plain
 * major chord becomes a dominant 7th (I7, IV7, V7): in the blues that 7th
 * is colour, not a pull to resolve. The chart is left alone; only the
 * generated lines hear it this way.
 *
 * A IV going home to I passes through the ♯IV°7 on its last beat
 * (C7 C♯°7 | G in G): the bass note climbs C, C♯ to the D of a G/D sound.
 *
 * The melody wins: a chord whose span has the melody on its major 7th
 * (F♯ under a G) stays as written, since a ♭7 would rub against it; the
 * ♯IV°7 comes in only when every melody note on that beat is one of its notes.
 */
import { readChordName } from '../../theory/chordTypes.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

const MAJOR_SEVENTH = 11;
const FOURTH = 5;
const SHARP_FOURTH = 6;
/** The ♯IV°7's notes, semitones above the key's note: C♯ E G B♭ in G. */
const PASSING_DIMINISHED = [6, 9, 0, 3];
/** How long the passing chord lasts, and how long the IV must be for it to fit (quarter notes). */
const PASSING_BEATS = 1;
const SHORTEST_IV = 2;
/** The ♯IV is always a raised note: spelled with sharps (C♯ in G, B in F). */
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** How finely a chord's span is found, and how far to look (quarter notes). */
const STEP = 0.5;
const LOOK = 64;

/**
 * @typedef {import('../harmony/writeHarmonies.js').ChordAt} ChordAt
 * @typedef {import('../counterpoint/readLead.js').Lead} Lead
 * @typedef {{ start: number, end: number, midi: number }} PlayedNote quarter notes from bar 1
 */

/**
 * @param {ChordAt} chordAt the band's chords
 * @param {Lead} lead the line the parts are written from: its melody wins
 * @returns {ChordAt}
 */
export function bluesyChordAt(chordAt, lead) {
	const melody = playedNotes(lead);
	const tonic = lead.key.tonic;
	/** @type {Map<number, string | null>} */
	const remembered = new Map();
	return (time) => {
		if (!remembered.has(time)) remembered.set(time, bluesyAt(chordAt, melody, tonic, time));
		return remembered.get(time) ?? null;
	};
}

/**
 * @param {ChordAt} chordAt
 * @param {PlayedNote[]} melody
 * @param {number} time
 */
function bluesyAt(chordAt, melody, tonic, time) {
	const name = chordAt(time);
	if (!name) return name;
	const span = spanOf(chordAt, time, name);
	if (passesHome(chordAt, melody, tonic, name, span) && time >= span.end - PASSING_BEATS) {
		return `${SHARP_NAMES[(tonic + SHARP_FOURTH) % 12]}dim7`;
	}
	const seventh = withSeventh(name);
	if (!seventh) return name;
	const root = rootOf(name);
	const rubs = heard(melody, span).some((note) => (note.midi - root + 120) % 12 === MAJOR_SEVENTH);
	return rubs ? name : seventh;
}

/**
 * A IV (or IV7) long enough, going to I, with the melody on its last beat
 * all in the ♯IV°7: it passes home through it.
 * @param {ChordAt} chordAt
 * @param {PlayedNote[]} melody
 * @param {number} tonic
 * @param {string} name
 * @param {{ start: number, end: number }} span
 */
function passesHome(chordAt, melody, tonic, name, span) {
	const chord = readChordName(name.split('/')[0]);
	if (!chord || !['', '7'].includes(chord.type.suffix)) return false;
	if ((chord.root - tonic + 12) % 12 !== FOURTH || span.end - span.start < SHORTEST_IV)
		return false;
	const next = chordAt(span.end);
	if (!next || rootOf(next) !== tonic) return false;
	const lastBeat = { start: span.end - PASSING_BEATS, end: span.end };
	return heard(melody, lastBeat).every((note) =>
		PASSING_DIMINISHED.includes((note.midi - tonic + 120) % 12)
	);
}

/** @param {string} name */
function rootOf(name) {
	return readChordName(name.split('/')[0])?.root ?? null;
}

/**
 * @param {PlayedNote[]} melody
 * @param {{ start: number, end: number }} span
 */
function heard(melody, { start, end }) {
	return melody.filter((note) => note.start < end && note.end > start);
}

/**
 * A plain major chord with a dominant 7th added ("G" → "G7", "G/B" → "G7/B"); null for any other.
 * @param {string} name
 */
export function withSeventh(name) {
	const [chord, bass] = name.split('/');
	if (readChordName(chord)?.type.suffix !== '') return null;
	return `${chord}7${bass ? `/${bass}` : ''}`;
}

/**
 * Where the chord sounding at a time starts and ends.
 * @param {ChordAt} chordAt
 * @param {number} time
 * @param {string} name
 */
function spanOf(chordAt, time, name) {
	let start = time;
	while (time - start < LOOK && chordAt(start - STEP) === name) start -= STEP;
	let end = time + STEP;
	while (end - time < LOOK && chordAt(end) === name) end += STEP;
	return { start, end };
}

/**
 * The lead's notes in played time (as the chords are), on each bar's first time through.
 * @param {Lead} lead
 * @returns {PlayedNote[]}
 */
function playedNotes(lead) {
	const bars = lead.score.bars;
	return lead.notes.flatMap((note) => {
		const bar = bars.findLastIndex((each) => each.start <= note.start);
		if (bar < 0 || lead.barTimes[bar] === undefined) return [];
		const start = lead.barTimes[bar] + (note.start - bars[bar].start) / TICKS_PER_QUARTER;
		return [{ start, end: start + note.length / TICKS_PER_QUARTER, midi: note.midi }];
	});
}
