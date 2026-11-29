/**
 * The counter-line that costs least over the whole tune (counterCosts.js),
 * found in one pass (the Viterbi method, as Farbood & Schoner's
 * counterpoint did): at each note it remembers, for every pair of last two
 * notes, the cheapest way to get there, so every rule that looks back two
 * notes is counted exactly.
 */
import { moveCost, noteCost, NEVER, shapeCost } from './counterCosts.js';

/**
 * @param {import('./counterCosts.js').Costs} costs
 * @param {import('./counterCosts.js').Slot[]} slots the line's notes, in order (no rests)
 * @param {number[][]} choices the notes each slot may have
 * @returns {number[]} a note for each slot
 */
export function bestLine(costs, slots, choices) {
	if (slots.length === 0) return [];
	const own = slots.map((slot, i) => choices[i].map((note) => noteCost(costs, slot, note)));
	if (slots.length === 1) return [choices[0][cheapest(own[0])]];

	// totals[i][a * n + b]: the cheapest line ending with choices[i - 1][a], choices[i][b]
	/** @type {Float64Array[]} */
	const totals = [];
	/** @type {Int32Array[]} the a's own last-but-one note, to trace the line back */
	const from = [];
	const first = choices[0].length;
	const second = choices[1].length;
	totals[1] = new Float64Array(first * second);
	from[1] = new Int32Array(first * second).fill(-1);
	for (let a = 0; a < first; a++) {
		for (let b = 0; b < second; b++) {
			totals[1][a * second + b] =
				own[0][a] + own[1][b] + moveCost(costs, slots[0], slots[1], choices[0][a], choices[1][b]);
		}
	}

	for (let i = 2; i < slots.length; i++) {
		const [before, middle, now] = [choices[i - 2].length, choices[i - 1].length, choices[i].length];
		totals[i] = new Float64Array(middle * now).fill(Infinity);
		from[i] = new Int32Array(middle * now).fill(-1);
		const three = [slots[i - 2], slots[i - 1], slots[i]];
		for (let b = 0; b < middle; b++) {
			for (let c = 0; c < now; c++) {
				const step =
					own[i][c] + moveCost(costs, slots[i - 1], slots[i], choices[i - 1][b], choices[i][c]);
				if (step >= NEVER) {
					totals[i][b * now + c] = step + NEVER;
					continue;
				}
				for (let a = 0; a < before; a++) {
					const sofar = totals[i - 1][a * middle + b];
					if (sofar + step >= totals[i][b * now + c]) continue;
					const notes = [choices[i - 2][a], choices[i - 1][b], choices[i][c]];
					const total = sofar + step + shapeCost(costs, three, notes);
					if (total < totals[i][b * now + c]) {
						totals[i][b * now + c] = total;
						from[i][b * now + c] = a;
					}
				}
			}
		}
	}

	const last = slots.length - 1;
	const now = choices[last].length;
	const best = cheapest(totals[last]);
	const picked = new Array(slots.length);
	let b = Math.floor(best / now);
	let c = best % now;
	for (let i = last; i >= 1; i--) {
		picked[i] = choices[i][c];
		picked[i - 1] = choices[i - 1][b];
		const a = from[i][b * choices[i].length + c];
		c = b;
		b = a;
		if (i >= 2 && a < 0) b = 0;
	}
	return picked;
}

/** @param {ArrayLike<number>} values the index of the smallest */
function cheapest(values) {
	let best = 0;
	for (let i = 1; i < values.length; i++) if (values[i] < values[best]) best = i;
	return best;
}
