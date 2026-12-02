/**
 * The ways a pad could voice one chord: every close voicing of n notes in
 * the pad's register that has the chord's most telling notes. Which one is
 * played is bestPad.js's choice. The rules are Berklee's for string pads
 * (docs/theory/applying-the-theory.md §8).
 */
import { readChordName, toneSemitones } from '../../theory/chordTypes.js';

/** The pad's register (MIDI): around the middle-C octave. */
const LOWEST = 48; // C3
const HIGHEST = 79; // G5
/** Berklee: a 3rd no lower than the E below middle C, a 7th or tension no lower than the G. */
const LOWEST_THIRD = 52;
const LOWEST_TENSION = 55;
/** Close voicing: all the notes within an octave. */
const WIDEST = 12;
/** No two neighbouring voices a half step apart. */
const NARROWEST_GAP = 2;

/**
 * @typedef {{ notes: number[], semitones: number[] }} ChordTones
 *   notes: pitch classes, most telling first; semitones: each one's above the root
 */

/**
 * A chord's notes in the order a pad wants them: the 3rd (or the sus note),
 * the 7th (or 6th), the 5th, tensions, and the root last (the bass plays it).
 * @param {string | null} name a chord name, slash bass and all
 * @returns {ChordTones | null}
 */
export function padChordTones(name) {
	const chord = name ? readChordName(name.split('/')[0]) : null;
	if (!chord) return null;
	const all = toneSemitones(chord.type).map((tone) => tone % 12);
	const semitones = [...new Set(all)].sort((a, b) => rank(a, all) - rank(b, all) || a - b);
	return { notes: semitones.map((tone) => (chord.root + tone) % 12), semitones };
}

/**
 * @param {number} tone semitones above the root
 * @param {number[]} all the chord's
 */
function rank(tone, all) {
	const hasThird = all.includes(3) || all.includes(4);
	const hasSeventh = all.includes(10) || all.includes(11);
	if (tone === 3 || tone === 4 || (!hasThird && (tone === 5 || tone === 2))) return 0;
	if (tone === 10 || tone === 11 || (!hasSeventh && tone === 9)) return 1;
	if (tone >= 6 && tone <= 8) return 2;
	if (tone === 0) return 4;
	return 3;
}

/**
 * Every voicing of `count` notes, lowest first.
 * @param {ChordTones} tones
 * @param {number} count
 * @returns {number[][]}
 */
export function padVoicings(tones, count) {
	const needed = tones.notes.slice(0, count);
	const doublable = tones.notes.filter((_, i) => [0, 6, 7, 8].includes(tones.semitones[i]));
	const usable = [];
	for (let midi = LOWEST; midi <= HIGHEST; midi++) {
		const at = tones.notes.indexOf(midi % 12);
		if (at >= 0 && midi >= lowestFor(tones.semitones[at])) usable.push(midi);
	}
	/** @type {number[][]} */
	const found = [];
	/** @param {number[]} chosen @param {number} from */
	const build = (chosen, from) => {
		if (chosen.length === count) {
			const pcs = chosen.map((midi) => midi % 12);
			const covers = needed.every((pc) => pcs.includes(pc));
			const doubled = pcs.filter((pc, i) => pcs.indexOf(pc) !== i);
			if (covers && doubled.every((pc) => doublable.includes(pc))) found.push([...chosen]);
			return;
		}
		for (let i = from; i < usable.length; i++) {
			const note = usable[i];
			const last = chosen.at(-1);
			if (last !== undefined && note - last < NARROWEST_GAP) continue;
			if (chosen.length > 0 && note - chosen[0] > WIDEST) break;
			build([...chosen, note], i + 1);
		}
	};
	build([], 0);
	return found;
}

/** @param {number} tone semitones above the root */
function lowestFor(tone) {
	if (tone === 3 || tone === 4) return LOWEST_THIRD;
	if (tone === 0 || (tone >= 6 && tone <= 8)) return LOWEST;
	return LOWEST_TENSION;
}
