/**
 * Where each instrument naturally plays, as MIDI at the pitch it sounds,
 * which is how the piano roll shows it (the upright's open E is E1, 28). A
 * new instrument is one entry.
 * @typedef {import('../melody/roll/pitchRows.js').RowRange} RowRange
 */

/** The upright's open E up to the octave G on its G string, without thumb position. */
export const UPRIGHT_RANGE = { lowest: 28, highest: 55 };

/** The cello's open C (C2, sounding) up to the G two octaves above its G string, without thumb position. */
export const CELLO_RANGE = { lowest: 36, highest: 67 };

/**
 * @param {number} midi
 * @param {RowRange} range
 */
export function isOutside(midi, range) {
	return midi < range.lowest || midi > range.highest;
}
