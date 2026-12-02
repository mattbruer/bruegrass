/**
 * A pad voice's music: the whole pad worked out from the lead (bestPad.js),
 * and this voice's notes from it. A note both chords share is held on,
 * tied over the bar line, but never into a repeat, an ending or a new part
 * (what's played next there isn't the next bar written).
 */
import { phrasePlan } from '../counterpoint/phrasePlan.js';
import { lineMusicOver, readLeadLane } from '../harmony/lineFromLead.js';
import { bestPad } from './bestPad.js';
import { padPart, PAD_PARTS } from './padParts.js';
import { padChordTones, padVoicings } from './padVoicings.js';

/** Where the pad's top voice sits best: this far below the middle of the melody (semitones). */
const BELOW_THE_MELODY = 5;

/**
 * @typedef {import('../counterpoint/readLead.js').Lead} Lead
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {{ start: number, length: number, chord: string | null }} Change
 */

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 * @param {import('../harmony/writeHarmonies.js').HarmonyOf} line sings: a pad part (padParts.js)
 * @param {{ sings: string }[]} alongside the lines written from the same lead (the pad's other voices)
 * @returns {string | null} its music (no V: line); null when the lead can't be found
 */
export function padMusic(abc, tune, chordAt, { lead, sings }, alongside) {
	const part = padPart(sings);
	const lane = part && readLeadLane(abc, tune, chordAt, lead);
	if (!part || !lane) return null;
	const voices = PAD_PARTS.filter(
		(each) => each === part || alongside.some((line) => line.sings === each.id)
	);
	const pad = padNotes(lane.lead, voices.length, noTiesInto(abc, lane.lead));
	return lineMusicOver(abc, lane, pad[voices.length - 1 - voices.indexOf(part)]);
}

/**
 * Every voice's notes, lowest voice first.
 * @param {Lead} lead
 * @param {number} count how many voices
 * @param {Set<number>} unbroken ticks a held note mustn't be tied over
 * @returns {DrawnNote[][]}
 */
export function padNotes(lead, count, unbroken) {
	const changes = chordChanges(lead);
	const slots = changes.map((change) => {
		const tones = padChordTones(change.chord);
		const choices = tones ? padVoicings(tones, count) : [];
		return {
			...change,
			choices: choices.length > 0 ? choices : [[]],
			melody: lead.notes.filter(
				(note) =>
					note.start < change.start + change.length && note.start + note.length > change.start
			)
		};
	});
	const voicings = bestPad(slots, middleOf(lead) - BELOW_THE_MELODY);
	return Array.from({ length: count }, (_, voice) =>
		heldOn(
			changes,
			voicings.map((voicing) => voicing[voice] ?? null),
			unbroken
		)
	);
}

/**
 * Where the chord changes, from the counter-line's units (a bar, or part of
 * one): silence where the band has no chord and the melody rests.
 * @param {Lead} lead
 * @returns {Change[]}
 */
function chordChanges(lead) {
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
function heldOn(changes, pitches, unbroken) {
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
function noTiesInto(abc, lead) {
	const bars = lead.score.bars;
	const ticks = new Set();
	bars.forEach((bar, i) => {
		const between = i > 0 ? abc.slice(bars[i - 1].to ?? 0, bar.from ?? 0) : '';
		if (/:|\[\d|\|\s*\d/.test(between) || lead.sectionStarts.has(i)) ticks.add(bar.start);
	});
	return ticks;
}

/** @param {Lead} lead */
function middleOf(lead) {
	const pitches = lead.notes.map((note) => note.midi).sort((a, b) => a - b);
	return pitches[Math.floor(pitches.length / 2)] ?? 67;
}
