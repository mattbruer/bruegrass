/**
 * Which key each chord of a tune is in, read the whole tune at once. Every
 * chord could be in any of the 24 keys. Each chord, read in a key, is
 * described the way a musician would describe it there (its numeral, "bVII
 * in major"; the move from the chord before, "V7 → I"), and moving to
 * another key is described too ("up 2"). How much each description counts
 * is learned from analysed songs (keyWeights.js, written by
 * scripts/learnKeyWeights.js). The best-scoring path through the tune wins
 * (the Viterbi algorithm). The song's written key is where it starts.
 */
import { plainChord } from './moves.js';
import { KEY_WEIGHTS } from './keyWeights.js';

/**
 * @typedef {import('./moves.js').PlainChord} PlainChord
 * @typedef {{ tonic: number, minor: boolean }} KeyCentre tonic: pitch class
 * @typedef {Record<string, number>} Weights
 */

const NUMERALS = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII'];
const QUALITY_MARKS = {
	major: '',
	minor: 'm',
	dominant: '7',
	halfDiminished: 'm7b5',
	diminished: 'dim',
	other: '?'
};

export const ALL_KEYS = /** @type {KeyCentre[]} */ (
	[false, true].flatMap((minor) => Array.from({ length: 12 }, (_, tonic) => ({ tonic, minor })))
);

/**
 * @param {string[]} names the chords in play order
 * @param {KeyCentre} home the song's written key, where it starts
 * @param {Weights} [weights]
 * @param {(key: KeyCentre, i: number) => boolean} [allowed] limits the keys a chord may be in (for learning)
 * @returns {KeyCentre[]} one per chord
 */
export function keyCentres(names, home, weights = KEY_WEIGHTS, allowed = () => true) {
	const chords = names.map(plainChord);
	const weigh = (/** @type {string[]} */ features) =>
		features.reduce((total, feature) => total + (weights[feature] ?? 0), 0);
	let best = ALL_KEYS.map((key) => (sameKey(key, home) ? 0 : weigh(changeFeatures(home, key))));
	/** @type {number[][]} */
	const cameFrom = [];
	chords.forEach((chord, i) => {
		const step = ALL_KEYS.map((key) => {
			if (!allowed(key, i)) return { score: -Infinity, from: 0 };
			let top = -Infinity;
			let from = 0;
			best.forEach((score, k) => {
				const moved = ALL_KEYS[k] === key ? 0 : weigh(changeFeatures(ALL_KEYS[k], key));
				if (score + moved > top) [top, from] = [score + moved, k];
			});
			return { score: top + weigh(chordFeatures(chords[i - 1] ?? null, chord, key, home)), from };
		});
		best = step.map((each) => each.score);
		cameFrom.push(step.map((each) => each.from));
	});
	let k = best.indexOf(Math.max(...best));
	/** @type {KeyCentre[]} */
	const path = [];
	for (let i = chords.length - 1; i >= 0; i--) {
		path[i] = ALL_KEYS[k];
		k = cameFrom[i][k];
	}
	return path;
}

/**
 * What describes a chord read in a key: its numeral there, the move into it
 * from the chord before (V7 → I, IIm → V7), and whether the key is the song's own.
 * @param {PlainChord | null} before
 * @param {PlainChord | null} chord
 * @param {KeyCentre} key
 * @param {KeyCentre} home
 * @returns {string[]}
 */
export function chordFeatures(before, chord, key, home) {
	if (!chord) return [];
	const mode = key.minor ? 'in minor' : 'in major';
	const here = numeral(chord, key);
	const features = [`${mode}: ${here}`];
	if (before && before.name !== chord.name)
		features.push(`${mode}: ${numeral(before, key)} → ${here}`);
	if (!sameKey(key, home)) features.push('away from home');
	return features;
}

/**
 * What describes moving from one key to another: how far, and to which mode.
 * @param {KeyCentre} from
 * @param {KeyCentre} to
 * @returns {string[]}
 */
export function changeFeatures(from, to) {
	const up = (to.tonic - from.tonic + 12) % 12;
	const modes = `${from.minor ? 'minor' : 'major'} to ${to.minor ? 'minor' : 'major'}`;
	return ['change key', `change key up ${up}, ${modes}`];
}

/**
 * @param {PlainChord} chord
 * @param {KeyCentre} key
 */
function numeral(chord, key) {
	return NUMERALS[(chord.root - key.tonic + 12) % 12] + QUALITY_MARKS[chord.quality];
}

/**
 * @param {KeyCentre} a
 * @param {KeyCentre} b
 */
function sameKey(a, b) {
	return a.tonic === b.tonic && a.minor === b.minor;
}
