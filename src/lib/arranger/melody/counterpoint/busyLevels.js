/**
 * How busy a counter-line is, as data: a new level is one entry. Each level
 * says which figures (figures.js) a unit may have in each place of the
 * phrase (its role, figures.js `roleOf`), the likeliest first; a variation
 * picks among them (variations.js).
 *
 * Moving is the rhythm of the Amazing Grace sketch the user chose; Pad holds
 * long notes under the melody, for arranging. Three busier levels (quarters,
 * eighths) were tried and dropped by ear (2026-12-01: "garbage"); they're in
 * the commit before that date's.
 */

/** @typedef {'first' | 'plain' | 'held' | 'highHeld' | 'beforeEnd' | 'afterHigh' | 'beforeHigh' | 'phraseEnd' | 'last'} Role */

// prettier-ignore
export const BUSY_LEVELS = Object.freeze([
	{
		id: 1, name: 'Pad',
		figures: {
			first: ['enter', 'hold'], plain: ['hold'], held: ['hold'], highHeld: ['hold'], beforeEnd: ['hold'],
			afterHigh: ['hold'], beforeHigh: ['hold'], phraseEnd: ['breathe'], last: ['hold']
		}
	},
	{
		id: 2, name: 'Moving',
		figures: {
			first: ['enter', 'walk'], plain: ['walk'], held: ['run', 'walk'], highHeld: ['turn', 'run', 'walk'],
			beforeEnd: ['cadence', 'walk'], afterHigh: ['lean', 'walk'], beforeHigh: ['run', 'walk'],
			phraseEnd: ['breathe'], last: ['hold']
		}
	}
]);

/** A new counter-line's level, until you pick another. */
export const DEFAULT_BUSY = 2;

/** @typedef {typeof BUSY_LEVELS[number]} BusyLevel */

/**
 * @param {number | undefined} id
 * @returns {BusyLevel}
 */
export function busyLevel(id) {
	return (
		BUSY_LEVELS.find((level) => level.id === id) ??
		/** @type {BusyLevel} */ (BUSY_LEVELS.find((level) => level.id === DEFAULT_BUSY))
	);
}
