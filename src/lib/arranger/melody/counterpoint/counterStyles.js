/**
 * The notes a counter-line chooses, as data: a new style is one entry.
 * One is left, Over the chords; Species, Jazz (commit 6a203b4), Own rhythm
 * and Folk (pentatonic steps, triads only) were tried by ear and dropped
 * (2026-11-30, 2026-12-01; Folk and Own rhythm are in the commits before
 * 2026-12-01's last). How busy a line is, is its own choice (busyLevels.js). It says
 *   perfect:   the cost of a 5th or octave with the melody (skeleton.js)
 *   guideTone: the cost of not landing on the 3rd or 7th where the chord changes
 * A skeleton note is one of the chord's notes as the chart writes it (7ths
 * too); the notes between walk on the chord's scale.
 */
import { chordScaleFor } from '../../theory/chordScaleFor.js';
import { chordPitchClasses } from '../../theory/chordTypes.js';

// prettier-ignore
export const COUNTER_STYLES = Object.freeze([
	{ id: 'chords', name: 'Over the chords', perfect: 1, guideTone: 2 }
]);

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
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
 * @param {Chord | null} chord null: no chord (N.C.), the key's triad
 * @param {number} key the tonic's pitch class
 */
export function skeletonNotes(chord, key) {
	if (!chord) return TRIAD.map((above) => (key + above) % 12);
	return chordPitchClasses(chord);
}

/**
 * The notes a line's steps walk on over a chord (pitch classes).
 * @param {Chord | null} chord
 * @param {number} key
 */
export function stepNotes(chord, key) {
	if (!chord) return MAJOR_SCALE.map((step) => (key + step) % 12);
	const roles = chordScaleFor({ tonic: key, minor: false }, chord, null).roles;
	return [...roles.keys()].map((above) => (chord.root + above) % 12);
}
