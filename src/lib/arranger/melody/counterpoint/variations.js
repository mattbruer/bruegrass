/**
 * A counter-line's variation: another choice among the figures its busy
 * level allows (busyLevels.js), the same every time for the same number, so
 * a line you like can always be written again. Variation 1 is the level's
 * own order. The variations count through every combination of choices,
 * like an odometer: the plain bars (most of the line) change first, so the
 * next variation is the one you hear most; none repeats until all have been.
 * A variation chooses once per role, not per bar, so bars in the same place
 * in the phrase keep the same figure: the line's motif. Plain bars take
 * turns between two figures, a figure and its answer.
 */

/** @typedef {import('./busyLevels.js').Role} Role */

/** The roles in the order a variation changes them: the most heard first. */
const ROLE_ORDER = /** @type {Role[]} */ ([
	'plain',
	'held',
	'phraseEnd',
	'first',
	'beforeHigh',
	'highHeld',
	'afterHigh',
	'beforeEnd',
	'last'
]);

/**
 * The figure names for a unit, in the order to try them.
 * @param {Record<Role, string[]>} figures the level's names for every role, likeliest first
 * @param {Role} role
 * @param {number} variation 1 and up
 * @param {number} bar the unit's bar
 * @returns {string[]}
 */
export function variationOrder(figures, role, variation, bar) {
	const names = figures[role];
	const answer = role === 'plain' ? bar % 2 : 0;
	return rotated(names, choiceFor(figures, role, variation) + answer);
}

/**
 * Which of its role's figures a variation starts from: the role's digit
 * when the variation is counted in every role's number of choices.
 * @param {Record<Role, string[]>} figures
 * @param {Role} role
 * @param {number} variation
 */
function choiceFor(figures, role, variation) {
	let left = Math.max(0, variation - 1);
	for (const each of ROLE_ORDER) {
		const count = figures[each].length;
		if (each === role) return left % count;
		left = Math.floor(left / count);
	}
	return 0;
}

/**
 * @param {string[]} names
 * @param {number} by
 */
function rotated(names, by) {
	const start = by % names.length;
	return [...names.slice(start), ...names.slice(0, start)];
}
