/**
 * Scores the app's chord analysis against expert answer keys, one layer at
 * a time (docs/theory/chord-analysis.md, section 7):
 * - where each chord leads: the Jazz Harmony Treebank (150 standards)
 * - the key centre of each chord: the Chord Jazzification set (50 pop-jazz
 *   pieces) and the Rock Corpus (200 songs, two analysts each)
 *
 *   node scripts/scoreAnalysis.js             every layer's score
 *   node scripts/scoreAnalysis.js "pop-jazz 3" one tune chord by chord (any part of a title)
 *   node scripts/scoreAnalysis.js --old       the leads layer for the old chord-by-chord analysis
 *
 * Scores are also given for the odd and even tunes apart: anything tuned
 * while looking at the odd ones must hold up on the even ones.
 *
 * Needs the sources in reference/ (not in git; see answerKeySources.js).
 */
import {
	scoreHeadings,
	scoreKeys,
	scoreNumerals,
	totalScore
} from '../src/lib/arranger/theory/answerKeys/scoreReadings.js';
import { romanNumerals } from '../src/lib/arranger/theory/understanding/romanNumerals.js';
import { analyzeProgression } from '../src/lib/arranger/theory/analyzeProgression.js';
import { whereChordsLead } from '../src/lib/arranger/theory/understanding/whereChordsLead.js';
import { keyCentres } from '../src/lib/arranger/theory/understanding/keyCentres.js';
import { plainChord, preparingMove } from '../src/lib/arranger/theory/understanding/moves.js';
import { popJazzKeys, rockKeys, treebankKeys } from './answerKeySources.js';

/**
 * @typedef {import('../src/lib/arranger/theory/answerKeys/scoreReadings.js').AnswerKey} AnswerKey
 * @typedef {import('../src/lib/arranger/theory/answerKeys/scoreReadings.js').KeyCentre} KeyCentre
 */

const LEADS_SOMEWHERE = ['dominant', 'sub', 'relatedTwo'];
const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const percent = (/** @type {number} */ part, /** @type {number} */ whole) =>
	whole ? `${Math.round((100 * part) / whole)}%` : '—';

/**
 * Today's analysis (analyzeProgression.js): a dominant, a tritone sub or a
 * related II leads into the next chord; any other reading leads nowhere.
 * @param {AnswerKey} answerKey
 */
function oldLeads(answerKey) {
	const names = answerKey.chords.map((keyed) => keyed.chord);
	return analyzeProgression(names, answerKey.key).map((reading, i) => {
		const next = names.findIndex((name, j) => j > i && name !== names[i]);
		return {
			heading: reading && LEADS_SOMEWHERE.includes(reading.kind) && next !== -1 ? next : null
		};
	});
}

/**
 * The whole-tune reading: a chord leads into the one it prepares; repeating
 * a chord, or carrying one on, isn't leading.
 * @param {AnswerKey} answerKey
 */
function leads(answerKey) {
	const names = answerKey.chords.map((keyed) => keyed.chord);
	return whereChordsLead(names).map((lead, i) => ({
		heading: lead?.relation === 'prepares' && names[lead.target] !== names[i] ? lead.target : null
	}));
}

/**
 * Key centres, starting from the key the experts give the first chord (what
 * a chart's [K:] would say). A source that names only the tonic starts in major.
 * @param {AnswerKey} answerKey
 */
function keys(answerKey) {
	const names = answerKey.chords.map((keyed) => keyed.chord);
	const first = answerKey.chords[0]?.key ?? { tonic: 0, minor: false };
	return keyCentres(names, { tonic: first.tonic, minor: Boolean(first.minor) }).map((key) => ({
		key
	}));
}

/** @param {KeyCentre | undefined} key */
const keyLabel = (key) =>
	key ? `${NOTE_NAMES[key.tonic]}${key.minor === null ? '' : key.minor ? 'm' : ''}` : '—';

/**
 * @param {string} title
 * @param {AnswerKey[]} answerKeys
 */
function reportKeys(title, answerKeys) {
	const scores = answerKeys.map((answerKey) => scoreKeys(answerKey, keys(answerKey)));
	const sum = (/** @type {typeof scores} */ list) =>
		list.reduce(
			(total, score) => ({
				expected: total.expected + score.expected,
				right: total.right + score.right,
				tonicRight: total.tonicRight + score.tonicRight
			}),
			{ expected: 0, right: 0, tonicRight: 0 }
		);
	const all = sum(scores);
	console.log(
		`${title}: ${answerKeys.length} tunes, ${all.expected} chords. Key right ${percent(all.right, all.expected)} (tonic right ${percent(all.tonicRight, all.expected)}).`
	);
	for (const half of [0, 1]) {
		const part = sum(scores.filter((_, t) => t % 2 === half));
		console.log(
			`  ${half ? 'even' : 'odd'} tunes: key right ${percent(part.right, part.expected)}`
		);
	}
}

/**
 * Roman numerals, read in the experts' own key centres (so a key-centre
 * miss doesn't count against the numerals) and in the app's.
 * @param {string} title
 * @param {AnswerKey[]} answerKeys
 */
function reportNumerals(title, answerKeys) {
	for (const given of ['experts', 'app']) {
		const scores = answerKeys.map((answerKey) => {
			const names = answerKey.chords.map((keyed) => keyed.chord);
			const centres =
				given === 'experts'
					? answerKey.chords.map((keyed) => ({
							tonic: keyed.key?.tonic ?? 0,
							minor: Boolean(keyed.key?.minor)
						}))
					: keys(answerKey).map((reading) => reading.key);
			const numerals = romanNumerals(names, centres);
			return scoreNumerals(
				answerKey,
				numerals.map((numeral) => ({ numeral: numeral ?? undefined }))
			);
		});
		const all = scores.reduce(
			(total, score) => ({
				expected: total.expected + score.expected,
				right: total.right + score.right,
				appliedAgree: total.appliedAgree + score.appliedAgree
			}),
			{ expected: 0, right: 0, appliedAgree: 0 }
		);
		console.log(
			`${title}, in the ${given}' key centres: numeral right ${percent(all.right, all.expected)}; applied or not agrees ${percent(all.appliedAgree, all.expected)} (${all.expected} chords)`
		);
	}
}

function reportLeads() {
	const answerKeys = treebankKeys();
	const old = process.argv.includes('--old');
	const scores = answerKeys.map((answerKey) =>
		scoreHeadings(answerKey, (old ? oldLeads : leads)(answerKey))
	);
	const total = totalScore(scores);
	console.log(
		`Where chords lead (treebank, ${answerKeys.length} tunes, ${old ? 'old' : 'whole-tune'} analysis): finds ${percent(total.found, total.expected)} of the experts' ${total.expected}, right ${percent(total.saidRight, total.said)} of the time it speaks.`
	);
	for (const half of [0, 1]) {
		const part = totalScore(scores.filter((_, t) => t % 2 === half));
		console.log(
			`  ${half ? 'even' : 'odd'} tunes: finds ${percent(part.found, part.expected)}, right ${percent(part.saidRight, part.said)}`
		);
	}
	/** @type {Map<string, { expected: number, found: number }>} */
	const byKind = new Map();
	answerKeys.forEach((answerKey, t) => {
		for (const verdict of scores[t].verdicts) {
			if (verdict.expected === null) continue;
			const [a, b] = [
				plainChord(verdict.chord),
				plainChord(answerKey.chords[verdict.expected].chord)
			];
			const kind = a && b ? preparingMove(a, b) : 'not a chord';
			const counts = byKind.get(kind) ?? { expected: 0, found: 0 };
			counts.expected += 1;
			if (verdict.right) counts.found += 1;
			byKind.set(kind, counts);
		}
	});
	for (const [kind, counts] of [...byKind].sort((a, b) => b[1].expected - a[1].expected)) {
		console.log(
			`    ${kind.padEnd(22)} ${String(counts.expected).padStart(4)}  ${percent(counts.found, counts.expected)}`
		);
	}
}

/** @param {string} filter */
function showTune(filter) {
	const sources = [...treebankKeys(), ...popJazzKeys(), ...rockKeys()];
	for (const answerKey of sources.filter((each) => each.title.includes(filter))) {
		console.log(`\n${answerKey.title} — ${answerKey.source}`);
		const ledTo = leads(answerKey);
		const keyed = keys(answerKey);
		answerKey.chords.forEach((expert, i) => {
			const parts = [`${String(i + 1).padStart(3)} ${expert.chord.padEnd(12)}`];
			if (expert.key) {
				const said = keyed[i].key;
				const right =
					said.tonic === expert.key.tonic &&
					(expert.key.minor === null || expert.key.minor === said.minor);
				parts.push(
					`${right ? '✓' : '✗'} key: experts ${keyLabel(expert.key).padEnd(4)} app ${keyLabel(said)}`
				);
			}
			if (expert.heading !== undefined) {
				const target =
					expert.heading?.relation === 'prepares'
						? answerKey.chords[expert.heading.target].chord
						: '—';
				const said = ledTo[i].heading;
				parts.push(
					`leads to: experts ${target.padEnd(8)} app ${said === null ? '—' : answerKey.chords[said].chord}`
				);
			}
			console.log(parts.join('   '));
		});
	}
}

const filter = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
if (filter) {
	showTune(filter);
} else {
	reportLeads();
	console.log('');
	reportKeys('Key centres, pop-jazz set', popJazzKeys());
	reportKeys('Key centres, rock corpus', rockKeys());
	console.log('');
	reportNumerals('Numerals, pop-jazz set', popJazzKeys());
	reportNumerals('Numerals, rock corpus', rockKeys());
}
