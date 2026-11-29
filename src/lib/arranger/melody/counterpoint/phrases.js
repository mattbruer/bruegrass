/**
 * Where the melody's phrases end, and its strains (the song's parts), for
 * the counter-line's plan (phrasePlan.js). A phrase ends where the melody
 * leaves a gap (a long note or a rest before its next note) more than its
 * usual; with no clear gap, 4 bars is preferred (then 8, then 2, 3, 5, 6):
 * the way melody segmentation models weigh gaps against regular lengths.
 * The cheapest way to cut the tune wins. Strains are the song's parts
 * (the `P:` lines the tune has from the chart's sections).
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

/** What a phrase of so many bars costs: 4 is the usual length. */
const LENGTH_COST = { 1: 6, 2: 2, 3: 1, 4: 0, 5: 2, 6: 2, 7: 3, 8: 2 };
const LONGEST_PHRASE = 8;
/** Ending a phrase at a full gap gains this much; where the melody runs on, it costs as much. */
const GAP_COUNTS = 1.5;
/** A gap this many times the melody's usual note counts fully (more counts no more). */
const BIGGEST_GAP = 4;

/**
 * @typedef {import('./readLead.js').Lead} Lead
 * @typedef {{ from: number, to: number }} Span bars by place (0 the first whole bar), both included
 */

/**
 * @param {Lead} lead
 * @param {import('../roll/readScore.js').ScoreBar[]} bars the whole bars, in order
 * @returns {Span[]}
 */
export function findPhrases(lead, bars) {
	const gaps = gapAtEnd(lead, bars);
	// cheapest[i]: the cheapest way to cut bars 0 to i-1 into phrases; cut[i]: where its last phrase starts
	const cheapest = [0];
	const cut = [0];
	for (let end = 1; end <= bars.length; end++) {
		cheapest[end] = Infinity;
		for (let length = 1; length <= Math.min(LONGEST_PHRASE, end); length++) {
			const start = end - length;
			const gap = end === bars.length ? 1 : gaps[end - 1];
			const ending = GAP_COUNTS * (1 - 2 * gap);
			const cost =
				cheapest[start] + LENGTH_COST[/** @type {keyof LENGTH_COST} */ (length)] + ending;
			if (cost < cheapest[end]) {
				cheapest[end] = cost;
				cut[end] = start;
			}
		}
	}
	/** @type {Span[]} */
	const phrases = [];
	for (let end = bars.length; end > 0; end = cut[end])
		phrases.unshift({ from: cut[end], to: end - 1 });
	return phrases;
}

/**
 * The song's parts, by where each starts in the tune.
 * @param {Lead} lead
 * @param {number} count how many whole bars
 * @param {number} offset the first whole bar's index in the score
 * @returns {Span[]}
 */
export function findStrains(lead, count, offset) {
	const starts = [0];
	for (let place = 1; place < count; place++) {
		if (lead.sectionStarts.has(place + offset)) starts.push(place);
	}
	return starts.map((from, i) => ({ from, to: (starts[i + 1] ?? count) - 1 }));
}

/**
 * How big a gap the melody leaves at each bar's end, against its usual
 * note: 0 for its usual, up to 1 for a long note or rest. A gap counts for
 * the bar the next note is in (a pickup belongs to the phrase it starts).
 * @param {Lead} lead
 * @param {import('../roll/readScore.js').ScoreBar[]} bars
 */
function gapAtEnd(lead, bars) {
	const onsets = lead.notes.map((note) => note.start);
	const gaps = onsets.slice(0, -1).map((start, i) => onsets[i + 1] - start);
	const usual = median(gaps) || TICKS_PER_QUARTER;
	const atEnd = bars.map(() => 0);
	gaps.forEach((gap, i) => {
		const lands = onsets[i + 1];
		const place = bars.findIndex((bar) => lands > bar.start && lands <= bar.start + bar.length);
		const size = Math.min(1, Math.max(0, (gap / usual - 1) / (BIGGEST_GAP - 1)));
		if (place >= 0) atEnd[place] = Math.max(atEnd[place], size);
	});
	return atEnd;
}

/** @param {number[]} values */
function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
