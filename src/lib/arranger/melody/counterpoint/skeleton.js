/**
 * The counter-line's skeleton: one chord tone per unit (phrasePlan.js),
 * as near the arc as it can be, a 3rd or 6th from the melody where it can,
 * moving well from one to the next (docs/theory/applying-the-theory.md §7,
 * step 3). The cheapest skeleton over the whole tune wins (the Viterbi
 * method: for each unit and each note it could have, the cheapest way there).
 */

/** A skeleton that breaks one of these is never chosen if another can be. */
export const NEVER = 1_000_000;
/** Cost per semitone away from the arc. */
const OFF_THE_ARC = 0.6;
/** Against the melody, by the interval between them (semitones, within an octave). */
const AGAINST_MELODY = { 0: 'perfect', 7: 'perfect', 1: NEVER, 11: NEVER, 2: 8, 10: 8, 6: 3, 5: 1 };
const UNISON = 100;
/** A half step or major 7th (or 9th) with another voice. */
const CLASH = [1, 11];
/**
 * The same note as another line, or an octave from it: a voice spent where it
 * could fill out the chord. By the note's place in the chord (semitones above
 * its root): a root or 5th is the note to double, a 3rd or 7th almost never
 * (it defines the chord, and a 7th or leading tone has one way to resolve).
 * Roots in octaves are free where the music rests (restsHere).
 */
const DOUBLES = 6;
const DOUBLES_A_THIRD_OR_SEVENTH = 20;
/** Meeting or crossing the melody while it's held. */
const CROSSES = 200;
/** Moving from one skeleton note to the next with nothing between (semitones). */
const LEAP = { 0: 1.5, 1: 0, 2: 0, 3: 0.5, 4: 0.5, 5: 1, 7: 2, 8: 3, 9: 4, 12: 4 };
const WILD_LEAP = 20;
/** Steps walking towards the next note need room: a step for each, and one more. */
const NO_ROOM = 8;
const ENDING_NOT_ROOT = 100;

/**
 * @typedef {{
 *   tick: number, choices: number[], target: number, melody: number | null, melodyWhile: number[], side: number,
 *   others: (number | null)[], root: number | null, guideTones: number[],
 *   change: boolean, last: boolean, restsHere: boolean, towardSteps: number, stepsBetween: (a: number, b: number) => number,
 *   walkStart: (a: number, b: number) => number
 * }} SkeletonSlot
 *   tick: where the skeleton note starts; choices: the notes it may be; target: the arc's pitch;
 *   melody: what sounds there in its neighbour (the lead, or the line it sits outside of); others: in the other voices; melodyWhile: every melody note heard while it's held;
 *   side: -1 the line is below its neighbour, 1 above; restsHere: the tune's first note, a phrase's end or the last (a cadence); guideTones: the chord's 3rd and 7th (pitch classes);
 *   towardSteps: how many notes walk from this one to the next; stepsBetween: scale steps between two notes;
 *   walkStart: the first of the notes walking from a to b (where the line really leaps to)
 * @typedef {{ perfect: number, guideTone: number }} SkeletonStyle
 *   perfect: a 5th or octave with the melody; guideTone: not the 3rd or 7th where the chord changes
 */

/**
 * @param {SkeletonSlot[]} slots
 * @param {SkeletonStyle} style
 * @returns {number[]} a note for each slot
 */
export function bestSkeleton(slots, style) {
	if (slots.length === 0) return [];
	/** @type {number[][]} */
	const totals = [slots[0].choices.map((note) => ownCost(slots[0], note, style))];
	/** @type {number[][]} */
	const from = [slots[0].choices.map(() => -1)];
	for (let i = 1; i < slots.length; i++) {
		const [before, now] = [slots[i - 1], slots[i]];
		totals.push([]);
		from.push([]);
		now.choices.forEach((note, b) => {
			const own = ownCost(now, note, style);
			let best = Infinity;
			let bestFrom = 0;
			before.choices.forEach((previous, a) => {
				const total = totals[i - 1][a] + own + moveCost(before, now, previous, note);
				if (total < best) {
					best = total;
					bestFrom = a;
				}
			});
			totals[i][b] = best;
			from[i][b] = bestFrom;
		});
	}
	const last = slots.length - 1;
	let pick = totals[last].indexOf(Math.min(...totals[last]));
	const notes = [];
	for (let i = last; i >= 0; i--) {
		notes[i] = slots[i].choices[pick];
		pick = from[i][pick];
	}
	return notes;
}

/**
 * One skeleton note on its own: against the melody, the arc and the chord.
 * @param {SkeletonSlot} slot
 * @param {number} note
 * @param {SkeletonStyle} style
 */
function ownCost(slot, note, style) {
	let cost = OFF_THE_ARC * Math.abs(note - slot.target);
	if (slot.melody !== null) cost += againstMelody(slot.melody - note, style);
	if (slot.others.some((other) => other !== null && CLASH.includes(mod(other - note, 12))))
		cost += NEVER;
	if (slot.others.some((other) => other !== null && mod(other - note, 12) === 0))
		cost += doublingCost(slot, note);
	if (slot.melodyWhile.some((melody) => (melody - note) * -slot.side <= 0)) cost += CROSSES;
	if (slot.change && style.guideTone && !slot.guideTones.includes(mod(note, 12)))
		cost += style.guideTone;
	if (slot.last && slot.root !== null && mod(note - slot.root, 12) !== 0) cost += ENDING_NOT_ROOT;
	return cost;
}

/**
 * @param {SkeletonSlot} slot
 * @param {number} note doubling another line
 */
function doublingCost(slot, note) {
	if (slot.root === null) return DOUBLES;
	const above = mod(note - slot.root, 12);
	if (above === 0 && slot.restsHere) return 0;
	return [3, 4, 10, 11].includes(above) ? DOUBLES_A_THIRD_OR_SEVENTH : DOUBLES;
}

/**
 * @param {number} apart semitones between the melody and the note
 * @param {SkeletonStyle} style
 */
function againstMelody(apart, style) {
	if (apart === 0) return UNISON;
	const kind = AGAINST_MELODY[/** @type {keyof AGAINST_MELODY} */ (mod(apart, 12))] ?? 0;
	return kind === 'perfect' ? style.perfect : kind;
}

/**
 * From one skeleton note to the next: the leap to the next note it plays
 * (the skeleton, or the first step walking to it), room for those steps, and no parallel 5ths or octaves with the melody or another line.
 * @param {SkeletonSlot} before
 * @param {SkeletonSlot} now
 * @param {number} from
 * @param {number} to
 */
function moveCost(before, now, from, to) {
	let cost = 0;
	const leapsTo = before.towardSteps > 0 ? before.walkStart(from, to) : to;
	cost += LEAP[/** @type {keyof LEAP} */ (Math.abs(leapsTo - from))] ?? WILD_LEAP;
	if (before.towardSteps > 0) {
		const room = before.stepsBetween(from, to);
		const fits = room > before.towardSteps || (room === 0 && before.towardSteps === 1);
		if (!fits) cost += NO_ROOM;
	}
	const voices = [
		[before.melody, now.melody],
		...before.others.map((other, i) => [other, now.others[i]])
	];
	for (const [was, is] of voices) {
		if (was !== null && is !== null && parallelPerfect(from, to, was, is)) cost += NEVER;
	}
	return cost;
}

/**
 * Both moving the same way into the same 5th or octave they were already a 5th or octave apart.
 * @param {number} from
 * @param {number} to
 * @param {number} otherFrom
 * @param {number} otherTo
 */
export function parallelPerfect(from, to, otherFrom, otherTo) {
	if (
		from === to ||
		otherFrom === otherTo ||
		Math.sign(to - from) !== Math.sign(otherTo - otherFrom)
	)
		return false;
	const was = mod(otherFrom - from, 12);
	const is = mod(otherTo - to, 12);
	return was === is && (is === 0 || is === 7);
}

/** @param {number} n @param {number} m */
const mod = (n, m) => ((n % m) + m) % m;
