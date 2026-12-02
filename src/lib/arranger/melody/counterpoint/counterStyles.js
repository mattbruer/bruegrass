/**
 * The notes a counter-line chooses, as data: a new style is one entry.
 * One is left, Over the chords; Species, Jazz (commit 6a203b4), Own rhythm
 * and Folk (pentatonic steps, triads only) were tried by ear and dropped
 * (2026-11-30, 2026-12-01; Folk and Own rhythm are in the commits before
 * 2026-12-01's last). How busy a line is, is its own choice (busyLevels.js). It says
 *   perfect:   the cost of a 5th or octave with the melody (skeleton.js)
 *   guideTone: the cost of not landing on the 3rd or 7th where the chord changes
 * A skeleton note is one of the chord's notes as the chart writes it (7ths
 * too); the notes between walk on the chord's scale, which depends on where
 * the chord goes (E7 → Am in G is V7/II: Mixolydian b13, book p. 20), from
 * theory/chordScaleObject.js.
 */
import { scaleOverChord } from '../../theory/scaleOverChord.js';
import { chordPitchClasses } from '../../theory/chordTypes.js';

// prettier-ignore
export const COUNTER_STYLES = Object.freeze([
	{ id: 'chords', name: 'Over the chords', perfect: 1, guideTone: 2 }
]);

const PITCH_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];
const MAJOR_TRIAD = [0, 4, 7];
const MINOR_TRIAD = [0, 3, 7];

/**
 * @typedef {typeof COUNTER_STYLES[number]} CounterStyle
 * @typedef {{ root: number, type: import('../../theory/chordTypes.js').ChordType }} Chord
 * @typedef {{ tonic: number, minor: boolean }} PlainKey tonic: pitch class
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
 * @param {PlainKey} key
 */
export function skeletonNotes(chord, key) {
	if (!chord)
		return (key.minor ? MINOR_TRIAD : MAJOR_TRIAD).map((above) => (key.tonic + above) % 12);
	return chordPitchClasses(chord);
}

/**
 * The notes a line's steps walk on over a chord (pitch classes): its scale
 * read in the key with the chords around it, so an extended dominant, a
 * ii–V chain or a borrowed chord gets the scale it has there. Bluesy, it
 * hears the melody over the chord too (it wins) and adds the key's blue notes.
 * @param {string | null} symbol the chord as written (null: no chord)
 * @param {{ before: string[], after: string[] }} around the different chords either side
 * @param {PlainKey} key
 * @param {number[] | null} [bluesOver] bluesy, with the melody heard over the chord (pitch classes)
 * @returns {{ notes: number[], blue: number[] }} blue: the blue notes among them
 */
export function stepNotes(symbol, around, key, bluesOver = null) {
	const keyScale = (key.minor ? MINOR_SCALE : MAJOR_SCALE).map((step) => (key.tonic + step) % 12);
	if (!symbol) return { notes: keyScale, blue: [] };
	const scale = scaleOverChord(symbol, {
		...around,
		key: keyName(key),
		...(bluesOver && { blues: true, melody: bluesOver.map((pc) => PITCH_NAMES[pc]) })
	});
	return { notes: scale?.pitchClasses ?? keyScale, blue: scale?.blue ?? [] };
}

/** @param {PlainKey} key e.g. "G", "Em" */
function keyName({ tonic, minor }) {
	return PITCH_NAMES[tonic] + (minor ? 'm' : '');
}
