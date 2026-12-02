/**
 * Approach notes: the guide-tone line, but each change is led into by a
 * short note a half step from where it lands, from below when the line is
 * rising or the same, from above when it's falling
 * (docs/theory/applying-the-theory.md §9). The approach takes the last
 * eighth of the chord before, which must last a beat, and is never played
 * into a repeat, an ending or a new part.
 */
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { chordChanges } from '../pad/heldNotes.js';
import { guidePitches } from './guideTones.js';

/** How long an approach note sounds, ticks. */
const APPROACH = TICKS_PER_QUARTER / 2;
/** A chord shorter than this has no room for one, ticks. */
const ROOM = TICKS_PER_QUARTER;

/**
 * @param {import('../counterpoint/readLead.js').Lead} lead
 * @param {Set<number>} unbroken ticks the line mustn't lead into
 * @returns {import('../pad/heldNotes.js').DrawnNote[]}
 */
export function approachNotes(lead, unbroken) {
	const changes = chordChanges(lead);
	const pitches = guidePitches(lead, changes);
	/** @type {import('../pad/heldNotes.js').DrawnNote[]} */
	const notes = [];
	changes.forEach((change, i) => {
		const midi = pitches[i];
		if (midi === null) return;
		const next = changes[i + 1];
		const target = pitches[i + 1];
		const approach = next && target != null ? approachTo(midi, target) : null;
		const leadsIn =
			approach !== null &&
			next.start === change.start + change.length &&
			!unbroken.has(next.start) &&
			change.length >= ROOM;
		const held = leadsIn ? change.length - APPROACH : change.length;
		notes.push({ midi, start: change.start, length: held });
		if (leadsIn) notes.push({ midi: approach, start: change.start + held, length: APPROACH });
	});
	return notes;
}

/**
 * The note a half step from the target, on the side the line comes from.
 * @param {number} from where the line is
 * @param {number} target where it's going
 * @returns {number | null} null when `from` already is that note
 */
function approachTo(from, target) {
	const approach = target < from ? target + 1 : target - 1;
	return approach === from ? null : approach;
}
