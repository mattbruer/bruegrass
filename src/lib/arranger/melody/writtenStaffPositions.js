/**
 * Where each written note sits on the staff (abcjs's diatonic pitch, 0 =
 * middle C), so a note written out again keeps the letter it was typed
 * with: ^c stays C♯, never D♭. What the user typed is never respelled.
 */

const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const MIDDLE_C = 60;
/** The furthest a written letter can be from the pitch it plays: a double sharp or flat. */
const MAX_ALTERATION = 2;

/**
 * @param {any} tune abcjs's parse
 * @returns {(startChar: number | undefined, midi: number) => number | undefined}
 *   the staff position a played note was written at (none: not known)
 */
export function staffPositionReader(tune) {
	/** @type {Map<number, number[]>} */
	const byChar = new Map();
	for (const line of tune.lines ?? []) {
		for (const staff of line.staff ?? []) {
			for (const voice of staff.voices ?? []) {
				for (const element of voice) {
					if (element.el_type === 'note' && element.pitches) {
						byChar.set(element.startChar, writtenPositions(element));
					}
				}
			}
		}
	}
	return (startChar, midi) =>
		startChar === undefined ? undefined : writtenLetter(byChar.get(startChar) ?? [], midi);
}

/**
 * The staff positions of a written note or chord.
 * @param {{ pitches?: { pitch: number }[] }} element abcjs's note
 */
export function writtenPositions(element) {
	return (element.pitches ?? []).map((p) => p.pitch);
}

/**
 * Of a written note's (or chord's) staff positions, the one this pitch is
 * (none: it isn't any of them, e.g. a voice written in another octave than it plays).
 * @param {number[]} positions
 * @param {number} midi
 */
export function writtenLetter(positions, midi) {
	let best;
	let distance = MAX_ALTERATION + 1;
	for (const position of positions) {
		const away = Math.abs(naturalMidi(position) - midi);
		if (away < distance) {
			best = position;
			distance = away;
		}
	}
	return best;
}

/**
 * Can this pitch still be written with this letter (no more than a double sharp or flat)?
 * @param {number} position
 * @param {number} midi
 */
export function fitsLetter(position, midi) {
	return Math.abs(naturalMidi(position) - midi) <= MAX_ALTERATION;
}

/** @param {number} position */
function naturalMidi(position) {
	const octave = Math.floor(position / 7);
	return MIDDLE_C + 12 * octave + NATURAL[position - 7 * octave];
}
