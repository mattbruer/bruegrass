/**
 * Chords edited in the tune, written into the chart. The chart is the one
 * place chords are kept, so adding, changing or removing a chord symbol in
 * the ABC is a chart edit; the tune's symbols then follow the chart
 * (chordsFollowChart.js). Only bars whose chords the edit changed are
 * written, so the chart keeps what the tune can't show (a change while the
 * melody holds a note). A bar keeps the chart's rule (chordPlaces.js): a
 * change moves to the nearest place, and a bar with more changes than
 * places isn't written but pointed out.
 *
 * The tune is laid on the chart's bars in play order, so it only makes
 * sense for an edit to the tune the chart is for. A tune that stops lining
 * up with the chart (another tune pasted in, or typed into an empty box)
 * leaves the chart's chords alone and says so: Write the arrangement from
 * these chords makes a chart from it. Bars past the tune's end aren't
 * written, and a bar the chart plays more than once (an `as` section)
 * takes its first pass's chords; a later pass that disagrees is pointed out.
 */
import { barsInPlayOrder } from '../chart/chartBars.js';
import { sectionLineIndex } from '../chart/sectionBlocks.js';
import { withBarChords } from '../chart/withBarChords.js';
import { chordsOnPlaces, chordVoice, walk } from './abcChords.js';

const EPSILON = 1e-6;

/**
 * @typedef {{ chords: string[], tooMany: boolean } | null} TuneBar
 *   a bar's chords as the tune has them, at concert pitch, written the
 *   chart's way (one, or one on each place); tooMany: more changes than the
 *   bar has places; null where the tune has no chord yet
 */

/**
 * The tune's chords bar by bar, on the chart's bars.
 * @param {any[][]} voices abcjs.synth.sequence(tune)
 * @param {import('../chart/chartBars.js').ChartBar[]} bars
 * @returns {TuneBar[] | null} null when the tune has no chord symbols
 */
export function tuneChordsByBar(voices, bars) {
	const voice = chordVoice(voices);
	if (!voice) return null;
	const { items, pickup } = walk(voice);
	const changes = items
		.filter((item) => item.chord)
		.map((item) => ({ t: item.t - pickup, name: /** @type {string} */ (item.chord) }));
	const tuneEnd = tuneLength(voices);

	return bars.map((bar) => {
		// Past the tune's end it says nothing about the bar (its last chord would carry on)
		if (bar.start >= tuneEnd - EPSILON) return null;
		const end = bar.start + bar.beats;
		const sounding = changes.findLast((change) => change.t <= bar.start + EPSILON)?.name;
		const inBar = changes.filter(
			(change) => change.t > bar.start + EPSILON && change.t < end - EPSILON
		);
		const first = sounding ?? inBar[0]?.name;
		if (!first) return null;
		const marks = [
			{ offset: 0, name: first },
			...inBar.map((change) => ({ offset: change.t - bar.start, name: change.name }))
		];
		const { chords, moved } = chordsOnPlaces(bar.beats, marks);
		return { chords, tooMany: moved.some((change) => change.dropped) };
	});
}

/**
 * The chart with the bars an edit to the tune changed written in.
 * @param {string} text the chart
 * @param {import('../chart/timeline.js').Section[]} sections read from it
 * @param {any[][]} before abcjs.synth.sequence of the tune before the edit
 * @param {any[][]} after abcjs.synth.sequence of the tune now
 * @returns {{ text: string, problems: string[] }} problems: bars left as they were, and why
 */
export function chartWithTuneChords(text, sections, before, after) {
	const bars = barsInPlayOrder(sections);
	const was = tuneChordsByBar(before, bars);
	const now = tuneChordsByBar(after, bars);
	/** @type {string[]} */
	const problems = [];
	if (!now || bars.length === 0) return { text, problems };
	if (!linesUp(after, bars) && !sameLength(before, after)) {
		const tuneBars = Math.round(tuneLength(after) / bars[0].beats);
		problems.push(
			`The tune is ${tuneBars} bars long and the chart ${bars.length}, so its chords weren't written into the chart. To make the chart from the tune, use Write the arrangement from these chords.`
		);
		return { text, problems };
	}

	let chart = text;
	/** @type {Map<string, { cell: string, bar: number }>} each bar as written in the chart, and the first pass that plays it */
	const firstPass = new Map();
	bars.forEach((bar, index) => {
		const tune = now[index];
		if (!tune) return;
		const cell = tune.chords.join(',');
		const place = `${sectionLineIndex(text, bar.section)}:${bar.measure}`;
		const first = firstPass.get(place);
		if (!first) firstPass.set(place, { cell, bar: index + 1 });
		if (JSON.stringify(tune) === JSON.stringify(was?.[index] ?? null)) return;
		if (first) {
			if (first.cell !== cell)
				problems.push(
					`Bar ${index + 1} is bar ${first.bar} played again in the chart, but the tune has other chords there, so the chart keeps bar ${first.bar}'s.`
				);
			return;
		}
		if (tune.tooMany) {
			problems.push(
				`Bar ${index + 1} has more chord changes than a bar can hold, so the chart keeps its chords there.`
			);
			return;
		}
		chart = withBarChords(chart, bar, cell);
	});
	return { text: chart, problems };
}

/**
 * How long the tune plays from bar 1, in quarters (its pickup left out).
 * @param {any[][]} voices abcjs.synth.sequence(tune)
 */
function tuneLength(voices) {
	if (!voices[0]) return 0;
	const { end, pickup } = walk(voices[0]);
	return end - pickup;
}

/**
 * Does the tune play as many bars as the chart? (Its last bar may be short
 * by the beats its pickup took.)
 * @param {any[][]} voices
 * @param {import('../chart/chartBars.js').ChartBar[]} bars
 */
function linesUp(voices, bars) {
	const last = /** @type {import('../chart/chartBars.js').ChartBar} */ (bars.at(-1));
	return Math.abs(last.start + last.beats - tuneLength(voices)) < last.beats - EPSILON;
}

/**
 * Did an edit keep the tune's length (a tune that never lined up with the
 * chart, covering part of it, is still edited bar by bar)?
 * @param {any[][]} before
 * @param {any[][]} after
 */
function sameLength(before, after) {
	return Math.abs(tuneLength(before) - tuneLength(after)) < EPSILON;
}
