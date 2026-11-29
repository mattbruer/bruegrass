/**
 * What a counter-line's notes cost, in each style
 * (docs/theory/applying-the-theory.md §7). The search (bestLine.js) picks
 * the line whose notes cost least in all. Big numbers win over small ones
 * (Schottstaedt's ladder: 1, 3, 8, 34, 100, 200, never), so a rule is
 * tuned by moving it up or down the ladder. A style is one object: a new
 * one (Sacred Harp's open fifths) is another.
 *
 * Notes are MIDI numbers; a Slot (writeCounterLine.js) says what's under one.
 */
import { STRONG } from './counterRhythm.js';

export const NEVER = 1_000_000;

/** Fux, against the lead, in the key. */
const SPECIES = {
	/* a note off the chord: 'steps' a passing or neighbour note; 'chord scale' a tension may sit, an approach note steps in */
	figures: 'steps',
	/* the chord: strong beats only its notes; elsewhere a passing or neighbour note */
	strongNotChordNote: NEVER,
	weakNotChordNote: 1,
	outsideTheKey: NEVER,
	tension: 1,
	figureMissing: NEVER, // a note off the chord that isn't a passing or neighbour note
	chromaticFromBelow: NEVER,
	chromaticFromAbove: NEVER,
	/* against the lead, as they sound together */
	harshOnStrong: NEVER, // a minor 2nd or major 7th
	harshOnWeak: 34,
	secondOrSeventhOnStrong: NEVER,
	tritone: 8,
	perfect: 2, // a 5th or octave: fine now and then, 3rds and 6ths preferred
	fourth: 1,
	unison: 100,
	crossed: NEVER,
	tooFar: 34, // more than a 12th apart
	/* moving against the lead */
	parallelPerfect: NEVER,
	directPerfect: 200, // into a 5th or octave by similar motion
	directPerfectByStep: 200,
	contrary: 0,
	oblique: 0, // one line moves while the other holds: what a counter-line is for
	similar: 2,
	sameImperfectFourTimes: 34, // the same 3rd or 6th again and again
	/* the line's own shape: cost by how far it moves (semitones) */
	interval: { 0: 8, 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 7: 3, 8: 5, 12: 5 }, // 0: the same note again
	otherInterval: NEVER, // tritone, 7ths, major 6th, more than an octave
	minorSixthDown: NEVER,
	leapNotRecovered: 13, // a 4th or more, then on the same way
	bigLeapNotStepped: 8, // a 5th or more, not followed by a step back
	twoLeaps: 3,
	outlinedTritone: 8,
	/* where the chords go */
	guideToneMissing: 0,
	seventhNotFalling: 100,
	leadingToneNotRising: 100,
	endingNotRootOrFifth: 100,
	endingNotPerfect: 34,
	endingNotRootOrThird: 0
};

/** The chord decides: your chord-scale rules, guide tones on the changes. */
const OVER_CHORDS = {
	...SPECIES,
	figures: 'chord scale',
	outsideTheKey: 0,
	tension: 1,
	figureMissing: NEVER, // an approach note that doesn't step into the chord
	chromaticFromBelow: 2,
	chromaticFromAbove: 5,
	secondOrSeventhOnStrong: 8,
	tritone: 2,
	perfect: 1,
	crossed: 200,
	directPerfect: 34,
	directPerfectByStep: 3,
	sameImperfectFourTimes: 3, // parallel 3rds and 6ths are idiomatic
	interval: { 0: 5, 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 34, 7: 3, 8: 5, 9: 8, 10: 13, 12: 5 },
	otherInterval: 34,
	minorSixthDown: 5,
	leapNotRecovered: 8,
	guideToneMissing: 5, // the 3rd or 7th where the chord changes
	seventhNotFalling: 8,
	leadingToneNotRising: 13,
	endingNotRootOrFifth: 0,
	endingNotPerfect: 0,
	endingNotRootOrThird: 34
};

export const STYLE_COSTS = { species: SPECIES, chords: OVER_CHORDS };

/**
 * @typedef {typeof SPECIES} Costs
 * @typedef {'tone' | 'tension' | 'approach' | 'outside'} NoteRole
 *   tone: the chord's; tension: an available tension of its scale; approach: in its scale
 *   but only to step into the chord (an avoid note); outside: not in its scale
 * @typedef {{
 *   start: number, strength: number, lead: number | null, leadBefore: number | null,
 *   others: { at: number | null, before: number | null }[],
 *   roleOf: (midi: number) => NoteRole, root: number | null, chordTones: number[],
 *   change: boolean, afterRest: boolean, last: boolean, side: number,
 *   inKey: (midi: number) => boolean, tonic: number
 * }} Slot
 *   lead: the lead's note sounding as it starts (null: a rest); leadBefore: just before;
 *   others: the other counter-lines; chordTones: pitch classes; change: the chord changes here;
 *   afterRest: the line comes back in after a rest; side: -1 below the lead, 1 above; tonic: pitch class
 */

/**
 * One note on its own: against the chord and the lead.
 * @param {Costs} costs
 * @param {Slot} slot
 * @param {number} note
 */
export function noteCost(costs, slot, note) {
	const role = slot.roleOf(note);
	const strong = slot.strength >= STRONG;
	let cost = 0;
	if (role !== 'tone') cost += strong ? costs.strongNotChordNote : costs.weakNotChordNote;
	if (role === 'tension') cost += costs.tension;
	if (!slot.inKey(note) && role !== 'tone') cost += costs.outsideTheKey;
	if (slot.lead !== null) cost += againstLead(costs, slot, note, strong);
	if (slot.change && role === 'tone' && !isGuideTone(slot, note)) cost += costs.guideToneMissing;
	if (slot.last) cost += ending(costs, slot, note);
	return cost;
}

/**
 * Moving from one note to the next: the leap, and how the two lines move together.
 * @param {Costs} costs
 * @param {Slot} before
 * @param {Slot} slot
 * @param {number} from
 * @param {number} to
 */
export function moveCost(costs, before, slot, from, to) {
	const move = to - from;
	let cost = slot.afterRest ? 0 : intervalCost(costs, move);
	if (slot.lead !== null && slot.leadBefore !== null)
		cost += motion(costs, from, to, slot.leadBefore, slot.lead);
	for (const other of slot.others) {
		if (other.at !== null && other.before !== null)
			cost += motion(costs, from, to, other.before, other.at);
	}
	const role = before.roleOf(from);
	if (slot.change && role === 'tone' && isSeventh(before, from) && !(move === -1 || move === -2))
		cost += costs.seventhNotFalling;
	if (isLeadingTone(before, from) && slot.root === before.tonic && move !== 1)
		cost += costs.leadingToneNotRising;
	return cost;
}

/**
 * Three notes in a row: whether the middle one, off the chord, is a proper
 * passing or neighbour note, and the line's shape.
 * @param {Costs} costs
 * @param {Slot[]} three the slots of the three notes
 * @param {number[]} notes
 */
export function shapeCost(costs, [first, middle, last], [a, b, c]) {
	const into = b - a;
	const onward = c - b;
	let cost = figure(costs, middle, b, last, c, into, onward);
	if (last.afterRest || middle.afterRest) return cost;
	if (Math.abs(into) >= 5 && onward !== 0 && Math.sign(onward) === Math.sign(into))
		cost += costs.leapNotRecovered;
	if (Math.abs(into) >= 7 && !(Math.abs(onward) <= 2 && Math.sign(onward) === -Math.sign(into)))
		cost += costs.bigLeapNotStepped;
	if (Math.abs(into) > 2 && Math.abs(onward) > 2) cost += costs.twoLeaps;
	if (Math.sign(into) === Math.sign(onward) && Math.abs(into + onward) === 6)
		cost += costs.outlinedTritone;
	if (sameImperfect([first, middle, last], [a, b, c])) cost += costs.sameImperfectFourTimes;
	return cost;
}

/**
 * A note off the chord has to be a figure: in species a passing or
 * neighbour note (a step in and a step out); over the chords, a tension
 * may sit, an approach note steps into the chord, a chromatic one by a half step.
 * @param {Costs} costs
 * @param {Slot} slot
 * @param {number} note
 * @param {Slot} next
 * @param {number} nextNote
 * @param {number} into
 * @param {number} onward
 */
function figure(costs, slot, note, next, nextNote, into, onward) {
	const role = slot.roleOf(note);
	if (role === 'tone') return 0;
	const isStep = (/** @type {number} */ move) => move !== 0 && Math.abs(move) <= 2;
	const lands = ['tone', 'tension'].includes(next.roleOf(nextNote));
	if (costs.figures === 'steps') return isStep(into) && isStep(onward) ? 0 : costs.figureMissing;
	if (role === 'tension') return 0;
	if (role === 'approach') return isStep(onward) && lands ? 0 : costs.figureMissing;
	if (onward === 1 && lands) return costs.chromaticFromBelow;
	if (onward === -1 && lands) return costs.chromaticFromAbove;
	return costs.figureMissing;
}

/**
 * @param {Costs} costs
 * @param {Slot} slot
 * @param {number} note
 * @param {boolean} strong
 */
function againstLead(costs, slot, note, strong) {
	const lead = /** @type {number} */ (slot.lead);
	const apart = (lead - note) * -slot.side;
	if (apart < 0) return costs.crossed;
	if (apart === 0) return costs.unison;
	let cost = apart > 19 ? costs.tooFar : 0;
	const kind = apart % 12;
	if (kind === 1 || kind === 11) cost += strong ? costs.harshOnStrong : costs.harshOnWeak;
	else if ((kind === 2 || kind === 10) && strong) cost += costs.secondOrSeventhOnStrong;
	else if (kind === 6) cost += costs.tritone;
	else if (kind === 0 || kind === 7) cost += costs.perfect;
	else if (kind === 5) cost += costs.fourth;
	return cost;
}

/**
 * Two lines moving from one moment to the next.
 * @param {Costs} costs
 * @param {number} from
 * @param {number} to
 * @param {number} otherFrom
 * @param {number} otherTo
 */
function motion(costs, from, to, otherFrom, otherTo) {
	const mine = Math.sign(to - from);
	const theirs = Math.sign(otherTo - otherFrom);
	if (mine === 0 || theirs === 0) return mine === theirs ? 0 : costs.oblique;
	if (mine !== theirs) return costs.contrary;
	const wasPerfect = perfectKind(otherFrom - from);
	const isPerfect = perfectKind(otherTo - to);
	if (isPerfect !== null && wasPerfect === isPerfect) return costs.parallelPerfect;
	if (isPerfect !== null)
		return Math.abs(to - from) <= 2 ? costs.directPerfectByStep : costs.directPerfect;
	return costs.similar;
}

/**
 * An octave (or unison) or a 5th, at any distance; null for anything else.
 * @param {number} apart semitones
 */
function perfectKind(apart) {
	const kind = mod(apart, 12);
	return kind === 0 || kind === 7 ? kind : null;
}

/**
 * @param {Costs} costs
 * @param {number} move semitones
 */
function intervalCost(costs, move) {
	const size = Math.abs(move);
	if (size === 8 && move < 0) return costs.minorSixthDown;
	return costs.interval[/** @type {keyof Costs['interval']} */ (size)] ?? costs.otherInterval;
}

/**
 * The same 3rd or 6th with the lead three times in a row, the lead moving.
 * @param {Slot[]} slots
 * @param {number[]} notes
 */
function sameImperfect(slots, notes) {
	const kinds = slots.map((slot, i) => (slot.lead === null ? null : mod(slot.lead - notes[i], 12)));
	const imperfect = [3, 4, 8, 9];
	const moving = slots[0].lead !== slots[1].lead && slots[1].lead !== slots[2].lead;
	return (
		moving &&
		kinds[0] !== null &&
		imperfect.includes(kinds[0]) &&
		kinds.every((kind) => kind === kinds[0])
	);
}

/**
 * The end of the tune: species ends on the root or 5th, a perfect interval
 * with the lead; over the chords, on the root or 3rd.
 * @param {Costs} costs
 * @param {Slot} slot
 * @param {number} note
 */
function ending(costs, slot, note) {
	if (slot.root === null) return 0;
	const above = mod(note - slot.root, 12);
	let cost = 0;
	if (above !== 0 && above !== 7) cost += costs.endingNotRootOrFifth;
	if (above !== 0 && above !== 3 && above !== 4) cost += costs.endingNotRootOrThird;
	if (slot.lead !== null && perfectKind(slot.lead - note) === null) cost += costs.endingNotPerfect;
	return cost;
}

/**
 * The chord's 3rd or 7th: the notes that say what it is.
 * @param {Slot} slot
 * @param {number} note
 */
function isGuideTone(slot, note) {
	if (slot.root === null) return true;
	return [3, 4, 10, 11].includes(mod(note - slot.root, 12));
}

/**
 * The chord's own 7th.
 * @param {Slot} slot
 * @param {number} note
 */
function isSeventh(slot, note) {
	if (slot.root === null) return false;
	const above = mod(note - slot.root, 12);
	return (above === 10 || above === 11) && slot.chordTones.includes(mod(note, 12));
}

/**
 * The key's 7th over its V chord.
 * @param {Slot} slot
 * @param {number} note
 */
function isLeadingTone(slot, note) {
	return mod(note - slot.tonic, 12) === 11 && slot.root === mod(slot.tonic + 7, 12);
}

/** @param {number} n @param {number} m */
const mod = (n, m) => ((n % m) + m) % m;
