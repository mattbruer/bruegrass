/**
 * Where each written note sits on the staff (abcjs's diatonic pitch, 0 =
 * middle C), so a note written out again keeps the letter it was written
 * with: ^c stays C♯, never D♭.
 */

const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const MIDDLE_C = 60;
/** The furthest a written letter can be from the pitch it plays: a double sharp or flat. */
const MAX_ALTERATION = 2;

/**
 * @param {any} tune abcjs's parse
 * @returns {(startChar: number | undefined, midi: number) => number | undefined}
 *   the staff position a played note was written at (none: not known, e.g. a
 *   voice written in another octave than it plays)
 */
export function staffPositionReader(tune) {
	/** @type {Map<number, number[]>} */
	const byChar = new Map();
	for (const line of tune.lines ?? []) {
		for (const staff of line.staff ?? []) {
			for (const voice of staff.voices ?? []) {
				for (const element of voice) {
					if (element.el_type !== 'note' || !element.pitches) continue;
					byChar.set(
						element.startChar,
						element.pitches.map((/** @type {{ pitch: number }} */ p) => p.pitch)
					);
				}
			}
		}
	}
	return (startChar, midi) =>
		startChar === undefined ? undefined : closestLetter(byChar.get(startChar) ?? [], midi);
}

/**
 * Of a written note's (or chord's) staff positions, the one this pitch is.
 * @param {number[]} positions
 * @param {number} midi
 */
function closestLetter(positions, midi) {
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

/** @param {number} position */
function naturalMidi(position) {
	const octave = Math.floor(position / 7);
	return MIDDLE_C + 12 * octave + NATURAL[position - 7 * octave];
}
