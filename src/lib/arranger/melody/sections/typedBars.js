/**
 * A tune's bars as typed, for a tune played out (playedOut.js): each bar of
 * the chart, in play order, gets the text of the bar typed for it, so its
 * spacing, slurs, ornaments and grace notes stay. A bar that ends a part
 * short, where the next part's pickup comes in (`DEFD E2` then `gf`), keeps
 * its own text with a rest after it, and the pickup keeps its own text.
 *
 * Every copied bar is checked: read back with abcjs, it must play exactly
 * the notes it stands for. One that doesn't is left out, and the caller
 * writes that bar from its notes instead.
 */
import { walk } from '../abcChords.js';
import { readScore } from '../roll/readScore.js';
import { writeBar } from '../roll/writeBar.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

/** A line of the text that isn't music: a field (P:, w:, V:) or a comment. */
const NOT_MUSIC = /^\s*(?:[A-Za-z]:|%)/;
/** A part label inside a bar: the sections are the chart's now. */
const PART_FIELD = /\[P:[^\]]*\]/g;

/**
 * @typedef {import('../roll/readScore.js').ScoreBar} ScoreBar
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {{ source: string, from: number, to: number }} PickupBeats
 * @typedef {{ text: string, chars: Set<number> }} TypedBar
 *   a bar as typed (between its bar lines), and where its notes and rests start
 * @typedef {{ tick: number, end: number, bar: number }} PlayedItem
 *   a note or rest as played, in ticks, and which typed bar it's from
 */

/**
 * @param {string} abc
 * @param {{ tune: any, sequence: any[][], parse: (abc: string) => any }} read
 *   abcjs's parse of the tune, the tune as played (readTune.js), and abcjs's reader
 * @param {number} voice
 * @param {{ bars: ScoreBar[], notes: DrawnNote[], pickups: PickupBeats[] }} played
 *   the chart's bars in play order, the voice's notes on them, and later sections' pickups (ticks)
 * @param {{ header: string, unit: number, key: import('../../theory/musicInKey.js').Key }} write
 * @returns {{ bars: (string | undefined)[], pickups: Map<string, string> }}
 *   each bar's typed text (none: write it from its notes), and each later pickup's
 */
export function typedBars(abc, { tune, sequence, parse }, voice, played, write) {
	const typed = typedBarsOf(abc, tune, voice);
	const items = playedItems(sequence[voice] ?? [], typed);
	/** @type {Map<string, string>} */
	const pickups = new Map();
	const fits = (/** @type {string} */ text, /** @type {number} */ from, /** @type {number} */ to) =>
		playsExactly(text, played.notes, from, to, write.header, parse);

	const bars = played.bars.map((bar) => {
		const end = bar.start + bar.length;
		const pickup = played.pickups.find((beats) => beats.from > bar.start && beats.to === end);
		const ownEnd = pickup?.from ?? end;
		const own = wholeBar(items, typed, bar.start, ownEnd);
		if (own === null) return undefined;
		// A bar that ends short (its part's last, before a pickup) rests to the bar line
		const playedTo = Math.max(
			...items
				.filter((item) => item.bar === own && item.tick >= bar.start && item.tick < ownEnd)
				.map((item) => item.end)
		);
		const rest = end - playedTo;
		const text = rest > 0 ? `${typed[own].text} ${restText(rest, bar, write)}` : typed[own].text;
		if (!fits(text, bar.start, ownEnd)) return undefined;

		if (pickup && !pickups.has(pickup.source)) {
			const its = wholeBar(items, typed, pickup.from, pickup.to);
			if (its !== null && fits(typed[its].text, pickup.from, pickup.to))
				pickups.set(pickup.source, typed[its].text);
		}
		return text;
	});
	return { bars, pickups };
}

/**
 * The typed bar played in these ticks, when they play all of it and nothing else.
 * @param {PlayedItem[]} items
 * @param {TypedBar[]} typed
 * @param {number} from
 * @param {number} to
 * @returns {number | null}
 */
function wholeBar(items, typed, from, to) {
	const here = items.filter((item) => item.tick >= from && item.tick < to);
	const bars = new Set(here.map((item) => item.bar));
	if (bars.size !== 1) return null;
	const [bar] = bars;
	return bar >= 0 && here.length === typed[bar].chars.size ? bar : null;
}

/**
 * The bars as typed in one voice: the music between each pair of bar lines.
 * @param {string} abc
 * @param {any} tune
 * @param {number} voice
 * @returns {TypedBar[]}
 */
function typedBarsOf(abc, tune, voice) {
	/** @type {TypedBar[]} */
	const bars = [];
	/** @type {number | null} */
	let from = null;
	/** @type {Set<number>} */
	let chars = new Set();
	const close = (/** @type {number} */ to) => {
		if (from !== null && chars.size > 0) bars.push({ text: musicOf(abc.slice(from, to)), chars });
		chars = new Set();
	};
	let last = 0;
	for (const line of tune.lines) {
		for (const element of line.staff?.[voice]?.voices?.[0] ?? []) {
			if (element.el_type === 'bar') {
				close(element.startChar);
				from = element.endChar;
			} else if (element.el_type === 'note') {
				from ??= element.startChar;
				chars.add(element.startChar);
				last = element.endChar;
			}
		}
	}
	close(last);
	return bars;
}

/**
 * A typed bar's music on one line: lines that aren't music (P:, w:,
 * comments) and part labels left out.
 * @param {string} text
 */
function musicOf(text) {
	return text
		.split('\n')
		.filter((line) => !NOT_MUSIC.test(line))
		.join(' ')
		.replace(PART_FIELD, '')
		.replace(/\\\s*$/, '')
		.trim();
}

/**
 * Each note and rest as played, in ticks from the start of the tune, and
 * which typed bar it's from (-1: none).
 * @param {any[]} voice abcjs.synth.sequence(tune)'s entry for the voice
 * @param {TypedBar[]} typed
 * @returns {PlayedItem[]}
 */
function playedItems(voice, typed) {
	/** @type {Map<number, number>} */
	const barOf = new Map();
	typed.forEach((bar, index) => {
		for (const char of bar.chars) barOf.set(char, index);
	});
	return walk(voice).items.map((item) => {
		const tick = Math.round(item.t * TICKS_PER_QUARTER);
		return {
			tick,
			end: tick + Math.round(item.length * TICKS_PER_QUARTER),
			bar: item.startChar === undefined ? -1 : (barOf.get(item.startChar) ?? -1)
		};
	});
}

/**
 * A rest this long, as the bar would write it.
 * @param {number} ticks
 * @param {ScoreBar} bar for its time
 * @param {{ unit: number, key: import('../../theory/musicInKey.js').Key }} write
 */
function restText(ticks, bar, { unit, key }) {
	const rest = { start: 0, length: ticks, meter: bar.meter, from: null, to: null };
	const event = { start: 0, length: ticks, midis: [], tie: false, chord: null };
	return writeBar(rest, [event], { key, unit });
}

/**
 * Does this text, read on its own, play exactly the notes in these ticks?
 * @param {string} text
 * @param {DrawnNote[]} notes the voice as played
 * @param {number} from
 * @param {number} to
 * @param {string} header the tune's header (its key and note length)
 * @param {(abc: string) => any} parse
 */
function playsExactly(text, notes, from, to, header, parse) {
	const expected = notes
		.filter((note) => note.start < to && note.start + note.length > from)
		.map((note) => {
			const start = Math.max(note.start, from);
			return {
				midi: note.midi,
				start: start - from,
				length: Math.min(note.start + note.length, to) - start
			};
		});
	const abc = `${header.trimEnd()}\n${text}|\n`;
	const tune = parse(abc);
	if (!tune) return false;
	const read = readScore(abc, tune, 0).score.notes.map(({ midi, start, length }) => ({
		midi,
		start,
		length: Math.min(length, to - from - start)
	}));
	const key = (/** @type {{ midi: number, start: number, length: number }[]} */ list) =>
		JSON.stringify(list.toSorted((a, b) => a.start - b.start || a.midi - b.midi));
	return key(expected) === key(read);
}
