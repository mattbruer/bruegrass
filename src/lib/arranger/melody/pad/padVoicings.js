/**
 * The ways a pad could voice one chord: every close voicing of n notes in
 * the pad's register that has the chord's most telling notes, or, open,
 * each of those with its second note from the top dropped an octave (drop 2). Which one is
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
const OCTAVE = 12;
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
 * @param {boolean} [color] the 9th stands in for the root and the 13th (6th) for the 5th (withColor)
 * @returns {ChordTones | null}
 */
export function padChordTones(name, color = false) {
	const chord = name ? readChordName(name.split('/')[0]) : null;
	if (!chord) return null;
	const written = [...new Set(toneSemitones(chord.type).map((tone) => tone % 12))];
	const all = color ? withColor(written) : written;
	const demoted = color ? [7, 0].filter((tone) => written.includes(tone)) : [];
	const semitones = [
		...all
			.filter((tone) => !demoted.includes(tone))
			.sort((a, b) => order(a, all, written) - order(b, all, written) || a - b),
		...demoted
	];
	return { notes: semitones.map((tone) => (chord.root + tone) % 12), semitones };
}

/**
 * Color tones: the bass plays the root and the guitar strums the 5th, so
 * the 9th can take the root's place and the 13th (6th) the 5th's; the 3rd
 * and 7th are what define the chord. The root and 5th stay, last, for a
 * pad with more voices than the chord has tones. A minor chord takes the
 * 11th for the 5th (its 13th is the Dorian note, not every minor's). Left
 * alone: a chord with no 3rd or sus note, a tension already written (b9,
 * #9), a 5th that isn't perfect (dim, m7b5, aug).
 * @param {number[]} tones semitones above the root
 */
function withColor(tones) {
	const defined = tones.some((tone) => [2, 3, 4, 5].includes(tone));
	if (!defined || !tones.includes(7)) return tones;
	const minor = tones.includes(3) && !tones.includes(4);
	const altered = tones.includes(1) || (tones.includes(3) && tones.includes(4));
	const added = [];
	if (!altered) added.push(2);
	added.push(minor ? 5 : 9);
	return [...new Set([...tones, ...added])];
}

/**
 * rank, except that an added 9th is a tension, never the sus note.
 * @param {number} tone
 * @param {number[]} all the chord's tones with any color added
 * @param {number[]} written the chord's own
 */
function order(tone, all, written) {
	return tone === 2 && !written.includes(2) ? 3 : rank(tone, all);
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
 * @param {boolean} [open] drop 2: spread wider than an octave
 * @returns {number[][]}
 */
export function padVoicings(tones, count, open = false) {
	if (!open) return closeVoicings(tones, count, HIGHEST);
	const dropped = closeVoicings(tones, count, HIGHEST + OCTAVE)
		.map(dropTwo)
		.filter((voicing) => voicing.every((midi) => fitsTheRegister(midi, tones)));
	return [...new Map(dropped.map((voicing) => [voicing.join(), voicing])).values()];
}

/**
 * The second note from the top an octave lower (a 2-note voicing: its lower note).
 * @param {number[]} voicing lowest first
 */
function dropTwo(voicing) {
	const at = voicing.length - 2;
	if (at < 0) return voicing;
	return [voicing[at] - OCTAVE, ...voicing.filter((_, i) => i !== at)];
}

/**
 * In the pad's register, and no 3rd or tension too low to sound clear.
 * @param {number} midi
 * @param {ChordTones} tones
 */
function fitsTheRegister(midi, tones) {
	const tone = tones.semitones[tones.notes.indexOf(midi % 12)];
	return midi >= lowestFor(tone) && midi <= HIGHEST;
}

/**
 * Every close voicing of `count` notes up to a top note, lowest first.
 * @param {ChordTones} tones
 * @param {number} count
 * @param {number} highest
 * @returns {number[][]}
 */
function closeVoicings(tones, count, highest) {
	const needed = tones.notes.slice(0, count);
	const doublable = tones.notes.filter((_, i) => [0, 6, 7, 8].includes(tones.semitones[i]));
	const usable = [];
	for (let midi = LOWEST; midi <= highest; midi++) {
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
