/**
 * What the lines made of held notes share (pads, guide tones, pedal point):
 * where the chord changes, a pitch kept from one change to the next as one
 * long note, and the ticks a held note mustn't be tied over.
 */
import { phrasePlan } from '../counterpoint/phrasePlan.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

/**
 * @typedef {import('../counterpoint/readLead.js').Lead} Lead
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {{ start: number, length: number, chord: string | null }} Change
 */

/**
 * Where the chord changes, from the counter-line's units (a bar, or part of
 * one): silence where the band has no chord and the melody rests.
 * @param {Lead} lead
 * @returns {Change[]}
 */
export function chordChanges(lead) {
	/** @type {Change[]} */
	const changes = [];
	for (const unit of phrasePlan(lead)) {
		const chord = unit.rests ? null : unit.chord;
		const last = changes.at(-1);
		if (last && last.chord === chord && last.start + last.length === unit.start)
			last.length += unit.length;
		else changes.push({ start: unit.start, length: unit.length, chord });
	}
	return changes;
}

/**
 * One voice's notes: a pitch kept from one change to the next is one long note.
 * @param {Change[]} changes
 * @param {(number | null)[]} pitches the voice's at each change
 * @param {Set<number>} unbroken
 * @returns {DrawnNote[]}
 */
export function heldOn(changes, pitches, unbroken) {
	/** @type {DrawnNote[]} */
	const notes = [];
	changes.forEach((change, i) => {
		const midi = pitches[i];
		if (midi === null) return;
		const last = notes.at(-1);
		const joins =
			last &&
			last.midi === midi &&
			last.start + last.length === change.start &&
			!unbroken.has(change.start);
		if (joins) last.length += change.length;
		else notes.push({ midi, start: change.start, length: change.length });
	});
	return notes;
}

/**
 * The bars a tie mustn't reach: after a repeat sign, at an ending, at a new part.
 * @param {string} abc
 * @param {Lead} lead
 */
export function noTiesInto(abc, lead) {
	const bars = lead.score.bars;
	const ticks = new Set();
	bars.forEach((bar, i) => {
		const between = i > 0 ? abc.slice(bars[i - 1].to ?? 0, bar.from ?? 0) : '';
		if (/:|\[\d|\|\s*\d/.test(between) || lead.sectionStarts.has(i)) ticks.add(bar.start);
	});
	return ticks;
}

/** @param {Lead} lead */
export function middleOf(lead) {
	const pitches = lead.notes.map((note) => note.midi).sort((a, b) => a - b);
	return pitches[Math.floor(pitches.length / 2)] ?? 67;
}

/**
 * The lead's notes sounding while a change lasts.
 * @param {Lead} lead
 * @param {Change} change
 */
export function melodyDuring(lead, change) {
	return lead.notes.filter(
		(note) => note.start < change.start + change.length && note.start + note.length > change.start
	);
}

/**
 * One voice's notes, struck where the rhythm says inside each change (a
 * chord that's still sounding at a bar line is struck again by the bar's pattern).
 * @param {Change[]} changes
 * @param {(number | null)[]} pitches the voice's at each change
 * @param {Lead} lead
 * @param {(beats: number) => { at: number, length: number }[]} hits see padRhythms.js
 * @returns {DrawnNote[]}
 */
export function struckOn(changes, pitches, lead, hits) {
	/** @type {DrawnNote[]} */
	const notes = [];
	changes.forEach((change, i) => {
		const midi = pitches[i];
		if (midi === null) return;
		const end = change.start + change.length;
		for (const bar of lead.score.bars) {
			if (bar.start >= end || bar.start + bar.length <= change.start) continue;
			for (const hit of hits(bar.length / TICKS_PER_QUARTER)) {
				const start = bar.start + hit.at * TICKS_PER_QUARTER;
				if (start < change.start || start >= end) continue;
				const length = Math.min(hit.length * TICKS_PER_QUARTER, end - start);
				notes.push({ midi, start, length });
			}
		}
	});
	return notes;
}
