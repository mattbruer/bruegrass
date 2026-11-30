/**
 * Counter-lines: a second melody against the lead, with its own rhythm,
 * instead of a harmony that copies the lead's rhythm
 * (docs/theory/applying-the-theory.md §7). Dev only for now. A counter-line
 * is a generated part like a harmony line (generatedParts.js keeps it in
 * the tune's V: line), so it follows the lead and the chords the same way.
 *
 * id: kept in the V: line (`sings=counter-below`); side: where it sits
 * against the lead; range: where it lives, semitones from the middle of the
 * lead's notes to its lowest note and how wide (onKeyNote: its lowest note
 * moved down to the key's note); outside: the line it sits beyond (the
 * lowest of three is under the line below), written first and never crossed.
 *
 * In this order the lines are written, each against those before it; the
 * first of a layout plays the runs and turns where the lead holds, the
 * others keep plainer.
 */
export const COUNTER_PARTS = Object.freeze([
	{
		id: 'counter-below',
		name: 'Counter below',
		side: -1,
		range: { from: -10, wide: 14, onKeyNote: true }
	},
	{ id: 'counter-above', name: 'Counter above', side: 1, range: { from: 3, wide: 9 } },
	{
		id: 'counter-lowest',
		name: 'Counter lowest',
		side: -1,
		range: { from: -22, wide: 14, onKeyNote: true },
		outside: 'counter-below'
	},
	{
		id: 'counter-highest',
		name: 'Counter highest',
		side: 1,
		range: { from: 10, wide: 10 },
		outside: 'counter-above'
	}
]);

/** One tap each, as the harmony layouts: 2 parts is the lead and one line; 3 parts puts the lead in any voice. */
export const COUNTER_LAYOUTS = Object.freeze([
	{ id: 'counter-two', name: '2 parts', parts: ['counter-below'] },
	{ id: 'counter-three-top', name: '3, lead on top', parts: ['counter-below', 'counter-lowest'] },
	{ id: 'counter-three', name: '3, lead in the middle', parts: ['counter-below', 'counter-above'] },
	{
		id: 'counter-three-bottom',
		name: '3, lead at the bottom',
		parts: ['counter-above', 'counter-highest']
	}
]);

/**
 * The ways to write one, to compare by ear (writeCounterLine.js has each
 * one's rules). Own rhythm: over the chords, in a rhythm of its own against
 * the lines written before it (the same as Over the chords for the first).
 */
export const COUNTER_STYLES = Object.freeze([
	{ id: 'chords', name: 'Over the chords' },
	{ id: 'species', name: 'Species' },
	{ id: 'apart', name: 'Own rhythm' }
]);

/**
 * @typedef {{
 *   id: string, name: string, side: number,
 *   range: { from: number, wide: number, onKeyNote?: boolean }, outside?: string
 * }} CounterPart
 */

/**
 * @param {string} sings a generated line's part id
 * @returns {CounterPart | null}
 */
export function counterPart(sings) {
	return COUNTER_PARTS.find((part) => part.id === sings) ?? null;
}

/**
 * The lines written before this one, of those written from the same lead.
 * @param {CounterPart} part
 * @param {{ sings: string }[]} alongside
 * @returns {CounterPart[]}
 */
export function linesBefore(part, alongside) {
	const at = COUNTER_PARTS.indexOf(part);
	return COUNTER_PARTS.slice(0, at).filter((each) =>
		alongside.some((line) => line.sings === each.id)
	);
}
