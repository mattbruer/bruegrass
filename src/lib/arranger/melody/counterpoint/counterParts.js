/**
 * Counter-lines: a second melody against the lead, with its own rhythm,
 * instead of a harmony that copies the lead's rhythm
 * (docs/theory/applying-the-theory.md §7). Dev only for now. A counter-line
 * is a generated part like a harmony line (generatedParts.js keeps it in
 * the tune's V: line), so it follows the lead and the chords the same way.
 *
 * id: kept in the V: line (`sings=counter-below`); side: where it sits
 * against the lead; decorates: it plays the runs and turns where the lead
 * holds (with two lines, only the one below does).
 */
export const COUNTER_PARTS = Object.freeze([
	{ id: 'counter-below', name: 'Counter below', side: -1, decorates: true },
	{ id: 'counter-above', name: 'Counter above', side: 1, decorates: false }
]);

/** One tap each, as the harmony layouts: 2 parts is the lead and one line, 3 parts adds a second. */
export const COUNTER_LAYOUTS = Object.freeze([
	{ id: 'counter-two', name: '2 parts', parts: ['counter-below'] },
	{ id: 'counter-three', name: '3 parts', parts: ['counter-below', 'counter-above'] }
]);

/** The ways to write one, to compare by ear (counterCosts.js has each one's rules). */
export const COUNTER_STYLES = Object.freeze([
	{ id: 'chords', name: 'Over the chords' },
	{ id: 'species', name: 'Species' }
]);

/** @typedef {(typeof COUNTER_PARTS)[number]} CounterPart */

/** @param {string} sings a generated line's part id */
export function counterPart(sings) {
	return COUNTER_PARTS.find((part) => part.id === sings) ?? null;
}
