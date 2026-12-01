/**
 * Moving voices of a tune up or down by octaves in the ABC text itself:
 * only each note's octave marks change (C → c → c'), so everything else
 * the piano roll can't edit (grace notes, ornaments, slurs) stays as written.
 */
import { letterInOctave } from '../harmony/abcPitch.js';

/** Text inside a note that isn't a pitch: "chord symbols", !decorations!, +decorations+. */
const NOT_PITCHES = /"[^"]*"|![^!]*!|\+[^+]*\+/g;
const PITCH = /([A-Ga-g])([',]*)/g;

/**
 * @param {string} abc
 * @param {any} tune abcjs's parse of this ABC
 * @param {number[]} voices which voices (0 the melody, as the staves are in order)
 * @param {number} octaves up (+) or down (-)
 */
export function voicesMovedOctaves(abc, tune, voices, octaves) {
	const spans = voices.flatMap((voice) => noteSpans(tune, voice)).sort((a, b) => b.start - a.start);
	let text = abc;
	// From the end, so the earlier notes' places in the text still hold
	for (const { start, end } of spans) {
		text =
			text.slice(0, start) + noteMovedOctaves(text.slice(start, end), octaves) + text.slice(end);
	}
	return text;
}

/**
 * Where each note of one voice is in the text.
 * @param {any} tune
 * @param {number} voice
 */
function noteSpans(tune, voice) {
	return tune.lines
		.flatMap((/** @type {any} */ line) => line.staff?.[voice]?.voices?.[0] ?? [])
		.filter((/** @type {any} */ element) => element.el_type === 'note' && !element.rest)
		.map((/** @type {any} */ element) => ({ start: element.startChar, end: element.endChar }));
}

/**
 * One note's text ("{g}^A2", "[CEG]") with every pitch in it moved.
 * @param {string} note
 * @param {number} octaves
 */
function noteMovedOctaves(note, octaves) {
	let moved = '';
	let from = 0;
	for (const skipped of note.matchAll(NOT_PITCHES)) {
		moved += pitchesMoved(note.slice(from, skipped.index), octaves) + skipped[0];
		from = skipped.index + skipped[0].length;
	}
	return moved + pitchesMoved(note.slice(from), octaves);
}

/**
 * @param {string} text
 * @param {number} octaves
 */
function pitchesMoved(text, octaves) {
	return text.replace(PITCH, (_, letter, marks) =>
		letterInOctave(letter.toUpperCase(), octaveOf(letter, marks) + octaves)
	);
}

/**
 * 0 for the octave from middle C (C to B), 1 for c to b, and so on.
 * @param {string} letter
 * @param {string} marks the ' and , after it
 */
function octaveOf(letter, marks) {
	const base = letter === letter.toLowerCase() ? 1 : 0;
	return base + (marks.match(/'/g)?.length ?? 0) - (marks.match(/,/g)?.length ?? 0);
}
