/**
 * A tune with repeats or endings, cut into the chart's sections: its notes
 * as written, played out (repeats and endings, melody.js `writtenMelody`),
 * laid on the chart's bars in play order and shared out among the sections
 * like a tune written straight through (splitTune.js).
 *
 * Nothing typed changes: each bar is copied as it was typed, its spacing,
 * chord symbols, slurs, ornaments and grace notes with it (typedBars.js).
 * Only a bar whose text can't stand for it is written from its notes, each
 * keeping the letter it was written with (writtenStaffPositions.js), with
 * the chart's chords. A part that starts with a pickup
 * (`|:gf|` before a B part) keeps it as its section's pickup, so it's
 * played before that section wherever it comes (sectionPickups.js) and
 * the section before doesn't keep a copy of it.
 */
import { scoreFromChart } from '../roll/scoreFromChart.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { barEvents, writeBar } from '../roll/writeBar.js';
import { voiceChannels } from '../harmony/partChannels.js';
import { tuneKey } from '../harmony/abcPitch.js';
import { writtenMelody } from '../melody.js';
import { partStartTimes } from '../abcChords.js';
import { staffPositionReader } from '../writtenStaffPositions.js';
import { typedBars } from './typedBars.js';
import { readTuneText, MELODY_VOICE } from './tuneBySection.js';
import { splitScore, unitOfHeader } from './splitTune.js';

const EPSILON = 1e-6;

/**
 * @typedef {import('../../chart/chartBars.js').ChartBar} ChartBar
 * @typedef {import('./tuneBySection.js').SectionInstance} SectionInstance
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {{ source: string, from: number, to: number }} PickupBeats
 *   the beats (ticks) before a section that are its pickup
 */

/**
 * @param {string} abc
 * @param {{ tune: any, sequence: any[][], parse: (abc: string) => any }} read abcjs's parse of
 *   it, the tune as played (readTune.js), and abcjs's reader
 * @param {SectionInstance[]} instances
 * @param {ChartBar[]} chartBars the chart's bars in play order
 * @param {{ songKey: import('../../chart/key.js').Key | null }} song
 * @returns {{ tune: import('./tuneBySection.js').TuneBySection | null, problem: string }}
 */
export function splitPlayedOut(abc, read, instances, chartBars, song) {
	const { tune, sequence } = read;
	const text = readTuneText(abc);
	if (!text) return { tune: null, problem: 'It has no K: line.' };
	const channels = voiceChannels(tune);
	if (new Set(channels).size !== channels.length)
		return { tune: null, problem: 'It has voices that aren’t harmony parts.' };

	const line = writtenMelody(tune);
	// The notes are written under the tune's own K:, so they're spelled in it (K:Edor has C♯)
	const spelling = tuneKey(tune.getKeySignature());
	const unit = unitOfHeader(text.header);
	const writtenAt = staffPositionReader(tune);
	const pickupTicks = Math.round(line.pickup * TICKS_PER_QUARTER);
	const { score: blank } = scoreFromChart(
		chartBars,
		song.songKey,
		spelling,
		pickupTicks / TICKS_PER_QUARTER
	);
	const end = blank.bars.at(-1) ? blank.bars.at(-1).start + blank.bars.at(-1).length : 0;
	const barCounts = instances.map(
		(_, index) => chartBars.filter((bar) => bar.section === index).length
	);
	const pickups = laterPickups(partStartTimes(sequence), chartBars, instances, pickupTicks);
	/** @type {import('./tuneBySection.js').TuneBySection} */
	const split = { header: text.header, voices: text.voices, leads: {}, parts: {}, pickups: {} };

	text.ids.forEach((id, index) => {
		/** @type {DrawnNote[]} */
		const notes = line.notes
			.filter((note) => note.channel === channels[index])
			.map((note) => ({
				midi: note.pitch,
				start: Math.round(note.time * TICKS_PER_QUARTER) + pickupTicks,
				length: Math.round(note.length * TICKS_PER_QUARTER),
				staffPosition: writtenAt(note.startChar, note.pitch)
			}))
			.filter((note) => note.start >= 0 && note.start < end)
			.map((note) => ({ ...note, length: Math.min(note.length, end - note.start) }));
		const inAPickup = (/** @type {DrawnNote} */ note) =>
			pickups.some((beats) => note.start >= beats.from && note.start < beats.to);
		const typed = typedBars(
			abc,
			read,
			index,
			{ bars: blank.bars, notes, pickups },
			{ header: text.header, unit, key: spelling }
		);
		const score = {
			bars: blank.bars.map((bar, i) =>
				typed.bars[i] === undefined ? bar : { ...bar, typed: typed.bars[i] }
			),
			notes: notes.filter((note) => !inAPickup(note)),
			chords: id === MELODY_VOICE ? blank.chords : [],
			key: spelling,
			unit
		};
		splitScore(score, pickupTicks > 0 ? 1 : 0, id, instances, barCounts, split);
		for (const beats of pickups) {
			if (split.pickups[beats.source]?.voices[id] !== undefined) continue;
			const bar = pickupBarAt(beats, blank.bars);
			const music =
				typed.pickups.get(beats.source) ??
				writeBar(bar, barEvents(bar, notes, []), { key: spelling, unit, pickup: true });
			split.pickups[beats.source] = {
				quarters: (beats.to - beats.from) / TICKS_PER_QUARTER,
				voices: { ...split.pickups[beats.source]?.voices, [id]: `${music} |` }
			};
		}
	});
	return { tune: split, problem: '' };
}

/**
 * The beats before each section that are its pickup: where a part of the
 * tune starts before the section's first bar line. Not before the first
 * section when the tune has no pickup of its own: notes there lead into its
 * repeat, and stay its own.
 * @param {number[]} partStarts quarters from bar 1 (abcChords.js `partStartTimes`)
 * @param {ChartBar[]} chartBars
 * @param {SectionInstance[]} instances
 * @param {number} pickupTicks the tune's own pickup, before bar 1
 * @returns {PickupBeats[]} ticks, as the score counts them (from the tune's pickup)
 */
function laterPickups(partStarts, chartBars, instances, pickupTicks) {
	const ticks = (/** @type {number} */ quarters) =>
		Math.round(quarters * TICKS_PER_QUARTER) + pickupTicks;
	return instances.flatMap((instance, index) => {
		const firstBar = chartBars.find((bar) => bar.section === index);
		if (index === 0 || !firstBar) return [];
		if (instance.source === instances[0].source && pickupTicks === 0) return [];
		const start = partStarts.find(
			(time) => time < firstBar.start - EPSILON && time > firstBar.start - firstBar.beats + EPSILON
		);
		if (start === undefined) return [];
		return [{ source: instance.source, from: ticks(start), to: ticks(firstBar.start) }];
	});
}

/**
 * A pickup's beats as a short bar, in the meter of the bar they're in.
 * @param {PickupBeats} beats
 * @param {import('../roll/readScore.js').ScoreBar[]} bars
 */
function pickupBarAt(beats, bars) {
	const around = bars.find((bar) => beats.from >= bar.start && beats.from < bar.start + bar.length);
	return {
		start: beats.from,
		length: beats.to - beats.from,
		meter: around?.meter ?? { num: 4, den: 4 },
		from: null,
		to: null
	};
}
