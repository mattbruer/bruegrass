/**
 * The ways to write a counter-line, to compare by ear, as data: a new style
 * is one entry, and one that loses is one line to delete. Each says
 *   perfect:   the cost of a 5th or octave with the melody (skeleton.js)
 *   guideTone: the cost of not landing on the 3rd or 7th where the chord changes
 *   colour:    the cost of a skeleton note on a tension (a 9th, 13th…), where `tones` allows them
 *   tones:     what a skeleton note may be: 'triad' (root, 3rd, 5th), 'chord' (as the chart writes it,
 *              7ths too) or 'colours' (and the tensions of its chord scale, theory/chordScaleFor.js)
 *   steps:     what the notes between walk on: 'key', 'chord' (the chord's scale) or
 *              'pentatonic' (the key's major pentatonic, with the chord's own notes)
 *   approach:  the last step into a skeleton note: 'scale', or 'chromatic' (a half step)
 *   rhythm:    'plan' (figures.js) or 'apart': chosen against the lines written before it,
 *              or the lead for the first (apartFigures.js)
 *   syncopated: an apart line may come in a beat late, the note before tied over
 */
import { chordScaleFor } from '../../theory/chordScaleFor.js';
import { chordPitchClasses } from '../../theory/chordTypes.js';

// prettier-ignore
export const COUNTER_STYLES = Object.freeze([
	{ id: 'chords', name: 'Over the chords', perfect: 1, guideTone: 2, colour: 0, tones: 'chord', steps: 'chord', approach: 'scale', rhythm: 'plan', syncopated: false },
	{ id: 'species', name: 'Species', perfect: 3, guideTone: 0, colour: 0, tones: 'chord', steps: 'key', approach: 'scale', rhythm: 'plan', syncopated: false },
	{ id: 'apart', name: 'Own rhythm', perfect: 1, guideTone: 2, colour: 0, tones: 'chord', steps: 'chord', approach: 'scale', rhythm: 'apart', syncopated: true },
	{ id: 'folk', name: 'Folk', perfect: 0.5, guideTone: 1, colour: 0, tones: 'triad', steps: 'pentatonic', approach: 'scale', rhythm: 'apart', syncopated: false },
	{ id: 'jazz', name: 'Jazz', perfect: 2, guideTone: 2, colour: 0.5, tones: 'colours', steps: 'chord', approach: 'chromatic', rhythm: 'apart', syncopated: true }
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
 * The notes a skeleton note may be on a chord (pitch classes): its tones, and its colours where the style allows.
 * @param {CounterStyle} style
 * @param {Chord | null} chord null: no chord (N.C.), the key's triad
 * @param {number} key the tonic's pitch class
 * @returns {{ tones: number[], colours: number[] }}
 */
export function skeletonNotes(style, chord, key) {
	if (!chord) return { tones: TRIAD.map((above) => (key + above) % 12), colours: [] };
	const all = chordPitchClasses(chord);
	const tones = style.tones === 'triad' ? all.slice(0, 3) : all;
	if (style.tones !== 'colours') return { tones, colours: [] };
	const colours = [...chordScale(chord, key)]
		.filter(([, role]) => role === 'tension')
		.map(([above]) => (chord.root + above) % 12)
		.filter((pc) => !tones.includes(pc));
	return { tones, colours };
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
	if (style.steps === 'key' || !chord) return inKey(MAJOR_SCALE);
	return [...chordScale(chord, key).keys()].map((above) => (chord.root + above) % 12);
}

/**
 * @param {Chord} chord
 * @param {number} key
 */
function chordScale(chord, key) {
	return chordScaleFor({ tonic: key, minor: false }, chord, null).roles;
}
