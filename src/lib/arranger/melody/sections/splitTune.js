/**
 * A tune written whole (typed, pasted, drawn before) cut into the chart's
 * sections, in every voice: the chart's bars in play order line up with
 * the tune's bars one for one (bar 1 with bar 1), and each section takes
 * its bars. A section repeated with `as` takes the bars of its first time
 * through. A pickup at the start is the first section's pickup: wherever
 * that section plays, it's sung in the beats before it. A short bar later
 * on (the last, missing the pickup's beats) is filled out with rests.
 *
 * Only a tune written straight through can be cut this way: repeats and
 * endings would need playing out first. Things the piano roll can't write
 * (ornaments, grace notes, slurs) aren't cut either. Words aren't kept
 * with the tune: by section, they come from the chart.
 */
import { readScore } from '../roll/readScore.js';
import { isPickup } from '../roll/scoreToAbc.js';
import { barEvents, writeBar } from '../roll/writeBar.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { barLines } from './sectionRests.js';
import { readTuneText } from './tuneBySection.js';
import { tuneKeyText, withKeyFields } from './sectionKeys.js';

/** Repeats or endings in the music (`|:`, `:|`, `::`, `[1`, `|2`). */
const REPEATS = /\|:|:\||::|\[\d|\|\d/;
/** A header or field line (`K:G`, `w:` words). */
const FIELD_LINE = /^[A-Za-z]:/;

/**
 * @typedef {import('../roll/readScore.js').Score} Score
 * @typedef {import('./tuneBySection.js').TuneBySection} TuneBySection
 */

/**
 * @param {string} abc
 * @param {any} tune abcjs's parse of it
 * @param {import('./tuneBySection.js').SectionInstance[]} instances the chart's sections in play order
 * @param {number[]} barCounts how many bars each instance has in the chart
 * @returns {{ tune: TuneBySection | null, problem: string }}
 */
export function splitTune(abc, tune, instances, barCounts) {
	const refuse = (/** @type {string} */ problem) => ({ tune: null, problem });
	const text = readTuneText(abc);
	if (!text) return refuse('It has no K: line.');
	if (hasRepeats(abc)) return refuse('It has repeats or endings.');

	const total = barCounts.reduce((sum, count) => sum + count, 0);
	/** @type {TuneBySection} */
	const split = { header: text.header, voices: text.voices, leads: {}, parts: {}, pickups: {} };
	for (const [index, id] of text.ids.entries()) {
		const { score, problem } = readScore(abc, tune, index);
		if (problem) return refuse(`It has ${problem}.`);
		const pickup = score.bars.length > 0 && isPickup(score, 0) ? 1 : 0;
		if (score.bars.length - pickup > total) return refuse('It has more bars than the chart.');
		splitScore(score, pickup, id, instances, barCounts, split);
	}
	return { tune: split, problem: '' };
}

/**
 * Repeats or endings in the music, which a tune must be played out of
 * before it can be cut (playedOut.js).
 * @param {string} abc
 */
export function hasRepeats(abc) {
	return REPEATS.test(musicLines(abc));
}

/**
 * One voice's bars shared out among the sections (into `split`).
 * @param {Pick<Score, 'bars' | 'notes' | 'chords' | 'key' | 'unit'>} score
 * @param {number} pickup 1 when the first bar is a pickup
 * @param {string} id the voice
 * @param {import('./tuneBySection.js').SectionInstance[]} instances
 * @param {number[]} barCounts
 * @param {TuneBySection} split
 */
export function splitScore(score, pickup, id, instances, barCounts, split) {
	const write = (/** @type {import('../roll/readScore.js').ScoreBar} */ bar, isPickup = false) => {
		// A bar copied as it was typed (a tune played out, typedBars.js) stays as typed
		if (bar.typed !== undefined) return bar.typed;
		const whole = isPickup ? bar : wholeBar(bar);
		const end = bar.start + bar.length;
		const notes = score.notes.filter((note) => note.start < end);
		const chords = score.chords.filter((chord) => chord.at < end);
		return writeBar(whole, barEvents(whole, notes, chords), {
			key: bar.key ?? score.key,
			unit: score.unit,
			pickup: isPickup
		});
	};
	const tuneKey = tuneKeyText(split.header);
	const first = instances[0]?.source;
	if (pickup && first !== undefined) {
		// A pickup at the start belongs to the first section: it's sung before it wherever it plays
		const quarters = score.bars[0].length / TICKS_PER_QUARTER;
		const voices = { ...split.pickups[first]?.voices, [id]: `${write(score.bars[0], true)} |` };
		split.pickups[first] = { quarters, voices };
	}
	let at = pickup;
	instances.forEach(({ source }, index) => {
		const bars = withRestsToFill(score.bars.slice(at, at + barCounts[index]), barCounts[index]);
		at += barCounts[index];
		if (split.parts[source]?.[id] !== undefined || !hasNotes(score, bars)) return;
		const music = barLines(
			withKeyFields(
				bars,
				bars.map((bar) => write(bar)),
				tuneKey
			)
		);
		split.parts[source] = { ...split.parts[source], [id]: music };
	});
}

/**
 * A bar as long as its time signature says, rests after its notes. A tune
 * that ends on a short bar (the beats its opening pickup took, an old ABC
 * habit) would otherwise make whatever follows its section a beat early.
 * @param {import('../roll/readScore.js').ScoreBar} bar
 */
function wholeBar(bar) {
	const length = (bar.meter.num * 4 * TICKS_PER_QUARTER) / bar.meter.den;
	return bar.length < length ? { ...bar, length } : bar;
}

/**
 * A section's bars, as many as the chart has: a tune that ends sooner gets
 * empty bars like its last, so the sections after it stay on their bars.
 * @param {import('../roll/readScore.js').ScoreBar[]} bars
 * @param {number} count
 */
function withRestsToFill(bars, count) {
	const last = bars.at(-1);
	if (!last || bars.length >= count) return bars;
	const rests = Array.from({ length: count - bars.length }, (_, i) => ({
		...last,
		start: last.start + last.length * (i + 1),
		from: null,
		to: null,
		keyText: undefined,
		typed: undefined
	}));
	return [...bars, ...rests];
}

/**
 * Any notes in these bars (a section of rests has no tune of its own: it
 * plays the chart's rests, and follows the chart's chords).
 * @param {Pick<Score, 'notes'>} score
 * @param {import('../roll/readScore.js').ScoreBar[]} bars
 */
function hasNotes(score, bars) {
	if (bars.length === 0) return false;
	const from = bars[0].start;
	const to = bars.at(-1).start + bars.at(-1).length;
	return score.notes.some((note) => note.start >= from && note.start < to);
}

/**
 * The ticks in a header's unit note length (L:), an eighth if it names none.
 * @param {string} header
 */
export function unitOfHeader(header) {
	const match = header.match(/^L:\s*(\d+)\s*\/\s*(\d+)/m);
	const whole = match ? Number(match[1]) / Number(match[2]) : 1 / 8;
	return whole * 4 * TICKS_PER_QUARTER;
}

/** @param {string} abc the music lines alone (no header, no words) */
function musicLines(abc) {
	return abc
		.split('\n')
		.filter((line) => !FIELD_LINE.test(line.trim()))
		.join('\n');
}
