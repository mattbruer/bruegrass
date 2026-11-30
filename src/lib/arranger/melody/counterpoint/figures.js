/**
 * The small figures a counter-line's skeleton notes sit in
 * (docs/theory/applying-the-theory.md §7, step 4), as data: a new figure
 * is one entry. Each is written for a unit of 2, 3 or 4 beats: a list of
 * [beats, what] where what is
 *   'sk'      the unit's skeleton note
 *   'rest'
 *   'tie'     the note before held on into this unit (only first; apartFigures.js)
 *   'toward'  a step towards the next skeleton note (several in a row walk there)
 *   a number  that many steps of the scale from the skeleton note (-1 a step below)
 * From the Amazing Grace sketch the user chose.
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

/** @typedef {[number, 'sk' | 'rest' | 'tie' | 'toward' | number][]} Figure */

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
	cadence: { 3: [[2, 'sk'], [0.5, -1], [0.5, -2]], 4: [[3, 'sk'], [0.5, -1], [0.5, -2]] }
};

/** Figures that decorate: with two lines, only the one below plays them. */
const DECORATIONS = ['run', 'turn', 'cadence'];

/**
 * Which figure a unit gets, by where it is and what the melody does.
 * @param {import('./phrasePlan.js').Unit} unit
 * @param {import('./phrasePlan.js').Unit | undefined} next
 * @param {{ decorates: boolean, eighths: boolean }} line eighths: the melody has eighths, so the line may
 * @returns {Figure}
 */
export function figureFor(unit, next, { decorates, eighths }) {
	const beats = unit.length / TICKS_PER_QUARTER;
	const pick = (/** @type {string} */ name) => {
		const allowed = decorates || !DECORATIONS.includes(name);
		const figure = allowed ? FIGURES[name][beats] : undefined;
		const tooFast = figure?.some(([length]) => length < 1) && !eighths;
		return figure && !tooFast ? figure : null;
	};
	const choose = (/** @type {string[]} */ names) =>
		names.map(pick).find(Boolean) ?? FIGURES.hold[beats] ?? [[beats, 'sk']];

	if (unit.rests) return FIGURES.rest[beats] ?? [[beats, 'rest']];
	if (unit.last || next?.rests) return choose(['hold']);
	if (unit.first) return choose(['enter', 'walk']);
	if (unit.held && unit.high) return choose(['turn', 'run', 'walk']);
	if (unit.held && next?.last) return choose(['cadence', 'walk']);
	if (unit.held) return choose(['run', 'walk']);
	if (unit.afterHigh && unit.holdingOn && !unit.held) return choose(['lean', 'walk']);
	if (unit.phraseEnd) return choose(['breathe']);
	if (unit.beforeHigh) return choose(['run', 'walk']);
	return choose(['walk']);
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
