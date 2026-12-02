/**
 * The scale a harmony part builds its passing-note triads from: the chord's
 * scale as the chord-scale rules read it in the key with the chords around
 * it (theory/scaleOverChord.js), as steps of the key.
 */
import { scaleOverChord } from '../../theory/scaleOverChord.js';

/** How far to look for the chords around a time, in quarter notes, and at what spacing */
const LOOK = 48;
const SPACING = 1;
const REACH = 4;
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const LETTERS = 'CDEFGAB';
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];

/**
 * @param {import('./writeHarmonies.js').ChordAt} chordAt
 * @param {number} time quarter notes from bar 1
 * @param {import('../../theory/musicInKey.js').Key} key
 * @returns {import('../../theory/musicInKey.js').Note[] | null} null: no chord, or one the rules can't read
 */
export function harmonyScale(chordAt, time, key) {
	const name = chordAt(time);
	if (!name) return null;
	const scale = scaleOverChord(name, {
		key: key.tonic,
		before: changesFrom(chordAt, time, -SPACING, name).reverse(),
		after: changesFrom(chordAt, time, SPACING, name)
	});
	return scale && scale.notes.map((note) => stepOfKey(key, note));
}

/**
 * The next few different chords from a time, going forward or back.
 * @param {import('./writeHarmonies.js').ChordAt} chordAt
 * @param {number} time
 * @param {number} spacing negative: going back
 * @param {string} start
 */
function changesFrom(chordAt, time, spacing, start) {
	/** @type {string[]} */
	const found = [];
	let last = start;
	for (
		let at = time + spacing;
		Math.abs(at - time) <= LOOK && found.length < REACH;
		at += spacing
	) {
		const name = chordAt(at);
		if (!name || name === last) continue;
		found.push(name);
		last = name;
	}
	return found;
}

/**
 * A spelled note as a step of the key: its letter's place from the tonic's, its accidental.
 * @param {import('../../theory/musicInKey.js').Key} key
 * @param {string} name e.g. "Bb"
 */
function stepOfKey(key, name) {
	const letter = LETTERS.indexOf(name[0]);
	const step = (letter - key.letter + 7) % 7;
	const pc =
		(NATURAL_PC[letter] +
			(name.match(/#/g)?.length ?? 0) -
			(name.slice(1).match(/b/g)?.length ?? 0) +
			12) %
		12;
	const alt = ((pc - (key.pc + MAJOR_SCALE[step]) + 18) % 12) - 6;
	return { step, alt };
}
