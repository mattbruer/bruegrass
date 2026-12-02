/**
 * Pedal point: one low note held under the chords as they move, the key's
 * note or its 5th, struck again only where a part of the song begins, a
 * repeat or an ending (docs/theory/applying-the-theory.md §9).
 */
import { chordChanges, heldOn } from '../pad/heldNotes.js';

/** The pedal lives in this octave (MIDI C3 to B3). */
const LOWEST = 48;
/** Semitones above the key's note, by style (deviceParts.js). */
const ABOVE_THE_KEY = { tonic: 0, dominant: 7 };

/**
 * @param {import('../counterpoint/readLead.js').Lead} lead
 * @param {Set<number>} unbroken ticks a held note mustn't be tied over
 * @param {string} style
 */
export function pedalNotes(lead, unbroken, style) {
	const above = ABOVE_THE_KEY[/** @type {keyof typeof ABOVE_THE_KEY} */ (style)] ?? 0;
	const pc = (lead.key.tonic + above) % 12;
	const midi = LOWEST + ((((pc - LOWEST) % 12) + 12) % 12);
	const changes = chordChanges(lead);
	return heldOn(
		changes,
		changes.map((change) => (change.chord ? midi : null)),
		unbroken
	);
}
