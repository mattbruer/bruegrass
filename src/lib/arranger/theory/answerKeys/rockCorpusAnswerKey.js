/**
 * An answer key from one analysis in the Rock Corpus (de Clercq & Temperley,
 * rockcorpus.midside.com, CC BY 4.0; reference/rock-corpus): 200 songs, each
 * analysed by two theorists in Roman numerals, with the key and its changes.
 *
 * An analysis is written as rules that name sections and repeat them:
 *   Vr: I V | vi IV |
 *   S: [C] $Vr $Vr*2 $Ch
 * S is the whole song; `$Vr` stands for that rule, `*2` repeats it, `[C]`
 * is a key (tonic only: the corpus doesn't say major or minor, so each
 * stretch in one key takes the mode of its own I chord), `[4/4]` a
 * meter. Chords are numerals from the key: upper case major, lower case
 * minor, `7` a major or minor 7th (V7 a dominant), `d7` dominant, `h7`
 * half-diminished, `x7` diminished, `o` diminished triad, `a` augmented,
 * `s4` suspended, `/IV` applied to that degree; 6, 64, 65, 43, 42 are inversions.
 */

import { readNumeral } from './readNumeral.js';
import { readChordName } from '../chordTypes.js';

/** @typedef {import('./scoreReadings.js').AnswerKey} AnswerKey */

const DEGREES = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NUMERAL =
	/^([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)([^/]*)(?:\/([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i))?$/;

/**
 * @param {string} title
 * @param {string} text one .har file
 * @returns {AnswerKey}
 */
export function rockCorpusAnswerKey(title, text) {
	const rules = readRules(text);
	/** @type {{ chord: string, numeral: string, stretch: number, key: { tonic: number, minor: boolean } }[]} */
	const chords = [];
	let tonic = 0;
	let stretch = 0;
	for (const token of expand(rules, 'S', 0)) {
		const key = token.match(/^\[([A-G][#b]?)\]$/);
		if (key) {
			if (pitchOf(key[1]) !== tonic) stretch += 1;
			tonic = pitchOf(key[1]);
			continue;
		}
		const chord = chordName(token, tonic);
		if (chord) chords.push({ chord, numeral: token, stretch, key: { tonic, minor: false } });
	}
	for (const each of chords) each.key.minor = minorStretch(chords, each.stretch);
	return {
		title,
		source: 'Rock Corpus (de Clercq & Temperley)',
		key: { tonic: { letter: 0, accidental: 0 }, minor: false },
		chords: chords.map(({ chord, key, numeral }) => ({
			chord,
			key,
			numeral: readNumeral(numeral, readChordName(chord)?.root ?? key.tonic, key.tonic) ?? undefined
		}))
	};
}

/**
 * A stretch in one key is minor when its I chord is minor more often than major.
 * @param {{ numeral: string, stretch: number }[]} chords
 * @param {number} stretch
 */
function minorStretch(chords, stretch) {
	const tonics = chords.filter(
		(each) =>
			each.stretch === stretch &&
			/^(I|i)(?![IViv])/.test(each.numeral) &&
			!each.numeral.includes('/')
	);
	return tonics.filter((each) => each.numeral.startsWith('i')).length > tonics.length / 2;
}

/** @param {string} text */
function readRules(text) {
	/** @type {Map<string, string[]>} */
	const rules = new Map();
	for (const line of text.split('\n')) {
		const rule = line.replace(/%.*/, '').match(/^\s*([^\s:]+):(.*)$/);
		if (rule) rules.set(rule[1], rule[2].trim().split(/\s+/).filter(Boolean));
	}
	return rules;
}

/**
 * The song as a flat list of chords and key changes.
 * @param {Map<string, string[]>} rules
 * @param {string} name
 * @param {number} depth guards against a rule that names itself
 * @returns {string[]}
 */
function expand(rules, name, depth) {
	if (depth > 20) return [];
	return (rules.get(name) ?? []).flatMap((token) => {
		const call = token.match(/^\$([^*]+)(?:\*(\d+))?$/);
		if (!call) return [token];
		const once = expand(rules, call[1], depth + 1);
		return Array.from({ length: Number(call[2] ?? 1) }, () => once).flat();
	});
}

/**
 * @param {string} token e.g. "V7/vi", "iih7", "bVII", "I64"
 * @param {number} tonic
 * @returns {string | null} null for anything that isn't a chord (barlines, meters, dots)
 */
function chordName(token, tonic) {
	const match = token.match(NUMERAL);
	if (!match) return null;
	const [, accidental, numeral, rest, targetAccidental, target] = match;
	const of = target ? stepFrom(0, targetAccidental, target) : 0;
	const root = (tonic + of + stepFrom(0, accidental, numeral)) % 12;
	return NAMES[root] + quality(numeral, rest);
}

/**
 * @param {number} from
 * @param {string} accidental
 * @param {string} numeral
 */
function stepFrom(from, accidental, numeral) {
	const sign = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
	return (from + DEGREES[/** @type {keyof DEGREES} */ (numeral.toUpperCase())] + sign + 12) % 12;
}

/**
 * @param {string} numeral
 * @param {string} rest what follows the numeral: "7", "d7", "h65", "o", "s4", "64"
 */
function quality(numeral, rest) {
	const minor = numeral === numeral.toLowerCase();
	const seventh = /7|65|43|42/.test(rest);
	if (rest.startsWith('s')) return seventh ? '7sus4' : 'sus4';
	if (rest.startsWith('a')) return 'aug';
	if (rest.startsWith('x')) return 'dim7';
	if (rest.startsWith('h')) return 'm7b5';
	if (rest.startsWith('o')) return seventh ? 'm7b5' : 'dim';
	if (rest.startsWith('d')) return '7';
	if (!seventh) return minor ? 'm' : '';
	if (minor) return 'm7';
	return numeral === 'V' ? '7' : 'maj7';
}

/** @param {string} note e.g. "Eb", "C#" */
function pitchOf(note) {
	const sign = note[1] === '#' ? 1 : note[1] === 'b' ? -1 : 0;
	return (PITCH[/** @type {keyof PITCH} */ (note[0])] + sign + 12) % 12;
}
