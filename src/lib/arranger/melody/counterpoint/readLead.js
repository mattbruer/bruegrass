/**
 * The lead as a counter-line is written against it: its written bars and
 * notes (the piano roll's own reading, roll/readScore.js, in ticks), and
 * when each bar is first played, so the band's chord is known at any tick.
 * Like the harmony lines, a repeated bar takes its first pass's chord.
 */
import { readScore } from '../roll/readScore.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { firstSoundings } from '../harmony/writeHarmonies.js';
import { tuneKeyName } from '../tuneKey.js';
import { notePc, parseKeyName } from '../../chart/key.js';

/**
 * @typedef {import('../roll/readScore.js').Score} Score
 * @typedef {{ start: number, length: number, midi: number }} LeadNote ticks; a stack's top note
 * @typedef {{
 *   score: Score, key: { tonic: number, minor: boolean }, notes: LeadNote[], barTimes: number[],
 *   chordAt: (tick: number) => string | null, end: number, sectionStarts: Set<number>
 * }} Lead
 *   key: the tune's key from its K: (tonic as a pitch class; E minor, not the G
 *   major its signature shares); barTimes: when each written bar is first played (quarters from bar 1);
 *   chordAt: the band's concert chord at a tick of the written tune; end: its last tick;
 *   sectionStarts: the written bars a part of the song starts on (a `P:` line before them)
 */

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {number} voice the lead's staff
 * @param {{ from: number, to: number }} music where the lead's music is in the ABC
 * @param {(time: number) => string | null} chordAt the band's concert chord, quarters from bar 1
 * @returns {Lead}
 */
export function readLead(abc, tune, voice, music, chordAt) {
	const { score } = readScore(abc, tune, voice);
	const notes = topNotes(score.notes);
	const barTimes = whenBarsPlay(score, notes, soundingTimes(tune, music));
	const last = score.bars.at(-1);
	return {
		score,
		key: tuneKeyOf(tune, score),
		notes,
		barTimes,
		end: last ? last.start + last.length : 0,
		sectionStarts: sectionStarts(abc, score),
		chordAt: (tick) => {
			const index = score.bars.findLastIndex((bar) => bar.start <= tick);
			const bar = score.bars[Math.max(index, 0)];
			if (!bar) return null;
			return chordAt(barTimes[Math.max(index, 0)] + (tick - bar.start) / TICKS_PER_QUARTER);
		}
	};
}

/**
 * The bars a `P:` line (a part of the song) comes just before.
 * @param {string} abc
 * @param {Score} score
 */
function sectionStarts(abc, score) {
	const starts = new Set();
	score.bars.forEach((bar, index) => {
		const before = score.bars[index - 1];
		const between = abc.slice(before?.to ?? 0, bar.from ?? 0);
		if (/^P:/m.test(between)) starts.add(index);
	});
	return starts;
}

/**
 * The highest note of each stack, in time order.
 * @param {import('../roll/editNotes.js').DrawnNote[]} notes sorted by start
 * @returns {LeadNote[]}
 */
function topNotes(notes) {
	/** @type {Map<number, LeadNote>} */
	const tops = new Map();
	for (const note of notes) {
		const seen = tops.get(note.start);
		if (!seen || note.midi > seen.midi) tops.set(note.start, note);
	}
	return [...tops.values()];
}

/**
 * When each of the lead's written notes first sounds, in written order
 * (one per note that sounds: a tie's second half isn't heard again).
 * @param {import('abcjs').TuneObject} tune
 * @param {{ from: number, to: number }} music
 */
function soundingTimes(tune, { from, to }) {
	return [...firstSoundings(tune).entries()]
		.filter(([at]) => at >= from && at < to)
		.sort(([a], [b]) => a - b)
		.map(([, sounding]) => sounding.time);
}

/**
 * When each written bar is first played: from the first note in it, or
 * carried on from the bar before (a bar of rests).
 * @param {Score} score
 * @param {LeadNote[]} notes
 * @param {number[]} times when each note first sounds, in the same order
 */
function whenBarsPlay(score, notes, times) {
	/** @type {number[]} */
	const barTimes = [];
	score.bars.forEach((bar, index) => {
		const first = notes.findIndex(
			(note) => note.start >= bar.start && note.start < bar.start + bar.length
		);
		const before = score.bars[index - 1];
		barTimes.push(
			first >= 0 && times[first] !== undefined
				? times[first] - (notes[first].start - bar.start) / TICKS_PER_QUARTER
				: before
					? barTimes[index - 1] + before.length / TICKS_PER_QUARTER
					: -bar.length / TICKS_PER_QUARTER
		);
	});
	return barTimes;
}

/**
 * The tune's key as its K: names it, so a tune in E minor is read in E minor.
 * @param {import('abcjs').TuneObject} tune
 * @param {Score} score
 */
function tuneKeyOf(tune, score) {
	const name = tuneKeyName(tune.getKeySignature());
	const key = name ? parseKeyName(name) : null;
	return key
		? { tonic: notePc(key.tonic), minor: key.minor }
		: { tonic: score.key.pc, minor: false };
}
