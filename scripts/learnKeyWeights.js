/**
 * Learns how much each description of a chord in a key counts
 * (understanding/keyCentres.js) from the experts' key centres in the
 * Chord Jazzification set and the Rock Corpus, and writes them to
 * src/lib/arranger/theory/understanding/keyWeights.js.
 *
 *   node scripts/learnKeyWeights.js
 *
 * First it learns from the odd tunes and scores the even ones, and the other
 * way round, so the score is for tunes it hasn't seen; then it learns from
 * all of them for the weights it writes. An averaged perceptron (Collins
 * 2002): read a tune with the current weights, and wherever its keys differ
 * from the experts', move the weights toward the experts' reading. The rock
 * corpus names only the tonic, so its major or minor is whichever reads
 * best with that tonic.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import {
	changeFeatures,
	chordFeatures,
	keyCentres
} from '../src/lib/arranger/theory/understanding/keyCentres.js';
import { plainChord } from '../src/lib/arranger/theory/understanding/moves.js';
import { popJazzKeys, rockKeys } from './answerKeySources.js';

const OUT = 'src/lib/arranger/theory/understanding/keyWeights.js';
const ROUNDS = 6;

/**
 * @typedef {import('../src/lib/arranger/theory/understanding/keyCentres.js').KeyCentre} KeyCentre
 * @typedef {{ names: string[], experts: { tonic: number, minor: boolean | null }[] }} Tune
 */

/** @param {Tune} tune */
const homeOf = (tune) => ({ tonic: tune.experts[0].tonic, minor: Boolean(tune.experts[0].minor) });

/**
 * Everything that describes a reading of the whole tune.
 * @param {Tune} tune
 * @param {KeyCentre[]} path
 */
function features(tune, path) {
	const chords = tune.names.map(plainChord);
	const home = homeOf(tune);
	return path.flatMap((key, i) => {
		const before = i === 0 ? home : path[i - 1];
		const moved =
			key.tonic === before.tonic && key.minor === before.minor ? [] : changeFeatures(before, key);
		return [...moved, ...chordFeatures(chords[i - 1] ?? null, chords[i], key, home)];
	});
}

/** @param {Tune[]} tunes */
function learn(tunes) {
	/** @type {Record<string, number>} */
	const weights = {};
	/** @type {Record<string, number>} */
	const summed = {};
	let step = 1;
	const nudge = (/** @type {string[]} */ list, /** @type {number} */ by) => {
		for (const feature of list) {
			weights[feature] = (weights[feature] ?? 0) + by;
			summed[feature] = (summed[feature] ?? 0) + by * step;
		}
	};
	for (let round = 0; round < ROUNDS; round++) {
		for (const tune of tunes) {
			const said = keyCentres(tune.names, homeOf(tune), weights);
			const experts = keyCentres(tune.names, homeOf(tune), weights, (key, i) =>
				matches(key, tune.experts[i])
			);
			if (said.every((key, i) => key === experts[i])) {
				step += 1;
				continue;
			}
			nudge(features(tune, experts), 1);
			nudge(features(tune, said), -1);
			step += 1;
		}
	}
	return Object.fromEntries(
		Object.keys(weights)
			.sort()
			.map((feature) => [
				feature,
				Math.round((weights[feature] - summed[feature] / step) * 100) / 100
			])
			.filter(([, weight]) => weight !== 0)
	);
}

/**
 * @param {KeyCentre} key
 * @param {{ tonic: number, minor: boolean | null }} expert
 */
function matches(key, expert) {
	return key.tonic === expert.tonic && (expert.minor === null || key.minor === expert.minor);
}

/**
 * @param {Tune[]} tunes
 * @param {Record<string, number>} weights
 */
function score(tunes, weights) {
	let right = 0;
	let total = 0;
	let away = 0;
	let awayRight = 0;
	for (const tune of tunes) {
		const said = keyCentres(tune.names, homeOf(tune), weights);
		tune.experts.forEach((expert, i) => {
			total += 1;
			const ok = matches(said[i], expert);
			if (ok) right += 1;
			if (!matches(homeOf(tune), expert)) {
				away += 1;
				if (ok) awayRight += 1;
			}
		});
	}
	return `${Math.round((100 * right) / total)}% of chords (away from home: ${Math.round((100 * awayRight) / away)}%)`;
}

/** @param {import('../src/lib/arranger/theory/answerKeys/scoreReadings.js').AnswerKey} answerKey */
const asTune = (answerKey) => ({
	names: answerKey.chords.map((keyed) => keyed.chord),
	experts: answerKey.chords.map(
		(keyed) => /** @type {{ tonic: number, minor: boolean | null }} */ (keyed.key)
	)
});
const sources = { 'pop-jazz': popJazzKeys().map(asTune), rock: rockKeys().map(asTune) };
const everyTune = Object.values(sources).flat();

for (const half of [0, 1]) {
	const weights = learn(everyTune.filter((_, i) => i % 2 === half));
	for (const [name, tunes] of Object.entries(sources)) {
		const unseen = tunes.filter((_, i) => i % 2 !== half);
		console.log(
			`Learned from ${half ? 'even' : 'odd'} tunes; unseen ${name}: ${score(unseen, weights)}`
		);
	}
}

const weights = learn(everyTune);
writeFileSync(
	OUT,
	`/**
 * How much each description of a chord in a key counts when reading key
 * centres (keyCentres.js). Learned from the Chord Jazzification set
 * (Chen et al., ISMIR 2020) and the Rock Corpus (de Clercq & Temperley,
 * CC BY 4.0) by scripts/learnKeyWeights.js: don't edit by hand, run it
 * again. The numbers only mean something against each other.
 */
export const KEY_WEIGHTS = ${JSON.stringify(weights, null, '\t')};
`
);
execFileSync('npx', ['prettier', '--write', OUT]);
console.log(`Wrote ${OUT} (${Object.keys(weights).length} weights)`);
