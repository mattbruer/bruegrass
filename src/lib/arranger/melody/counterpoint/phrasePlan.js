/**
 * The shape of a counter-line before any note (docs/theory/applying-the-theory.md
 * §7, steps 1 and 2): the tune cut into units (a bar, or part of one where
 * the chord changes), its phrases and strains (phrases.js: the melody's
 * gaps and the song's parts); in each strain one high point, where the
 * melody holds a long note high up, and an arc rising to it and falling to the end.
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { findPhrases, findStrains } from './phrases.js';

/** For the high point: a melody note a beat longer counts as much as this many semitones higher. */
const HIGH_COUNTS = 4;
/** How high the arc starts (0 the bottom of the line's range, 1 its top). */
const ARC_START = 0.25;

/**
 * @typedef {import('./readLead.js').Lead} Lead
 * @typedef {import('./phrases.js').Span} Span
 * @typedef {{
 *   start: number, length: number, chord: string | null, bar: number,
 *   height: number, first: boolean, last: boolean, phraseEnd: boolean,
 *   high: boolean, beforeHigh: boolean, afterHigh: boolean, held: boolean, holdingOn: boolean,
 *   rests: boolean
 * }} Unit
 *   start/length: ticks; bar: the written bar's index; height: where the arc is (0 to 1);
 *   first/last: of the tune; phraseEnd: the end of a phrase; high: its strain's high point;
 *   beforeHigh / afterHigh: the unit before it, the bar after it; held: the melody holds through it (no new note);
 *   holdingOn: a melody note from before still sounds as it starts;
 *   rests: the band has no chord (N.C.) and the melody is silent, so the line rests too
 */

/**
 * @param {Lead} lead
 * @returns {Unit[]}
 */
export function phrasePlan(lead) {
	const offset = isWhole(lead.score.bars[0]) ? 0 : 1;
	const bars = lead.score.bars.slice(offset);
	const units = bars.flatMap((bar, place) =>
		chordSpans(lead, bar).map((span) => ({ ...span, bar: place + offset, place }))
	);
	const strains = findStrains(lead, bars.length, offset).map((strain) => {
		const phrases = findPhrases(lead, bars.slice(strain.from, strain.to + 1)).map((phrase) => ({
			from: phrase.from + strain.from,
			to: phrase.to + strain.from
		}));
		return { ...strain, phrases, high: highPoint(lead, bars, strain, phrases) };
	});
	return units.map((unit, i) => {
		const strain =
			strains.find((each) => unit.place >= each.from && unit.place <= each.to) ?? strains[0];
		const lastOfBar = units[i + 1]?.place !== unit.place;
		const { high } = strain;
		return {
			start: unit.start,
			length: unit.length,
			chord: unit.chord,
			bar: unit.bar,
			height: arcHeight(unit.place, strain, high),
			first: i === 0,
			last: i === units.length - 1,
			phraseEnd: lastOfBar && strain.phrases.some((phrase) => phrase.to === unit.place),
			high: unit.place === high && units[i - 1]?.place !== unit.place,
			beforeHigh: units[i + 1]?.place === high && unit.place !== high,
			afterHigh: unit.place === high + 1,
			held: isHeld(lead, unit),
			holdingOn: lead.notes.some(
				(note) => note.start < unit.start && note.start + note.length > unit.start
			),
			rests: unit.chord === null && isSilent(lead, unit)
		};
	});
}

/**
 * A bar cut where its chord changes.
 * @param {Lead} lead
 * @param {import('../roll/readScore.js').ScoreBar} bar
 */
function chordSpans(lead, bar) {
	const step = TICKS_PER_QUARTER;
	const starts = [bar.start];
	for (let tick = bar.start + step; tick < bar.start + bar.length; tick += step) {
		if (lead.chordAt(tick) !== lead.chordAt(tick - step)) starts.push(tick);
	}
	return starts.map((start, i) => ({
		start,
		length: (starts[i + 1] ?? bar.start + bar.length) - start,
		chord: lead.chordAt(start)
	}));
}

/**
 * A strain's high point: where the melody holds a long note high up,
 * leaving the line room to climb under it; not in the strain's last phrase
 * (that's where the line comes home). A beat longer counts as much as
 * HIGH_COUNTS semitones higher; the first best bar wins.
 * @param {Lead} lead
 * @param {import('../roll/readScore.js').ScoreBar[]} bars the whole bars
 * @param {Span} strain
 * @param {Span[]} phrases its phrases
 * @returns {number} a bar's place
 */
function highPoint(lead, bars, strain, phrases) {
	const pitches = lead.notes.map((note) => note.midi).sort((a, b) => a - b);
	const middle = pitches[Math.floor(pitches.length / 2)] ?? 60;
	const room = (/** @type {import('./readLead.js').LeadNote} */ note) =>
		note.length / TICKS_PER_QUARTER + (note.midi - middle) / HIGH_COUNTS;
	const lastChoice = phrases.length > 1 ? (phrases.at(-1)?.from ?? strain.to + 1) : strain.to + 1;
	let best = strain.from;
	let most = -Infinity;
	for (let place = strain.from; place < lastChoice; place++) {
		const bar = bars[place];
		const inBar = lead.notes.filter(
			(note) => note.start >= bar.start && note.start < bar.start + bar.length
		);
		const score = Math.max(-Infinity, ...inBar.map(room));
		if (score > most) {
			most = score;
			best = place;
		}
	}
	return best;
}

/**
 * The arc: from ARC_START up to the high point, then down to 0 at the strain's end.
 * @param {number} place the bar's place
 * @param {Span} strain
 * @param {number} high the high point's place
 */
function arcHeight(place, { from, to }, high) {
	if (place <= high)
		return ARC_START + (1 - ARC_START) * ((place - from) / Math.max(1, high - from));
	return 1 - (place - high) / Math.max(1, to - high);
}

/**
 * The melody holds through it: a note sounds as it starts and none starts after.
 * @param {Lead} lead
 * @param {{ start: number, length: number }} unit
 */
function isHeld(lead, { start, length }) {
	const end = start + length;
	const sounding = lead.notes.some(
		(note) => note.start <= start && note.start + note.length > start
	);
	const starting = lead.notes.some((note) => note.start > start && note.start < end);
	return (
		sounding &&
		!starting &&
		lead.notes.some((note) => note.start <= start && note.start + note.length >= end)
	);
}

/**
 * No melody note sounds anywhere in it.
 * @param {Lead} lead
 * @param {{ start: number, length: number }} unit
 */
function isSilent(lead, { start, length }) {
	return !lead.notes.some(
		(note) => note.start < start + length && note.start + note.length > start
	);
}

/** @param {import('../roll/readScore.js').ScoreBar | undefined} bar */
function isWhole(bar) {
	if (!bar) return true;
	return bar.length >= (bar.meter.num * 4 * TICKS_PER_QUARTER) / bar.meter.den;
}
