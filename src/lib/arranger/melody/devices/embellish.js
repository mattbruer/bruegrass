/**
 * The lead, embellished: short notes added where one note moves to the next,
 * taken from the end of the note before so the tune keeps its shape and
 * lands where it always did (docs/theory/applying-the-theory.md §11).
 *
 * Each way of embellishing is a figure: given a note and the one after, the
 * notes to play in its place (its own pitch first), or null where it doesn't
 * fit. Every added note is either in the scale of the chord it sounds over
 * (stepNotes, the same scale the counter-lines walk) or a half step from the
 * note it leads into, so it fits the harmony of the moment.
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { chordChanges } from '../pad/heldNotes.js';
import { stepNotes } from '../counterpoint/counterStyles.js';
import { chordsAround } from '../../theory/chordsAround.js';
import { chordPitchClasses, isDominantType, readChordName } from '../../theory/chordTypes.js';

/** An added note's length, ticks: an eighth, bluegrass's usual run. */
const STEP = TICKS_PER_QUARTER / 2;
/** A note held this long or longer may be decorated with a neighbour, ticks. */
const LONG = TICKS_PER_QUARTER * 2;
/** "A bit of everything" adds at most one figure in this much time, ticks. */
const MIXED_SPACING = TICKS_PER_QUARTER * 2;

/**
 * @typedef {import('../counterpoint/readLead.js').Lead} Lead
 * @typedef {import('../counterpoint/readLead.js').LeadNote} LeadNote
 * @typedef {import('../pad/heldNotes.js').DrawnNote} DrawnNote
 * @typedef {{ midi: number, length: number }} Piece
 * @typedef {{ scaleAt: (tick: number) => number[], chordAt: (tick: number) => Chord | null, key: Lead['key'] }} Harmony
 * @typedef {{ root: number, tones: number[], dominant: boolean }} Chord pitch classes
 * @typedef {(note: LeadNote, next: LeadNote | null, harmony: Harmony) => Piece[] | null} Figure
 */

/**
 * @param {Lead} lead
 * @param {Set<number>} unbroken ticks a figure mustn't lead into (a repeat, an ending, a new part)
 * @param {string} style an id from EMBELLISH_STYLES (deviceParts.js)
 * @returns {DrawnNote[]}
 */
export function embellishedNotes(lead, unbroken, style) {
	const harmony = harmonyOf(lead);
	const figures = STYLE_FIGURES[style] ?? STYLE_FIGURES.mixed;
	const sparse = style === 'mixed';
	/** @type {DrawnNote[]} */
	const notes = [];
	let lastFigure = -Infinity;
	lead.notes.forEach((note, i) => {
		const following = lead.notes[i + 1];
		const next =
			following && note.start + note.length === following.start && !unbroken.has(following.start)
				? following
				: null;
		const room = !sparse || note.start - lastFigure >= MIXED_SPACING;
		const pieces = room ? firstThatFits(figures, note, next, harmony) : null;
		if (pieces) lastFigure = note.start;
		let start = note.start;
		for (const piece of pieces ?? [{ midi: note.midi, length: note.length }]) {
			notes.push({ midi: piece.midi, start, length: piece.length });
			start += piece.length;
		}
	});
	return notes;
}

/**
 * @param {Figure[]} figures in the order they're tried
 * @param {LeadNote} note
 * @param {LeadNote | null} next
 * @param {Harmony} harmony
 */
function firstThatFits(figures, note, next, harmony) {
	for (const figure of figures) {
		const pieces = figure(note, next, harmony);
		if (pieces) return pieces;
	}
	return null;
}

/**
 * The note held, then these added notes an eighth each up to the next note;
 * null when the note is too short to give them room and still be heard.
 * @param {LeadNote} note
 * @param {number[]} added
 * @returns {Piece[] | null}
 */
function leadingInto(note, added) {
	const held = note.length - added.length * STEP;
	if (added.length === 0 || held < STEP) return null;
	return [{ midi: note.midi, length: held }, ...added.map((midi) => ({ midi, length: STEP }))];
}

/** @type {Figure} Notes filling a gap: the scale's between a 3rd or 4th apart, or a chromatic step between a whole step. */
function passing(note, next, harmony) {
	if (!next) return null;
	const gap = next.midi - note.midi;
	const lastTick = next.start - STEP;
	if (Math.abs(gap) === 2) {
		const between = note.midi + Math.sign(gap);
		return isPassingSemitone(between, note, next, harmony, lastTick)
			? leadingInto(note, [between])
			: null;
	}
	if (Math.abs(gap) < 3 || Math.abs(gap) > 5) return null;
	const scale = harmony.scaleAt(lastTick);
	const added = pitchesBetween(note.midi, next.midi).filter((midi) => scale.includes(midi % 12));
	return added.length > 0 && added.length <= 2 ? leadingInto(note, added) : null;
}

/**
 * Is this half step between two notes a whole step apart one of the chromatic
 * passing notes players reach for: the blues scale's ♭5 between the key's 4th
 * and 5th, or a bebop note (the major 7th between a dominant's root and ♭7, the
 * ♯5 between a major chord's 5th and 6th)?
 * @param {number} between
 * @param {LeadNote} note
 * @param {LeadNote} next
 * @param {Harmony} harmony
 * @param {number} tick when it sounds
 */
function isPassingSemitone(between, note, next, harmony, tick) {
	const { tonic } = harmony.key;
	const pcs = [note.midi, next.midi].map((midi) => (midi - tonic + 120) % 12).sort((a, b) => a - b);
	if (pcs[0] === 5 && pcs[1] === 7) return true;
	const chord = harmony.chordAt(tick);
	if (!chord) return false;
	const above = (between - chord.root + 120) % 12;
	return chord.dominant ? above === 11 : chord.tones.includes((chord.root + 4) % 12) && above === 8;
}

/** @type {Figure} A half step below the next note, or the scale step above it, whichever side the line comes from. */
function approach(note, next, harmony) {
	if (!next || !landsOnChordTone(next, harmony)) return null;
	const from =
		next.midi >= note.midi ? next.midi - 1 : scaleStep(next.midi, 1, harmony, next.start - STEP);
	return from === null || from === note.midi ? null : leadingInto(note, [from]);
}

/** @type {Figure} The next note surrounded: the scale step above it and the half step below, from the side the line comes from. */
function enclosure(note, next, harmony) {
	if (!next || !landsOnChordTone(next, harmony)) return null;
	const above = scaleStep(next.midi, 1, harmony, next.start - STEP);
	if (above === null) return null;
	const below = next.midi - 1;
	const added = next.midi >= note.midi ? [below, above] : [above, below];
	return added[0] === note.midi ? null : leadingInto(note, added);
}

/** @type {Figure} A long note, or one struck again, decorated by the scale step above it and back. */
function neighbour(note, next, harmony) {
	const repeated = next !== null && next.midi === note.midi;
	if (note.length < (repeated ? TICKS_PER_QUARTER : LONG)) return null;
	const upper = scaleStep(note.midi, 1, harmony, note.start + TICKS_PER_QUARTER);
	if (upper === null) return null;
	if (repeated) return leadingInto(note, [upper]);
	const rest = note.length - TICKS_PER_QUARTER - STEP;
	return [
		{ midi: note.midi, length: TICKS_PER_QUARTER },
		{ midi: upper, length: STEP },
		{ midi: note.midi, length: rest }
	];
}

/**
 * The figures each style tries, in order (an id here is kept in songs' V: lines).
 * @type {Record<string, Figure[]>}
 */
const STYLE_FIGURES = {
	mixed: [passing, enclosure, approach, neighbour],
	passing: [passing],
	approach: [approach],
	enclosure: [enclosure],
	neighbour: [neighbour]
};

/**
 * Is the note one of its chord's own (a figure resolves into the harmony)?
 * @param {LeadNote} note
 * @param {Harmony} harmony
 */
function landsOnChordTone(note, harmony) {
	const chord = harmony.chordAt(note.start);
	return chord !== null && chord.tones.includes(note.midi % 12);
}

/**
 * The nearest note of the scale above (direction 1) or below (-1).
 * @param {number} midi
 * @param {1 | -1} direction
 * @param {Harmony} harmony
 * @param {number} tick whose scale
 */
function scaleStep(midi, direction, harmony, tick) {
	const scale = harmony.scaleAt(tick);
	for (let step = 1; step <= 2; step++) {
		const found = midi + direction * step;
		if (scale.includes(found % 12)) return found;
	}
	return null;
}

/** @param {number} from @param {number} to */
function pitchesBetween(from, to) {
	const direction = Math.sign(to - from);
	const between = [];
	for (let midi = from + direction; midi !== to; midi += direction) between.push(midi);
	return between;
}

/**
 * The lead's scale and chord at any tick, read once per chord.
 * @param {Lead} lead
 * @returns {Harmony}
 */
function harmonyOf(lead) {
	const changes = chordChanges(lead);
	const names = changes.map((change) => change.chord);
	const scales = names.map((name, i) => stepNotes(name, chordsAround(names, i), lead.key).notes);
	const indexAt = (/** @type {number} */ tick) =>
		Math.max(
			0,
			changes.findLastIndex((change) => change.start <= tick)
		);
	return {
		key: lead.key,
		scaleAt: (tick) => scales[indexAt(tick)] ?? [],
		chordAt: (tick) => chordOf(lead.chordAt(tick))
	};
}

/**
 * @param {string | null} name
 * @returns {Chord | null}
 */
function chordOf(name) {
	const chord = name ? readChordName(name) : null;
	if (!chord) return null;
	return {
		root: chord.root,
		tones: chordPitchClasses(chord),
		dominant: isDominantType(chord.type)
	};
}
