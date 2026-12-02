/**
 * One chord's Roman numeral, read in the chords around it: certain, or the
 * candidates when the chords don't settle it. Unlike romanNumerals.js (a
 * whole tune in one pass), this looks as far as it needs: a chord's
 * meaning can hang on a chain of chords, not only its neighbours.
 *
 * The chain it looks for is a run of chords each falling a fifth:
 *   - extended dominants: B7 E7 A7 D7 G (each is the V7 of the next);
 *   - extended ii–Vs: Am7 D7 Gm7 C7 F (each ii–V aims at the next chord);
 *   - a chain of minors: Em7 Am7 Dm7 G7 C (iii vi ii V I).
 * The run ends at its goal: the first chord that isn't a dominant or a minor.
 */
import { plainChord } from './moves.js';
import { inKey, numeral } from './romanNumerals.js';
import { ALL_KEYS } from './keyCentres.js';

/**
 * @typedef {import('./moves.js').PlainChord} PlainChord
 * @typedef {import('./keyCentres.js').KeyCentre} KeyCentre
 * @typedef {{ label: string, key: string | null, why: string, strength: number }} Reading
 * @typedef {{ certain: boolean, best: Reading | null, readings: Reading[], run: string | null }} NumeralReading
 *   key: only when the key wasn't given; run: the chain the chord is in, as a sentence
 */

const CONFIRMED = 3; // the chords around it say so
const LIKELY = 2; // the usual reading, the chords after don't confirm it
const STRAINED = 1; // possible, but something else explains the chord better
const A_FIFTH = 7;
const A_HALF_STEP = 1;
const MOST_KEYS_SHOWN = 3;
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];
const PITCH_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/**
 * @param {string[]} names the chords in play order
 * @param {number} index the chord to read
 * @param {KeyCentre | null} key the key, or null to try the likely ones
 * @returns {NumeralReading}
 */
export function readRomanNumeral(names, index, key) {
	const chords = names.map(plainChord);
	if (!chords[index]) return { certain: false, best: null, readings: [], run: null };
	const run = fifthRun(chords, index);
	const keys = key ? [key] : likelyKeys(chords);
	const readings = keys
		.flatMap((each) =>
			readingsInKey(chords, index, run, each).map((reading) => ({
				...reading,
				key: key ? null : keyLabel(each)
			}))
		)
		.sort((a, b) => b.strength - a.strength);
	const strong = readings.filter((reading) => reading.strength >= LIKELY);
	return {
		certain: readings[0]?.strength === CONFIRMED && strong.length === 1,
		best: readings[0] ?? null,
		readings,
		run: describeRun(chords, run)
	};
}

/**
 * The run of chords around index that each fall a fifth to the next.
 * @param {(PlainChord | null)[]} chords
 * @param {number} index
 * @returns {{ start: number, end: number }}
 */
function fifthRun(chords, index) {
	const falls = (/** @type {number} */ i) => {
		const [from, to] = [chords[i], chords[i + 1]];
		return Boolean(from && to) && (from.root - to.root + 12) % 12 === A_FIFTH;
	};
	let start = index;
	while (start > 0 && falls(start - 1)) start--;
	let end = index;
	while (end < chords.length - 1 && falls(end)) end++;
	return { start, end };
}

/**
 * Where the run ends up: the last chord if it's a goal, else the chord after it.
 * @param {(PlainChord | null)[]} chords
 * @param {{ start: number, end: number }} run
 */
function goalOf(chords, run) {
	const last = chords[run.end];
	return last && !prepares(last) ? run.end : run.end + 1;
}

/** Dominants and minor chords aim at the chord a fifth below */
function prepares(/** @type {PlainChord} */ chord) {
	return chord.quality !== 'major' && chord.quality !== 'other' && chord.quality !== 'diminished';
}

/**
 * @param {(PlainChord | null)[]} chords
 * @param {{ start: number, end: number }} run
 * @returns {string | null} null when the chord is on its own
 */
function describeRun(chords, run) {
	const inRun = chords.slice(run.start, run.end + 1);
	if (inRun.length < 2) return null;
	const all = (/** @type {string[]} */ ...qualities) =>
		inRun.slice(0, -1).every((chord) => chord && qualities.includes(chord.quality));
	const names = inRun.map((chord) => chord?.name).join(' ');
	if (all('dominant') && inRun.length > 2)
		return `extended dominants: ${names}, each a fifth below the last`;
	if (all('minor', 'halfDiminished', 'dominant') && inRun.some((c) => c?.quality === 'dominant'))
		return `chain of ii–Vs: ${names}`;
	if (all('minor', 'halfDiminished')) return `chain of minor chords falling fifths: ${names}`;
	return `chords falling fifths: ${names}`;
}

/**
 * Every way the chord reads in one key.
 * @param {(PlainChord | null)[]} chords
 * @param {number} index
 * @param {{ start: number, end: number }} run
 * @param {KeyCentre} key
 * @returns {Reading[]}
 */
function readingsInKey(chords, index, run, key) {
	const chord = /** @type {PlainChord} */ (chords[index]);
	const next = chords[index + 1] ?? null;
	const fromKey = (chord.root - key.tonic + 12) % 12;
	const diatonic = inKey(chord, key);
	/** @type {Reading[]} */
	const found = [];
	const add = (
		/** @type {string} */ label,
		/** @type {string} */ why,
		/** @type {number} */ strength
	) => {
		const same = found.find((reading) => reading.label === label);
		if (same && strength >= same.strength) Object.assign(same, { why, strength });
		else if (!same) found.push({ label, key: null, why, strength });
	};

	const plain = numeral(chord, 0, fromKey).label;
	const goalAt = goalOf(chords, run);
	const isLast = index === run.end;
	const leads = next && (chord.root - next.root + 12) % 12;
	const toGoal = index < goalAt;

	if (diatonic) add(plain, 'a chord of the key', CONFIRMED);
	else add(plain, 'not a chord of the key, named from the key', STRAINED);

	if (chord.quality === 'dominant' || (chord.quality === 'major' && !diatonic)) {
		if (leads === A_FIFTH && fromKey !== A_FIFTH) {
			const target = (/** @type {number} */ at) => (chords[at]?.root ?? 0) - key.tonic;
			const aims = (target(index + 1) + 12) % 12;
			const chain = next?.quality === 'dominant';
			if (!chain && !inScale(aims, key)) return found;
			const label = chain ? numeral(chord, 0, fromKey).label : numeral(chord, aims, A_FIFTH).label;
			add(
				label,
				chain
					? `V7 of ${next?.name}, the next dominant in the chain (extended dominant)`
					: `falls a fifth to ${next?.name}: its V7`,
				aims === 0 ? STRAINED : CONFIRMED
			);
		} else if (
			leads === A_HALF_STEP &&
			(chord.quality === 'dominant' || (chord.quality === 'major' && !diatonic))
		) {
			const aims = ((next?.root ?? 0) - key.tonic + 12) % 12;
			add(
				numeral({ ...chord, quality: 'dominant' }, aims, A_HALF_STEP).label,
				`falls a half step to ${next?.name}: its tritone sub`,
				CONFIRMED
			);
		} else if (!next && !diatonic) {
			const subVAims = (fromKey + 12 - A_HALF_STEP) % 12;
			if (inScale(subVAims, key))
				add(
					numeral({ ...chord, quality: 'dominant' }, subVAims, A_HALF_STEP).label,
					'a tritone sub of the chord a half step below, if that follows (a major chord may be written without its 7th)',
					LIKELY
				);
			const vAims = (fromKey + 12 - A_FIFTH) % 12;
			if (chord.quality === 'dominant' && inScale(vAims, key))
				add(
					numeral(chord, vAims, A_FIFTH).label,
					'a dominant that isn’t in the key is usually the V7 of the chord a fifth below, though nothing after it says so',
					LIKELY
				);
			if (found.length > 1) found[0].strength = LIKELY;
		}
	}

	if ((chord.quality === 'minor' || chord.quality === 'halfDiminished') && toGoal) {
		const nextRoot = next ? (next.root - key.tonic + 12) % 12 : null;
		const falls = next && leads === A_FIFTH;
		if (falls && next?.quality === 'dominant') {
			const beyond = chords[index + 2];
			const aims = beyond ? (beyond.root - key.tonic + 12) % 12 : (nextRoot ?? 0);
			const resolved = beyond && (next.root - beyond.root + 12) % 12 === A_FIFTH;
			add(
				resolved ? numeral(chord, aims, 2).label : plain,
				resolved
					? `the ii of ${next.name}, which is the V7 of ${beyond?.name}`
					: `the ii of ${next.name}`,
				resolved && aims !== 0 ? CONFIRMED : diatonic ? CONFIRMED : LIKELY
			);
		} else if (falls && prepares(next)) {
			add(
				plain,
				`falls a fifth to ${next?.name}, the ii–V chain carries on`,
				diatonic ? CONFIRMED : LIKELY
			);
		}
	}
	if (isLast && run.end > run.start)
		found.forEach((reading) => (reading.why += ' — the end of the chain'));
	return found;
}

/**
 * The keys that hold the most of the chords (or the chord's neighbours), most first.
 * @param {(PlainChord | null)[]} chords
 */
function likelyKeys(chords) {
	const present = /** @type {PlainChord[]} */ (chords.filter(Boolean));
	const fit = (/** @type {KeyCentre} */ key) => present.filter((chord) => inKey(chord, key)).length;
	const best = Math.max(...ALL_KEYS.map(fit));
	return ALL_KEYS.filter((key) => fit(key) === best).slice(0, MOST_KEYS_SHOWN);
}

/** @param {KeyCentre} key */
function keyLabel(key) {
	return PITCH_NAMES[key.tonic] + (key.minor ? 'm' : '');
}

/**
 * Only the key's own degrees take an applied dominant: a V7 in front of a
 * borrowed chord (V7/bVII) isn't a thing.
 * @param {number} semitones above the tonic
 * @param {KeyCentre} key
 */
function inScale(semitones, key) {
	return (key.minor ? MINOR_SCALE : MAJOR_SCALE).includes(semitones);
}
