/**
 * Figures for a counter-line with its own rhythm (the "Own rhythm" style):
 * written against the lines before it, it moves where they hold and holds
 * where they move, and may come in a beat late with the note before tied
 * over (a suspension, resolving by step). The frame is every line's
 * (figures.js: the entrance, the breaths at phrase ends, the last note), so
 * the phrases still breathe together.
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { FIGURES, figureFor } from './figures.js';

/** A note starting with another counter-line's costs this much. */
const SAME_AS_LINE = 2;
/** A note starting with the lead's. */
const SAME_AS_LEAD = 0.5;
/** A note starting where the other lines don't: a little reward, so it moves where they hold. */
const IN_THE_GAP = 0.5;
/** Each tie over the bar line, so syncopation is a colour, not every bar. */
const TIE = 0.75;
/** Any figure but the one the unit would get anyway (figures.js), so it keeps the shape of the line. */
const LEAVING_THE_PLAN = 0.5;

/** @typedef {import('./figures.js').Figure} Figure */
/** @typedef {import('./phrasePlan.js').Unit} Unit */

/** @type {Record<string, Record<number, Figure>>} */
// prettier-ignore
const APART = {
	// in a beat late, the note before tied over
	tied: { 2: [[1, 'tie'], [1, 'sk']], 3: [[1, 'tie'], [2, 'sk']], 4: [[1, 'tie'], [3, 'sk']] },
	tiedWalk: { 3: [[1, 'tie'], [1, 'sk'], [1, 'toward']], 4: [[1, 'tie'], [2, 'sk'], [1, 'toward']] },
	// moving on the middle of the bar
	halves: { 3: [[1, 'sk'], [2, 'toward']], 4: [[2, 'sk'], [2, 'toward']] },
	steps: { 3: [[1, 'sk'], [1, 'toward'], [1, 'toward']], 4: [[2, 'sk'], [1, 'toward'], [1, 'toward']] },
	// pushing into the next bar on the last "and"
	push: { 2: [[1.5, 'sk'], [0.5, 'toward']], 3: [[2.5, 'sk'], [0.5, 'toward']], 4: [[3.5, 'sk'], [0.5, 'toward']] }
};
const PLAIN = ['walk', 'hold', 'run', 'lean'];

/**
 * Each unit's figure, chosen against where the other voices start notes.
 * @param {Unit[]} units
 * @param {{ start: number }[][]} lines the counter-lines written before this one
 * @param {{ start: number }[]} lead
 * @param {{ eighths: boolean, syncopated: boolean }} line eighths: the melody has eighths, so the
 *   line may; syncopated: it may come in late, tied over
 * @returns {Figure[]}
 */
export function apartFigures(units, lines, lead, { eighths, syncopated }) {
	const lineStarts = new Set(lines.flat().map((note) => note.start));
	const leadStarts = new Set(lead.map((note) => note.start));
	/** @type {Figure[]} */
	const figures = [];
	units.forEach((unit, i) => {
		const planned = figureFor(unit, units[i + 1], { decorates: true, eighths });
		const framed = unit.first || unit.last || unit.rests || unit.phraseEnd || units[i + 1]?.rests;
		const before = figures[i - 1];
		const canTie = syncopated && Boolean(before) && before.at(-1)?.[1] !== 'rest';
		const choices = framed ? [planned] : candidates(unit, planned, eighths, canTie);
		const cost = (/** @type {Figure} */ figure) =>
			startsOf(figure, unit.start).reduce(
				(sum, tick) =>
					sum +
					(lineStarts.has(tick) ? SAME_AS_LINE : -IN_THE_GAP) +
					(leadStarts.has(tick) ? SAME_AS_LEAD : 0),
				(figure[0][1] === 'tie' ? TIE : 0) + (figure === planned ? 0 : LEAVING_THE_PLAN)
			);
		figures.push(choices.reduce((best, each) => (cost(each) < cost(best) ? each : best)));
	});
	return figures;
}

/**
 * The figures a unit may have: the planned one first, then the others of its length.
 * @param {Unit} unit
 * @param {Figure} planned
 * @param {boolean} eighths
 * @param {boolean} canTie the figure before ends on a note
 */
function candidates(unit, planned, eighths, canTie) {
	const beats = unit.length / TICKS_PER_QUARTER;
	const others = [...PLAIN.map((name) => FIGURES[name]), ...Object.values(APART)]
		.map((sizes) => sizes[beats])
		.filter(Boolean)
		.filter((figure) => eighths || figure.every(([length]) => length >= 1))
		.filter((figure) => canTie || figure[0][1] !== 'tie');
	return [planned, ...others];
}

/**
 * The ticks where a figure starts a note.
 * @param {Figure} figure
 * @param {number} from the unit's start
 */
function startsOf(figure, from) {
	const starts = [];
	let at = from;
	for (const [beats, what] of figure) {
		if (what !== 'rest' && what !== 'tie') starts.push(at);
		at += beats * TICKS_PER_QUARTER;
	}
	return starts;
}

/**
 * The figure with its tie taken out: the skeleton note from the unit's start.
 * @param {Figure} figure
 * @returns {Figure}
 */
export function untied(figure) {
	if (figure[0]?.[1] !== 'tie' || !figure[1]) return figure;
	return [[figure[0][0] + figure[1][0], figure[1][1]], ...figure.slice(2)];
}
