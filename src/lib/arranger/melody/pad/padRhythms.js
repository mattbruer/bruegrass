/**
 * How a pad is struck, as data (kept in the pad's V: line as `busy=`; a new
 * way is one entry). `hits` says where in a bar of `beats` quarters a chord
 * sounds and for how long, both in quarters; null holds it as long as the
 * chord lasts.
 */

/** @param {number} beats */
const beatsOf = (beats) => Array.from({ length: beats }, (_, beat) => beat);

export const PAD_RHYTHMS = Object.freeze([
	{ id: 1, name: 'Held', hits: null },
	{
		id: 2,
		name: 'Backbeat',
		/** Beats 2 and 4 (2 and 3 in a bar of three). */
		hits: (/** @type {number} */ beats) =>
			beatsOf(beats)
				.filter((beat) => (beats % 2 === 0 ? beat % 2 === 1 : beat > 0))
				.map((beat) => ({ at: beat, length: 0.5 }))
	},
	{
		id: 3,
		name: 'Offbeats',
		/** The "and" of every beat. */
		hits: (/** @type {number} */ beats) =>
			beatsOf(beats).map((beat) => ({ at: beat + 0.5, length: 0.5 }))
	}
]);

/** @typedef {(typeof PAD_RHYTHMS)[number]} PadRhythm */

/**
 * @param {number | undefined} id
 * @returns {PadRhythm}
 */
export function padRhythm(id) {
	return PAD_RHYTHMS.find((each) => each.id === id) ?? PAD_RHYTHMS[0];
}
