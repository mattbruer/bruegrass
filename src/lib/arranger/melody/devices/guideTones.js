/**
 * Guide-tone line: one held note per chord, the 3rd or the 7th (the 3rd and
 * 5th on a triad), whichever the line reaches by the smallest step from the
 * one before (docs/theory/applying-the-theory.md §9). Chosen over the whole
 * tune at once, as a pad is (bestPad.js with one voice).
 */
import { bestPad } from '../pad/bestPad.js';
import { padChordTones } from '../pad/padVoicings.js';
import { chordChanges, heldOn, melodyDuring, middleOf } from '../pad/heldNotes.js';

/** The line's register (MIDI): E3 to the E above middle C. */
const LOWEST = 52;
const HIGHEST = 76;
/** Where it sits best: this far below the middle of the melody (semitones). */
const BELOW_THE_MELODY = 9;

/**
 * @param {string | null} chord
 * @returns {number[][]} each way the line can sound the chord (one note each)
 */
export function guideChoices(chord) {
	const tones = padChordTones(chord);
	if (!tones) return [];
	const guides = tones.notes.slice(0, 2);
	/** @type {number[][]} */
	const choices = [];
	for (let midi = LOWEST; midi <= HIGHEST; midi++) {
		if (guides.includes(midi % 12)) choices.push([midi]);
	}
	return choices;
}

/**
 * The line's pitch at each change.
 * @param {import('../counterpoint/readLead.js').Lead} lead
 * @param {import('../pad/heldNotes.js').Change[]} changes
 * @returns {(number | null)[]}
 */
export function guidePitches(lead, changes) {
	const slots = changes.map((change) => {
		const choices = guideChoices(change.chord);
		return {
			...change,
			choices: choices.length > 0 ? choices : [[]],
			melody: melodyDuring(lead, change)
		};
	});
	return bestPad(slots, middleOf(lead) - BELOW_THE_MELODY).map((voicing) => voicing[0] ?? null);
}

/**
 * @param {import('../counterpoint/readLead.js').Lead} lead
 * @param {Set<number>} unbroken ticks a held note mustn't be tied over
 */
export function guideNotes(lead, unbroken) {
	const changes = chordChanges(lead);
	return heldOn(changes, guidePitches(lead, changes), unbroken);
}
