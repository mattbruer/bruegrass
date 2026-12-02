import { SECTION_END } from './readChartOnBars.js';

/**
 * The cycle, Logic's way: a stretch of the song that plays over and over,
 * from bar line to bar line. Times are quarters from bar 1.
 *
 * @typedef {{ from: number, to: number }} Cycle
 */

/**
 * The bar lines the cycle is kept within (quarters from bar 1), the pickup
 * bar's first (it comes before bar 1).
 * @param {import('../tracks/ruler.js').RulerBar[]} ruler
 * @returns {number[]}
 */
export function barLines(ruler) {
	const bars = ruler.filter((bar) => bar.number >= 0 && !bar.spare);
	const last = bars.at(-1);
	if (!last) return [];
	return [...bars.map((bar) => bar.start), last.start + last.beats];
}
/** The grid the cycle's ends snap to (always on Tracks, with Snap on in Transcribe): a 16th note, a quarter being one beat. */
export const CYCLE_SNAP_QUARTERS = 0.25;

/**
 * A place in the song, snapped to the grid if asked and kept inside the song.
 * @param {number} quarters
 * @param {number[]} lines
 * @param {number} snap the grid in quarters (0: anywhere)
 */
function placeInCycle(quarters, lines, snap) {
	const onGrid = snap ? Math.round(quarters / snap) * snap : quarters;
	return Math.min(lines.at(-1) ?? 0, Math.max(lines[0] ?? 0, onGrid));
}

/**
 * The cycle between two places, in either order. Null when they're the same
 * place (too short to make a cycle).
 * @param {number} a
 * @param {number} b
 * @param {number[]} lines
 * @param {number} snap the grid in quarters (0: anywhere)
 * @returns {Cycle | null}
 */
export function cycleFromTo(a, b, lines, snap) {
	if (lines.length < 2) return null;
	const from = placeInCycle(Math.min(a, b), lines, snap);
	const to = placeInCycle(Math.max(a, b), lines, snap);
	return to > from ? { from, to } : null;
}

/**
 * The bar a place is in, as a cycle.
 * @param {number} quarters
 * @param {number[]} lines
 * @returns {Cycle | null}
 */
export function barAround(quarters, lines) {
	const index = lines.findLastIndex((line, i) => line <= quarters && i < lines.length - 1);
	const at = Math.max(0, index);
	return lines.length < 2 ? null : { from: lines[at], to: lines[at + 1] };
}

/**
 * The cycle slid along the song by some quarters, keeping its length and
 * staying inside the song.
 * @param {Cycle} cycle
 * @param {number} delta
 * @param {number[]} lines
 * @param {number} snap the grid in quarters (0: anywhere)
 * @returns {Cycle}
 */
export function movedCycle(cycle, delta, lines, snap) {
	const length = cycle.to - cycle.from;
	const latestStart = (lines.at(-1) ?? 0) - length;
	const from = Math.min(latestStart, placeInCycle(cycle.from + delta, lines, snap));
	return { from, to: from + length };
}

/**
 * The bars a cycle touches, numbered from 1 (the loop's way). A cycle in the
 * pickup bar only counts as bar 1 (the pickup leads into it).
 * @param {Cycle} cycle
 * @param {import('../tracks/ruler.js').RulerBar[]} ruler
 * @returns {{ from: number, to: number } | null}
 */
export function cycleBarNumbers(cycle, ruler) {
	const EPSILON = 1e-6;
	const touched = ruler.filter(
		(bar) =>
			bar.number > 0 &&
			!bar.spare &&
			bar.start < cycle.to - EPSILON &&
			bar.start + bar.beats > cycle.from + EPSILON
	);
	const first = touched[0] ?? ruler.find((bar) => bar.number === 1);
	const last = touched.at(-1) ?? first;
	return first && last ? { from: first.number, to: last.number } : null;
}

/**
 * The bars that lie wholly inside a cycle, numbered from 1 (for editing the
 * song's bars, which a cycle ending mid-bar mustn't half take).
 * @param {Cycle} cycle
 * @param {import('../tracks/ruler.js').RulerBar[]} ruler
 * @returns {{ from: number, to: number } | null}
 */
export function barsWithin(cycle, ruler) {
	const EPSILON = 1e-6;
	const inside = ruler.filter(
		(bar) =>
			bar.number > 0 &&
			!bar.spare &&
			bar.start >= cycle.from - EPSILON &&
			bar.start + bar.beats <= cycle.to + EPSILON
	);
	const first = inside[0];
	const last = inside.at(-1);
	return first && last ? { from: first.number, to: last.number } : null;
}

/**
 * What a press on the strip grabs of the cycle: its start, its end, its
 * body, or nothing (a new cycle starts there).
 * @param {number} x pixels along the strip
 * @param {{ left: number, right: number } | null} edges the cycle's ends, in pixels
 * @param {number} grip pixels either side of an end that still grab it
 * @returns {'from' | 'to' | 'body' | null}
 */
export function grabbedPart(x, edges, grip) {
	if (!edges) return null;
	const reach = Math.min(grip, (edges.right - edges.left) / 3);
	if (Math.abs(x - edges.left) <= reach) return 'from';
	if (Math.abs(x - edges.right) <= reach) return 'to';
	return x > edges.left && x < edges.right ? 'body' : null;
}

/**
 * The named sections as cycles: each runs from its marker's bar to the next
 * marker (an End marker, or another name), or to the song's end. End
 * markers themselves aren't sections.
 * @param {Record<number, string>} markers bar number → name (SECTION_END ends one)
 * @param {{ number: number, firstBeat: number, beats: number }[]} bars
 * @param {number} origin the beat that is quarter 0 (the grid's first bar)
 * @returns {{ number: number, name: string, region: Cycle }[]}
 */
export function sectionCycles(markers, bars, origin) {
	const last = bars.at(-1);
	if (!last) return [];
	const starts = bars.filter((bar) => markers[bar.number]);
	return starts
		.map((bar, i) => {
			const stop = starts[i + 1]?.firstBeat ?? last.firstBeat + last.beats;
			return {
				number: bar.number,
				name: markers[bar.number],
				region: { from: bar.firstBeat - origin, to: stop - origin }
			};
		})
		.filter((section) => section.name !== SECTION_END);
}

/**
 * The run of named sections a cycle covers, as indexes into the sections
 * (first to last). Null when it covers none.
 * @param {Cycle | null} region
 * @param {{ region: Cycle }[]} sections
 * @returns {{ first: number, last: number } | null}
 */
export function sectionRunIn(region, sections) {
	if (!region) return null;
	const EPSILON = 1e-6;
	const inside = sections.flatMap((section, index) =>
		section.region.from >= region.from - EPSILON && section.region.to <= region.to + EPSILON
			? [index]
			: []
	);
	return inside.length ? { first: inside[0], last: inside.at(-1) ?? inside[0] } : null;
}

/**
 * The run after a tap on a section in the Cycle menu: a section next to the
 * run joins it, an end section of a longer run leaves it, and any other
 * section starts a run of its own. A run is always in a row, so there's no gap.
 * @param {{ first: number, last: number } | null} run the run cycled now
 * @param {number} index the tapped section
 * @returns {{ first: number, last: number }}
 */
export function runAfterSectionTap(run, index) {
	const alone = { first: index, last: index };
	if (!run) return alone;
	if (index >= run.first && index <= run.last) {
		if (run.first === run.last) return run;
		if (index === run.first) return { first: index + 1, last: run.last };
		if (index === run.last) return { first: run.first, last: index - 1 };
		return alone;
	}
	if (index === run.first - 1 || index === run.last + 1) {
		return { first: Math.min(index, run.first), last: Math.max(index, run.last) };
	}
	return alone;
}

/**
 * The cycle covering a run of sections, from the first one's start to the last one's end.
 * @param {{ first: number, last: number }} run
 * @param {{ region: Cycle }[]} sections
 * @returns {Cycle}
 */
export function regionOfRun(run, sections) {
	return { from: sections[run.first].region.from, to: sections[run.last].region.to };
}

/**
 * The bar line next to a place, later (direction 1) or earlier (-1). Null
 * past the song's first or last line.
 * @param {number} quarters
 * @param {1 | -1} direction
 * @param {number[]} lines
 */
function lineNextTo(quarters, direction, lines) {
	const EPSILON = 1e-6;
	const line =
		direction > 0
			? lines.find((each) => each > quarters + EPSILON)
			: lines.findLast((each) => each < quarters - EPSILON);
	return line ?? null;
}

/**
 * The cycle with an end (or both, to slide it) stepped to the next bar
 * line, for tapping a bar at a time. Null when that can't be done (past the
 * song's ends, or the cycle would be empty).
 * @param {Cycle} cycle
 * @param {'from' | 'to' | 'both'} end
 * @param {1 | -1} direction
 * @param {number[]} lines
 * @returns {Cycle | null}
 */
export function nudgedCycle(cycle, end, direction, lines) {
	const from = end === 'to' ? cycle.from : lineNextTo(cycle.from, direction, lines);
	const to = end === 'from' ? cycle.to : lineNextTo(cycle.to, direction, lines);
	return from !== null && to !== null && to > from ? { from, to } : null;
}
