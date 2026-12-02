/**
 * Each chord's Roman numeral in its key centre (keyCentres.js), the way a
 * jazz musician writes it: counted from the key, unless the chord is
 * applied to another degree:
 * - a dominant falling a fifth to a chord that isn't the key's I is V7 of
 *   that chord (A7 → Dm in C: V7/II); a major triad off the key does the
 *   same (D → G in C: V/V);
 * - a dominant sliding down a half step to such a chord is its tritone
 *   sub (Eb7 → Dm in C: bII7/II, written subV7/II);
 * - a minor or half-diminished chord a fifth above an applied dominant is
 *   its related II (Em7 A7 → Dm in C: II/II, V7/II).
 * The key's own V7 stays V7 wherever it goes.
 */
import { plainChord } from './moves.js';

/**
 * @typedef {import('./moves.js').PlainChord} PlainChord
 * @typedef {import('./keyCentres.js').KeyCentre} KeyCentre
 * @typedef {{ of: number, root: number, label: string }} Numeral
 *   of: the degree it's counted from (0: the key itself); root: semitones above that
 */

const NUMERALS = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII'];
const QUALITY_MARKS = {
	major: '',
	minor: 'm',
	dominant: '7',
	halfDiminished: 'm7b5',
	diminished: 'dim',
	other: ''
};
/** The chords of a key, by root above the tonic: the qualities each may have */
const KEY_CHORDS = {
	major: {
		0: ['major'],
		2: ['minor'],
		4: ['minor'],
		5: ['major'],
		7: ['dominant', 'major'],
		9: ['minor'],
		11: ['halfDiminished', 'diminished']
	},
	minor: {
		0: ['minor'],
		2: ['halfDiminished', 'diminished'],
		3: ['major'],
		5: ['minor'],
		7: ['dominant', 'major', 'minor'],
		8: ['major'],
		10: ['dominant', 'major'],
		11: ['diminished']
	}
};
const A_FIFTH = 7;
const A_HALF_STEP = 1;
const A_SECOND = 2;

/**
 * @param {string[]} names the chords in play order
 * @param {KeyCentre[]} keys the key each chord is in
 * @returns {(Numeral | null)[]} null where there's no chord
 */
export function romanNumerals(names, keys) {
	const chords = names.map(plainChord);
	const nextOf = (/** @type {number} */ i) =>
		chords.slice(i + 1).find((later) => later && later.name !== chords[i]?.name) ?? null;
	const applied = chords.map((chord, i) =>
		chord ? appliedDominant(chord, nextOf(i), keys[i]) : null
	);
	return chords.map((chord, i) => {
		if (!chord) return null;
		const key = keys[i];
		const dominant = applied[i];
		if (dominant) return numeral(chord, dominant.of, dominant.root);
		const nextAt = chords.findIndex((later, j) => j > i && later && later.name !== chord.name);
		const two = nextAt === -1 ? null : relatedTwo(chord, chords[nextAt], applied[nextAt]);
		if (two) return numeral(chord, two.of, A_SECOND);
		return numeral(chord, 0, (chord.root - key.tonic + 12) % 12);
	});
}

/**
 * The degree a dominant is applied to, or null when it's the key's own.
 * @param {PlainChord} chord
 * @param {PlainChord | null} next
 * @param {KeyCentre} key
 * @returns {{ of: number, root: number } | null}
 */
function appliedDominant(chord, next, key) {
	const fromKey = (chord.root - key.tonic + 12) % 12;
	if (fromKey === A_FIFTH) return null;
	const leads = chord.quality === 'dominant' || (chord.quality === 'major' && !inKey(chord, key));
	if (!leads || !next) return null;
	const target = (next.root - key.tonic + 12) % 12;
	if (target === 0) return null;
	const down = (chord.root - next.root + 12) % 12;
	if (down === A_FIFTH) return { of: target, root: A_FIFTH };
	if (down === A_HALF_STEP && chord.quality === 'dominant')
		return { of: target, root: A_HALF_STEP };
	return null;
}

/**
 * A minor or half-diminished chord a fifth above an applied V is that V's II.
 * @param {PlainChord} chord
 * @param {PlainChord | null} next
 * @param {{ of: number, root: number } | null} nextApplied
 */
function relatedTwo(chord, next, nextApplied) {
	if (!next || !nextApplied || nextApplied.root !== A_FIFTH) return null;
	if (chord.quality !== 'minor' && chord.quality !== 'halfDiminished') return null;
	return (chord.root - next.root + 12) % 12 === A_FIFTH ? nextApplied : null;
}

/**
 * @param {PlainChord} chord
 * @param {KeyCentre} key
 */
export function inKey(chord, key) {
	const qualities = KEY_CHORDS[key.minor ? 'minor' : 'major'];
	return Boolean(
		qualities[/** @type {keyof typeof qualities} */ ((chord.root - key.tonic + 12) % 12)]?.includes(
			chord.quality
		)
	);
}

/**
 * @param {PlainChord} chord
 * @param {number} of
 * @param {number} root
 * @returns {Numeral}
 */
export function numeral(chord, of, root) {
	const name =
		(of === 0 ? '' : root === A_HALF_STEP ? 'sub' : '') +
		(root === A_HALF_STEP && of ? 'V' : NUMERALS[root]);
	const label = `${name}${QUALITY_MARKS[chord.quality]}${of ? `/${NUMERALS[of]}` : ''}`;
	return { of, root, label };
}
