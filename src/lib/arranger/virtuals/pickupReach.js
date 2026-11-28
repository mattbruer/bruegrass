/**
 * Notes moved in front of the section they came from become its pickup:
 * a verse's "I come…" dragged a beat or a bar earlier is sung before the
 * verse wherever it plays (after the chorus, before a `Verse 2` that plays
 * it again `as`), not kept in the bars of whatever came before. A pickup
 * is a bar at most; notes moved further than that just move.
 *
 * In the tune as played: the first bar after a pickup bar is bar 1, and
 * each section takes as many bars as the chart gives it.
 */
import { isPickup } from '../melody/roll/scoreToAbc.js';
import { TICKS_PER_QUARTER } from '../melody/roll/ticks.js';

/**
 * @typedef {Pick<import('../melody/roll/readScore.js').Score, 'bars'>} Bars
 * @typedef {import('../melody/roll/editNotes.js').DrawnNote} DrawnNote
 */

/**
 * @param {Bars} score a voice of the tune as played
 * @param {{ source: string }[]} instances the chart's sections in play order
 * @param {number[]} barCounts each one's bars
 * @param {number} from where the moved notes came from (ticks)
 * @param {DrawnNote[]} landed the moved notes where they land
 * @returns {{ source: string, quarters: number } | null} the section, and how long its pickup must be
 */
export function pickupReach(score, instances, barCounts, from, landed) {
	const firstBars = sectionFirstBars(score, barCounts);
	const index = firstBars.findLastIndex((bar) => score.bars[bar]?.start <= from);
	if (index < 0 || landed.length === 0) return null;
	const first = score.bars[firstBars[index]];
	const earliest = Math.min(...landed.map((note) => note.start));
	if (earliest >= first.start) return null;
	const longest = index === 0 ? first.length : score.bars[firstBars[index] - 1].length;
	const ticks = Math.min(first.start - earliest, longest);
	return { source: instances[index].source, quarters: ticks / TICKS_PER_QUARTER };
}

/**
 * The index of each section's first bar.
 * @param {Bars} score
 * @param {number[]} barCounts
 */
function sectionFirstBars(score, barCounts) {
	let bar = barOne(score);
	return barCounts.map((count) => {
		const first = bar;
		bar += count;
		return first;
	});
}

/** @param {Bars} score the index of bar 1 (after a pickup bar) */
export function barOne(score) {
	return score.bars.length > 0 && isPickup(/** @type {any} */ (score), 0) ? 1 : 0;
}
