/**
 * The ways to write a counter-line, to compare by ear, as data: a new style
 * is one entry, and one that loses is one line to delete (Species and Jazz
 * went, 2026-11-30; Jazz's tensions and chromatic approaches are in commit 6a203b4). Each says
 *   perfect:   the cost of a 5th or octave with the melody (skeleton.js)
 *   guideTone: the cost of not landing on the 3rd or 7th where the chord changes
 *   tones:     what a skeleton note may be: 'triad' (root, 3rd, 5th) or 'chord' (as the chart writes it, 7ths too)
 *   steps:     what the notes between walk on: 'chord' (the chord's scale, theory/chordScaleFor.js)
 *              or 'pentatonic' (the key's major pentatonic, with the chord's own notes)
 *   rhythm:    'plan' (figures.js) or 'apart': chosen against the lines written before it,
 *              or the lead for the first (apartFigures.js)
 *   syncopated: an apart line may come in a beat late, the note before tied over
 */
import { chordScaleFor } from '../../theory/chordScaleFor.js';
import { chordPitchClasses } from '../../theory/chordTypes.js';

// prettier-ignore
export const COUNTER_STYLES = Object.freeze([
	{ id: 'chords', name: 'Over the chords', perfect: 1, guideTone: 2, tones: 'chord', steps: 'chord', rhythm: 'plan', syncopated: false },
	{ id: 'apart', name: 'Own rhythm', perfect: 1, guideTone: 2, tones: 'chord', steps: 'chord', rhythm: 'apart', syncopated: true },
	{ id: 'folk', name: 'Folk', perfect: 0.5, guideTone: 1, tones: 'triad', steps: 'pentatonic', rhythm: 'apart', syncopated: false }
]);

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_PENTATONIC = [0, 2, 4, 7, 9];
const TRIAD = [0, 4, 7];

/**
 * @typedef {typeof COUNTER_STYLES[number]} CounterStyle
 * @typedef {{ root: number, type: import('../../theory/chordTypes.js').ChordType }} Chord
 */

/**
 * @param {string} id
 * @returns {CounterStyle}
 */
export function counterStyle(id) {
	return COUNTER_STYLES.find((style) => style.id === id) ?? COUNTER_STYLES[0];
}

/**
 * The notes a skeleton note may be on a chord (pitch classes).
 * @param {CounterStyle} style
 * @param {Chord | null} chord null: no chord (N.C.), the key's triad
 * @param {number} key the tonic's pitch class
 */
export function skeletonNotes(style, chord, key) {
	if (!chord) return TRIAD.map((above) => (key + above) % 12);
	const all = chordPitchClasses(chord);
	return style.tones === 'triad' ? all.slice(0, 3) : all;
}

/**
 * The notes a line's steps walk on over a chord (pitch classes).
 * @param {CounterStyle} style
 * @param {Chord | null} chord
 * @param {number} key
 */
export function stepNotes(style, chord, key) {
	const inKey = (/** @type {number[]} */ steps) => steps.map((step) => (key + step) % 12);
	if (style.steps === 'pentatonic') {
		const own = chord ? chordPitchClasses(chord).slice(0, 3) : [];
		return [...new Set([...inKey(MAJOR_PENTATONIC), ...own])];
	}
	if (!chord) return inKey(MAJOR_SCALE);
	const roles = chordScaleFor({ tonic: key, minor: false }, chord, null).roles;
	return [...roles.keys()].map((above) => (chord.root + above) % 12);
}
