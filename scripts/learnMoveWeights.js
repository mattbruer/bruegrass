/**
 * Learns how much each kind of move counts (understanding/moves.js) from
 * the Jazz Harmony Treebank's analysed lead sheets, and writes them to
 * src/lib/arranger/theory/understanding/moveWeights.js.
 *
 *   node scripts/learnMoveWeights.js
 *
 * It first learns from half the tunes and scores the other half, both ways
 * round, so the score is for tunes it hasn't seen; then it learns from all
 * of them for the weights it writes. The learning is an averaged perceptron
 * (Collins 2002): read a tune with the current weights, and wherever the
 * reading differs from the experts', move the weights toward theirs.
 *
 * Needs reference/jazz-harmony-treebank/treebank.json (not in git).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { treebankAnswerKey } from '../src/lib/arranger/theory/answerKeys/treebankAnswerKey.js';
import { scoreHeadings, totalScore } from '../src/lib/arranger/theory/answerKeys/scoreReadings.js';
import { moveFeatures, plainChord } from '../src/lib/arranger/theory/understanding/moves.js';
import { dependencies } from '../src/lib/arranger/theory/understanding/whereChordsLead.js';

const TREEBANK = 'reference/jazz-harmony-treebank/treebank.json';
const OUT = 'src/lib/arranger/theory/understanding/moveWeights.js';
const ROUNDS = 10;

/**
 * @typedef {import('../src/lib/arranger/theory/answerKeys/scoreReadings.js').AnswerKey} AnswerKey
 * @typedef {{ answerKey: AnswerKey, names: string[], chords: ReturnType<typeof plainChord>[], experts: (number | null)[] }} Tune
 */

/** @param {Tune[]} tunes */
function learn(tunes) {
	/** @type {Record<string, number>} */
	const weights = {};
	/** @type {Record<string, number>} */
	const summed = {}; // for the average over every step, which is steadier than the last weights
	let step = 1;
	const nudge = (/** @type {string[]} */ features, /** @type {number} */ by) => {
		for (const feature of features) {
			weights[feature] = (weights[feature] ?? 0) + by;
			summed[feature] = (summed[feature] ?? 0) + by * step;
		}
	};
	for (let round = 0; round < ROUNDS; round++) {
		for (const tune of tunes) {
			dependencies(tune.names, weights).forEach((said, i) => {
				const expert = tune.experts[i];
				if (said === expert) return;
				if (expert !== null) nudge(moveFeatures(tune.chords, expert, i), 1);
				if (said !== null) nudge(moveFeatures(tune.chords, said, i), -1);
			});
			step += 1;
		}
	}
	return Object.fromEntries(
		Object.keys(weights)
			.sort()
			.map((feature) => [
				feature,
				Math.round((weights[feature] - summed[feature] / step) * 10) / 10
			])
	);
}

/**
 * @param {Tune[]} tunes
 * @param {Record<string, number>} weights
 */
function score(tunes, weights) {
	return totalScore(
		tunes.map((tune) => {
			const heads = dependencies(tune.names, weights);
			return scoreHeadings(
				tune.answerKey,
				heads.map((head, i) => ({
					heading: head !== null && head > i && tune.names[head] !== tune.names[i] ? head : null
				}))
			);
		})
	);
}

const tunes = JSON.parse(readFileSync(TREEBANK, 'utf8'))
	.filter((/** @type {{ trees?: unknown[] }} */ tune) => tune.trees)
	.map((/** @type {any} */ treebankTune) => {
		const answerKey = treebankAnswerKey(treebankTune);
		const names = answerKey.chords.map((keyed) => keyed.chord);
		return {
			answerKey,
			names,
			chords: names.map(plainChord),
			experts: answerKey.chords.map((keyed) => keyed.heading?.target ?? null)
		};
	});

const percent = (/** @type {number} */ part, /** @type {number} */ whole) =>
	`${Math.round((100 * part) / whole)}%`;
for (const half of [0, 1]) {
	const weights = learn(tunes.filter((_, i) => i % 2 === half));
	const unseen = score(
		tunes.filter((_, i) => i % 2 !== half),
		weights
	);
	console.log(
		`Learned from the ${half ? 'even' : 'odd'} tunes, on the ${half ? 'odd' : 'even'} ones: finds ${percent(unseen.found, unseen.expected)}, right when it speaks ${percent(unseen.saidRight, unseen.said)}`
	);
}

const weights = learn(tunes);
writeFileSync(
	OUT,
	`/**
 * How much each kind of move counts when reading where chords lead
 * (moves.js, whereChordsLead.js). Learned from the Jazz Harmony Treebank
 * (Harasim et al., ISMIR 2020; CC BY-NC-SA 4.0) by scripts/learnMoveWeights.js:
 * don't edit by hand, run it again. The numbers only mean something against
 * each other: higher is likelier.
 */
export const MOVE_WEIGHTS = ${JSON.stringify(weights, null, '\t')};
`
);
execFileSync('npx', ['prettier', '--write', OUT]);
console.log(`Wrote ${OUT}`);
