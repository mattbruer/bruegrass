/**
 * The small figures a counter-line's skeleton notes sit in
 * (docs/theory/applying-the-theory.md §7, step 4), as data: a new figure
 * is one entry. Each is written for a unit of 2, 3 or 4 beats: a list of
 * [beats, what] where what is
 *   'sk'      the unit's skeleton note
 *   'rest'
 *   'toward'  a step towards the next skeleton note (several in a row walk there)
 *   a number  that many steps of the scale from the skeleton note (-1 a step below)
 * From the Amazing Grace sketch the user chose; the busier figures (steps
 * and on) for the busy levels (busyLevels.js).
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { busyLevel } from './busyLevels.js';
import { variationOrder } from './variations.js';

/** @typedef {[number, 'sk' | 'rest' | 'toward' | number][]} Figure */

/** @type {Record<string, Record<number, Figure>>} */
// prettier-ignore
export const FIGURES = {
	rest: { 1: [[1, 'rest']], 2: [[2, 'rest']], 3: [[3, 'rest']], 4: [[4, 'rest']] },
	hold: { 1: [[1, 'sk']], 2: [[2, 'sk']], 3: [[3, 'sk']], 4: [[4, 'sk']] },
	// a long note and a step towards the next: the line's everyday walk
	walk: { 2: [[1, 'sk'], [1, 'toward']], 3: [[2, 'sk'], [1, 'toward']], 4: [[3, 'sk'], [1, 'toward']] },
	// in a beat late, at the start
	enter: { 2: [[1, 'rest'], [1, 'sk']], 3: [[1, 'rest'], [2, 'sk']], 4: [[1, 'rest'], [3, 'sk']] },
	// a breath where a phrase ends
	breathe: { 2: [[1, 'sk'], [1, 'rest']], 3: [[2, 'sk'], [1, 'rest']], 4: [[3, 'sk'], [1, 'rest']] },
	// eighths walking to the next note, while the melody holds
	run: {
		2: [[1, 'sk'], [0.5, 'toward'], [0.5, 'toward']],
		3: [[2, 'sk'], [0.5, 'toward'], [0.5, 'toward']],
		4: [[2, 'sk'], [1, 'toward'], [0.5, 'toward'], [0.5, 'toward']]
	},
	// round the high point: down a 3rd and back (A, F♯ G, A)
	turn: { 3: [[1, 'sk'], [0.5, -2], [0.5, -1], [1, 'sk']], 4: [[2, 'sk'], [0.5, -2], [0.5, -1], [1, 'sk']] },
	// leaning in from a step above, just after the high point
	lean: { 2: [[1, 1], [1, 'sk']], 3: [[1, 1], [2, 'sk']], 4: [[1, 1], [3, 'sk']] },
	// stepping down into the last note
	cadence: { 3: [[2, 'sk'], [0.5, -1], [0.5, -2]], 4: [[3, 'sk'], [0.5, -1], [0.5, -2]] },
	// quarters walking to the next note
	steps: { 2: [[1, 'sk'], [1, 'toward']], 3: [[1, 'sk'], [1, 'toward'], [1, 'toward']], 4: [[1, 'sk'], [1, 'toward'], [1, 'toward'], [1, 'toward']] },
	// up a 3rd, then walking on
	arch: { 2: [[1, 'sk'], [1, 2]], 3: [[1, 'sk'], [1, 2], [1, 'toward']], 4: [[1, 'sk'], [1, 2], [1, 1], [1, 'toward']] },
	// a step up and back
	neighbour: { 2: [[1, 'sk'], [1, 1]], 3: [[1, 'sk'], [1, 1], [1, 'sk']], 4: [[1, 'sk'], [1, 1], [1, 'sk'], [1, 'toward']] },
	enterSteps: { 2: [[1, 'rest'], [1, 'sk']], 3: [[1, 'rest'], [1, 'sk'], [1, 'toward']], 4: [[1, 'rest'], [1, 'sk'], [1, 'toward'], [1, 'toward']] },
	breatheSteps: { 2: [[1, 'sk'], [1, 'rest']], 3: [[1, 'sk'], [1, 'toward'], [1, 'rest']], 4: [[1, 'sk'], [1, 'toward'], [1, 'toward'], [1, 'rest']] },
	// quarters, then eighths running in
	quarterRun: {
		2: [[1, 'sk'], [0.5, 'toward'], [0.5, 'toward']],
		3: [[1, 'sk'], [1, 'toward'], [0.5, 'toward'], [0.5, 'toward']],
		4: [[1, 'sk'], [1, 'toward'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward']]
	},
	// a skip up a 3rd in eighths, then walking
	skipRun: {
		2: [[0.5, 'sk'], [0.5, 2], [1, 'toward']],
		3: [[0.5, 'sk'], [0.5, 2], [1, 1], [1, 'toward']],
		4: [[0.5, 'sk'], [0.5, 2], [1, 1], [1, 'toward'], [0.5, 'toward'], [0.5, 'toward']]
	},
	// eighths up the chord and back, then into the next note
	roll: {
		2: [[0.5, 'sk'], [0.5, 2], [0.5, 'toward'], [0.5, 'toward']],
		3: [[0.5, 'sk'], [0.5, 2], [0.5, 4], [0.5, 2], [0.5, 'toward'], [0.5, 'toward']],
		4: [[0.5, 'sk'], [0.5, 2], [0.5, 4], [0.5, 2], [0.5, 'sk'], [0.5, -1], [0.5, 'toward'], [0.5, 'toward']]
	},
	// eighths round the note, then running in
	turnRun: {
		2: [[0.5, 'sk'], [0.5, 1], [0.5, 'toward'], [0.5, 'toward']],
		3: [[0.5, 'sk'], [0.5, 1], [0.5, 'sk'], [0.5, -1], [0.5, 'toward'], [0.5, 'toward']],
		4: [[0.5, 'sk'], [0.5, 1], [0.5, 'sk'], [0.5, -1], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward']]
	},
	// a quarter, then a scale run in eighths
	scaleRun: {
		2: [[1, 'sk'], [0.5, 'toward'], [0.5, 'toward']],
		3: [[1, 'sk'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward']],
		4: [[1, 'sk'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward'], [0.5, 'toward']]
	},
	enterRun: {
		2: [[1, 'rest'], [0.5, 'sk'], [0.5, 'toward']],
		3: [[1, 'rest'], [0.5, 'sk'], [0.5, 2], [0.5, 'toward'], [0.5, 'toward']],
		4: [[1, 'rest'], [0.5, 'sk'], [0.5, 2], [0.5, 1], [0.5, 'sk'], [0.5, 'toward'], [0.5, 'toward']]
	},
	breatheRun: {
		2: [[0.5, 'sk'], [0.5, 1], [1, 'rest']],
		3: [[0.5, 'sk'], [0.5, 2], [0.5, 1], [0.5, 'sk'], [1, 'rest']],
		4: [[0.5, 'sk'], [0.5, 2], [0.5, 1], [0.5, 'sk'], [0.5, -1], [0.5, 'sk'], [1, 'rest']]
	}
};

/** Figures that decorate: with two lines, only the one below plays them. */
const DECORATIONS = ['run', 'turn', 'cadence'];

/**
 * @typedef {{ decorates: boolean, eighths: boolean, busy?: number, variation?: number }} LineRhythm
 *   decorates: with two lines, only one plays the runs and turns; eighths: the melody has
 *   eighths; busy: its level (busyLevels.js); variation: 1 and up (variations.js)
 */

/**
 * Which figure a unit gets, by where it is, what the melody does and how busy the line is.
 * @param {import('./phrasePlan.js').Unit} unit
 * @param {import('./phrasePlan.js').Unit | undefined} next
 * @param {LineRhythm} line
 * @returns {Figure}
 */
export function figureFor(unit, next, line) {
	return figureChoices(unit, next, line)[0];
}

/**
 * Every figure the unit may have, the one to use first; the others are
 * tried when its decorations would clash (writeCounterLine.js).
 * @param {import('./phrasePlan.js').Unit} unit
 * @param {import('./phrasePlan.js').Unit | undefined} next
 * @param {LineRhythm} line
 * @returns {Figure[]}
 */
export function figureChoices(unit, next, { decorates, eighths, busy, variation = 1 }) {
	const beats = unit.length / TICKS_PER_QUARTER;
	if (unit.rests) return [FIGURES.rest[beats] ?? [[beats, 'rest']]];
	const level = busyLevel(busy);
	const fast = eighths || level.eighths === 'always';
	const role = roleOf(unit, next);
	const names = variationOrder(level.figures, role, variation, unit.bar);
	const usable = names
		.filter((name) => decorates || !DECORATIONS.includes(name))
		.map((name) => FIGURES[name][beats])
		.filter((figure) => figure && (fast || figure.every(([length]) => length >= 1)));
	return [...usable, FIGURES.hold[beats] ?? [[beats, 'sk']]];
}

/**
 * A unit's place in the phrase, which decides the figures it may have (busyLevels.js).
 * @param {import('./phrasePlan.js').Unit} unit
 * @param {import('./phrasePlan.js').Unit | undefined} next
 * @returns {import('./busyLevels.js').Role}
 */
function roleOf(unit, next) {
	if (unit.last || next?.rests) return 'last';
	if (unit.first) return 'first';
	if (unit.held && unit.high) return 'highHeld';
	if (unit.held && next?.last) return 'beforeEnd';
	if (unit.held) return 'held';
	if (unit.afterHigh && unit.holdingOn) return 'afterHigh';
	if (unit.phraseEnd) return 'phraseEnd';
	if (unit.beforeHigh) return 'beforeHigh';
	return 'plain';
}

/**
 * Where the skeleton note starts in a figure (ticks from the unit's start).
 * @param {Figure} figure
 */
export function skeletonOffset(figure) {
	let at = 0;
	for (const [beats, what] of figure) {
		if (what === 'sk') return at;
		at += beats * TICKS_PER_QUARTER;
	}
	return 0;
}

/**
 * How long the skeleton note lasts in a figure (ticks).
 * @param {Figure} figure
 */
export function skeletonLength(figure) {
	const held = figure.find(([, what]) => what === 'sk');
	return (held?.[0] ?? 0) * TICKS_PER_QUARTER;
}

/**
 * How many steps walk towards the next note at the figure's end.
 * @param {Figure} figure
 */
export function stepsToward(figure) {
	let count = 0;
	for (let i = figure.length - 1; i >= 0 && figure[i][1] === 'toward'; i--) count++;
	return count;
}
