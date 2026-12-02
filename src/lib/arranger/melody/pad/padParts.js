/**
 * Pads: long held chords under the lead, a block of 2, 3 or 4 voices
 * chosen together so each chord change moves as little as it can
 * (docs/theory/applying-the-theory.md §8). Each voice is a generated part
 * like a harmony line (generatedParts.js keeps it in the tune's V: line,
 * `sings=pad-2`); every voice works out the whole pad and keeps its own.
 *
 * id: kept in the V: line, so it must stay the same once songs use it;
 * voice: 0 is the top. A layout is how many voices.
 */
export const PAD_PARTS = Object.freeze([
	{ id: 'pad-1', name: 'Pad top', voice: 0 },
	{ id: 'pad-2', name: 'Pad 2', voice: 1 },
	{ id: 'pad-3', name: 'Pad 3', voice: 2 },
	{ id: 'pad-4', name: 'Pad 4', voice: 3 }
]);

export const PAD_LAYOUTS = Object.freeze([
	{ id: 'pad-two', name: '2 voices', parts: ['pad-1', 'pad-2'] },
	{ id: 'pad-three', name: '3 voices', parts: ['pad-1', 'pad-2', 'pad-3'] },
	{ id: 'pad-four', name: '4 voices', parts: ['pad-1', 'pad-2', 'pad-3', 'pad-4'] }
]);

/**
 * How a pad is voiced, as data; a new way is one entry. `color`: the 9th
 * for the root and the 13th for the 5th (padVoicings.js withColor);
 * `open`: spread wider than an octave (drop 2).
 */
export const PAD_STYLES = Object.freeze([
	{ id: 'close', name: 'Close', color: false, open: false },
	{ id: 'open', name: 'Open', color: false, open: true },
	{ id: 'color', name: 'Color (9 and 13)', color: true, open: false }
]);

/** @typedef {(typeof PAD_STYLES)[number]} PadStyle */

/** @typedef {(typeof PAD_PARTS)[number]} PadPart */

/**
 * @param {string} sings a generated line's part id
 * @returns {PadPart | null}
 */
export function padPart(sings) {
	return PAD_PARTS.find((part) => part.id === sings) ?? null;
}

/**
 * How many voices the pad from one lead has.
 * @param {{ sings: string }[]} alongside the lines written from that lead
 */
export function padVoiceCount(alongside) {
	return alongside.filter((line) => padPart(line.sings)).length;
}
