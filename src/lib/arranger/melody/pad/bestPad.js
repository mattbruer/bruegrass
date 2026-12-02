/**
 * The pad's voicings over the whole tune, chosen together: as little
 * movement as there can be from chord to chord (a note both chords share is
 * held), no voice leaping more than a 3rd, below the melody and never a
 * half step against it (docs/theory/applying-the-theory.md §8). The
 * cheapest path wins (the Viterbi method, as the counter-line's skeleton.js).
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

/** Per semitone any voice moves. */
const MOVE = 1;
/** Per semitone more than a 3rd that one voice leaps. */
const PAST_A_THIRD = 3;
const A_THIRD = 4;
/** Per semitone the top voice is from where the pad sits. */
const OFF_REGISTER = 0.3;
/** Per beat a melody note sounds below the pad's top. */
const UNDER_THE_PAD = 40;
/** Per beat a melody note is a half step (or major 7th, 9th) from a pad note. */
const CLASH = 6;
/** Per beat the pad doubles the melody note. */
const DOUBLES = 1;

/**
 * @typedef {{ start: number, length: number, midi: number }} Heard
 * @typedef {{ start: number, length: number, choices: number[][], melody: Heard[] }} PadSlot
 *   start/length: ticks; choices: the voicings it may have (padVoicings.js), [[]] for silence;
 *   melody: the melody notes heard while it's held
 */

/**
 * @param {PadSlot[]} slots
 * @param {number} sits where the pad's top voice sits best (MIDI)
 * @returns {number[][]} a voicing for each slot, lowest note first ([] for silence)
 */
export function bestPad(slots, sits) {
	if (slots.length === 0) return [];
	let totals = slots[0].choices.map((voicing) => ownCost(slots[0], voicing, sits));
	/** @type {number[][]} */
	const from = [slots[0].choices.map(() => -1)];
	for (let i = 1; i < slots.length; i++) {
		const before = slots[i - 1].choices;
		const now = slots[i].choices.map((voicing) => {
			const own = ownCost(slots[i], voicing, sits);
			let best = Infinity;
			let bestFrom = 0;
			before.forEach((previous, a) => {
				const total = totals[a] + moveCost(previous, voicing);
				if (total < best) [best, bestFrom] = [total, a];
			});
			return { total: best + own, from: bestFrom };
		});
		totals = now.map((each) => each.total);
		from.push(now.map((each) => each.from));
	}
	let pick = totals.indexOf(Math.min(...totals));
	/** @type {number[][]} */
	const voicings = [];
	for (let i = slots.length - 1; i >= 0; i--) {
		voicings[i] = slots[i].choices[pick];
		pick = from[i][pick];
	}
	return voicings;
}

/**
 * One voicing against the melody heard while it's held, and its register.
 * @param {PadSlot} slot
 * @param {number[]} voicing
 * @param {number} sits
 */
function ownCost(slot, voicing, sits) {
	const top = voicing.at(-1);
	if (top === undefined) return 0;
	let cost = OFF_REGISTER * Math.abs(top - sits);
	for (const note of slot.melody) {
		const beats = overlap(slot, note) / TICKS_PER_QUARTER;
		if (note.midi < top) cost += UNDER_THE_PAD * beats;
		if (voicing.includes(note.midi)) cost += DOUBLES * beats;
		if (voicing.some((midi) => [1, 11].includes(Math.abs(note.midi - midi) % 12)))
			cost += CLASH * beats;
	}
	return cost;
}

/**
 * From one voicing to the next, voice by voice (from or to silence: free).
 * @param {number[]} from
 * @param {number[]} to
 */
function moveCost(from, to) {
	if (from.length === 0 || to.length === 0) return 0;
	let cost = 0;
	from.forEach((midi, voice) => {
		const leap = Math.abs(to[voice] - midi);
		cost += MOVE * leap + PAST_A_THIRD * Math.max(0, leap - A_THIRD);
	});
	return cost;
}

/**
 * Ticks a melody note and a slot share.
 * @param {{ start: number, length: number }} slot
 * @param {Heard} note
 */
function overlap(slot, note) {
	const start = Math.max(slot.start, note.start);
	const end = Math.min(slot.start + slot.length, note.start + note.length);
	return Math.max(0, end - start);
}
