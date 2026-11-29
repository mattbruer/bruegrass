/**
 * When a counter-line plays (docs/theory/applying-the-theory.md §7,
 * Rhythm): it moves when the lead holds, holds when the lead is busy, and
 * fills where the lead rests, ending before the lead comes back. Never a
 * note shorter than the lead's shortest. Worked out before any pitch, so
 * it can be heard and changed on its own.
 */
import { beatStrength } from '../../theory/noteRoles.js';
import { barQuarters, beatGroups } from '../../chart/timeline.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

/** Never faster than eighths, however fast the lead. */
const FASTEST = TICKS_PER_QUARTER / 2;
/** A rest at least this many beats long is a hole to fill. */
const HOLE_BEATS = 2;
/** A fill is at most this many notes. */
const FILL_NOTES = 4;
/** A beat this strong or stronger (the ladder: downbeat 3, the bass's other beat 2) is strong. */
export const STRONG = 2;

/**
 * @typedef {import('./readLead.js').Lead} Lead
 * @typedef {import('../roll/readScore.js').ScoreBar} ScoreBar
 * @typedef {{ start: number, length: number, rest: boolean }} Slot a note (or rest) of the line, in ticks
 * @typedef {'busy' | 'one' | 'held' | 'rest'} BeatKind what the lead does in a beat
 */

/**
 * @param {Lead} lead
 * @param {{ fills: boolean }} part fills: it plays the fills (with two lines, only one does)
 * @returns {Slot[]}
 */
export function counterRhythm(lead, { fills }) {
	const step = stepOf(lead);
	const bars = lead.score.bars.filter((bar, index) => index > 0 || isWhole(bar));
	if (bars.length === 0) return [];
	const begin = bars[0].start;
	/** @type {Set<number>} */
	const onsets = new Set([begin]);
	/** @type {Set<number>} */
	const rests = new Set();

	for (let tick = begin + step; tick < lead.end; tick += step) {
		if (lead.chordAt(tick) !== lead.chordAt(tick - step)) onsets.add(tick);
	}
	const beats = bars
		.flatMap((bar) => beatsOf(bar))
		.map((beat) => ({ ...beat, kind: kindOf(lead, beat) }));
	beats.forEach((beat, i) => {
		const afterMoving = beats[i - 1]?.kind === 'held';
		if (beat.kind === 'one' && (afterMoving || strengthAt(lead.score.bars, beat.start) >= STRONG))
			onsets.add(beat.start);
		if (beat.kind === 'held') {
			onsets.add(beat.start);
			const half = beat.start + beat.length / 2;
			if (fills && step <= beat.length / 2 && half % step === 0) onsets.add(half);
		}
	});
	for (const hole of holes(beats)) {
		if (hole.length < HOLE_BEATS * hole.beat) {
			for (let tick = hole.start; tick < hole.end; tick += hole.beat) onsets.add(tick);
			continue;
		}
		if (!fills) continue;
		const notes = Math.min(FILL_NOTES, hole.length / step - 1);
		for (let i = notes + 1; i >= 2; i--) onsets.add(hole.end - i * step);
		rests.add(hole.end - step);
		onsets.add(hole.end); // back in with the lead
	}
	return slots(onsets, rests, lead.end);
}

/**
 * How strong a tick is on the beat ladder (noteRoles.js beatStrength): 3 the downbeat, 2 the bass's other beats, 1 other beats, 0 between.
 * @param {ScoreBar[]} bars
 * @param {number} tick
 */
export function strengthAt(bars, tick) {
	const bar = bars.findLast((each) => each.start <= tick) ?? bars[0];
	if (!bar) return 0;
	const quarters = barQuarters({ beats: bar.meter.num, unit: bar.meter.den });
	const booms = [];
	let at = 0;
	for (const group of beatGroups(quarters)) {
		booms.push(at);
		at += group;
	}
	return beatStrength((tick - downbeat(bar)) / TICKS_PER_QUARTER, booms);
}

/**
 * The line's shortest note: the lead's shortest (its grid), never faster than eighths, never longer than a beat.
 * @param {Lead} lead
 */
function stepOf(lead) {
	const beat = beatTicks(lead.score.bars[0]?.meter ?? { num: 4, den: 4 });
	let grid = 0;
	for (const note of lead.notes) {
		const bar = lead.score.bars.findLast((each) => each.start <= note.start);
		grid = gcd(grid, note.length);
		if (bar) grid = gcd(grid, note.start - downbeat(bar));
	}
	return Math.min(Math.max(grid || beat, FASTEST), beat);
}

/**
 * The beats of a bar (a pickup's counted back from its end).
 * @param {ScoreBar} bar
 */
function beatsOf(bar) {
	const beat = beatTicks(bar.meter);
	const beats = [];
	for (let start = downbeat(bar); start < bar.start + bar.length; start += beat) {
		if (start >= bar.start) beats.push({ start, length: beat });
	}
	return beats;
}

/**
 * What the lead does in a beat: two or more notes (busy), one, none but
 * one ringing on (held), or nothing at all (rest).
 * @param {Lead} lead
 * @param {{ start: number, length: number }} beat
 * @returns {BeatKind}
 */
function kindOf(lead, { start, length }) {
	const end = start + length;
	const starting = lead.notes.filter((note) => note.start >= start && note.start < end).length;
	const sounding = lead.notes.some((note) => note.start < end && note.start + note.length > start);
	if (!sounding) return 'rest';
	if (starting >= 2) return 'busy';
	return starting === 0 ? 'held' : 'one';
}

/**
 * The lead's rests, beats in a row joined.
 * @param {{ start: number, length: number, kind: BeatKind }[]} beats
 */
function holes(beats) {
	/** @type {{ start: number, end: number, length: number, beat: number }[]} */
	const found = [];
	for (const beat of beats) {
		if (beat.kind !== 'rest') continue;
		const last = found.at(-1);
		if (last && last.end === beat.start) {
			last.end += beat.length;
			last.length += beat.length;
		} else
			found.push({
				start: beat.start,
				end: beat.start + beat.length,
				length: beat.length,
				beat: beat.length
			});
	}
	return found;
}

/**
 * The line's notes and rests, each lasting until the next.
 * @param {Set<number>} onsets
 * @param {Set<number>} rests
 * @param {number} end
 * @returns {Slot[]}
 */
function slots(onsets, rests, end) {
	const starts = [...new Set([...onsets, ...rests])]
		.filter((tick) => tick < end)
		.sort((a, b) => a - b);
	return starts.map((start, i) => ({
		start,
		length: (starts[i + 1] ?? end) - start,
		rest: rests.has(start) && !onsets.has(start)
	}));
}

/** @param {{ num: number, den: number }} meter */
function beatTicks(meter) {
	const compound = meter.den === 8 && meter.num % 3 === 0;
	return compound ? (3 * TICKS_PER_QUARTER) / 2 : TICKS_PER_QUARTER;
}

/** @param {ScoreBar} bar */
function wholeLength(bar) {
	return (bar.meter.num * 4 * TICKS_PER_QUARTER) / bar.meter.den;
}

/** @param {ScoreBar} bar */
function isWhole(bar) {
	return bar.length >= wholeLength(bar);
}

/**
 * Where the bar's downbeat is, or would be (a pickup is the end of a bar).
 * @param {ScoreBar} bar
 */
function downbeat(bar) {
	return bar.start + bar.length - wholeLength(bar);
}

/** @param {number} a @param {number} b */
function gcd(a, b) {
	return b === 0 ? Math.abs(a) : gcd(b, a % b);
}
