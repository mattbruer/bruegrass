/**
 * The scale to play over one chord of a tune, from createChordScaleObj
 * (chordScaleObject.js): read in the key, with the chords around it. This is
 * what counter-lines and harmonies use in place of a scale picked by the
 * chord's root alone.
 */
import { createChordScaleObj, pitchOfName } from './chordScaleObject.js';

/**
 * @typedef {{ name: string, notes: string[], pitchClasses: number[] }} ScaleOverChord
 *   notes: spelled from the chord's root
 */

/** @type {Map<string, ScaleOverChord | null>} */
const remembered = new Map();

/**
 * @param {string} symbol the chord as written, e.g. "E7"
 * @param {{ key: string, before: string[], after: string[] }} around key: "G", "Em"
 * @returns {ScaleOverChord | null} null when the chord can't be read
 */
export function scaleOverChord(symbol, { key, before, after }) {
	const id = [key, ...before, '|', symbol, '|', ...after].join(' ');
	if (!remembered.has(id)) {
		const { scale } = createChordScaleObj(symbol, {
			key,
			before: before.join(' '),
			after: after.join(' ')
		});
		remembered.set(
			id,
			scale
				? {
						...scale,
						pitchClasses: scale.notes.map((note) => /** @type {number} */ (pitchOfName(note)))
					}
				: null
		);
	}
	return remembered.get(id) ?? null;
}
