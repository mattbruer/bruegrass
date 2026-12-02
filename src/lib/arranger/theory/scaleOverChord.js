/**
 * The scale to play over one chord of a tune, from createChordScaleObj
 * (chordScaleObject.js): read in the key, with the chords around it. This is
 * what counter-lines and harmonies use in place of a scale picked by the
 * chord's root alone.
 */
import { createChordScaleObj, pitchOfName } from './chordScaleObject.js';

/**
 * @typedef {{ name: string, notes: string[], pitchClasses: number[], blue: number[] }} ScaleOverChord
 *   notes: spelled from the chord's root; pitchClasses: the scale's and any blue notes;
 *   blue: the blue notes (pitch classes), passing notes the melody may rule out
 */

/** @type {Map<string, ScaleOverChord | null>} */
const remembered = new Map();

/**
 * @param {string} symbol the chord as written, e.g. "E7"
 * @param {{ key: string, before: string[], after: string[], blues?: boolean, melody?: string[] }} around
 *   key: "G", "Em"; blues: with the key's blue notes (chordScaleObject.js); melody: notes heard over it ("F#")
 * @returns {ScaleOverChord | null} null when the chord can't be read
 */
export function scaleOverChord(symbol, { key, before, after, blues = false, melody = [] }) {
	const id = [key, blues, ...melody, '|', ...before, '|', symbol, '|', ...after].join(' ');
	if (!remembered.has(id)) {
		const { scale, blueNotes = [] } = createChordScaleObj(symbol, {
			key,
			before: before.join(' '),
			after: after.join(' '),
			blues,
			melody: melody.join(' ')
		});
		const blue = blueNotes.map((note) => /** @type {number} */ (pitchOfName(note)));
		remembered.set(
			id,
			scale
				? {
						...scale,
						pitchClasses: [
							...scale.notes.map((note) => /** @type {number} */ (pitchOfName(note))),
							...blue
						],
						blue
					}
				: null
		);
	}
	return remembered.get(id) ?? null;
}
