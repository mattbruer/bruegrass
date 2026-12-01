/**
 * Reads the answer-key sources kept in reference/ (not in git) and turns
 * each into answer keys (src/lib/arranger/theory/answerKeys/). Used by
 * scoreAnalysis.js and learnMoveWeights.js.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { treebankAnswerKey } from '../src/lib/arranger/theory/answerKeys/treebankAnswerKey.js';
import { popJazzAnswerKey } from '../src/lib/arranger/theory/answerKeys/popJazzAnswerKey.js';
import { rockCorpusAnswerKey } from '../src/lib/arranger/theory/answerKeys/rockCorpusAnswerKey.js';

const TREEBANK = 'reference/jazz-harmony-treebank/treebank.json';
const POP_JAZZ = 'reference/chord-jazzification';
const ROCK = 'reference/rock-corpus/rs200_harmony';

/** The Jazz Harmony Treebank's 150 analysed standards */
export function treebankKeys() {
	if (!existsSync(TREEBANK)) return [];
	return JSON.parse(readFileSync(TREEBANK, 'utf8'))
		.filter((/** @type {{ trees?: unknown[] }} */ tune) => tune.trees)
		.map((/** @type {any} */ tune) => treebankAnswerKey(tune));
}

/** The Chord Jazzification set's 50 pieces */
export function popJazzKeys() {
	if (!existsSync(POP_JAZZ)) return [];
	return readdirSync(POP_JAZZ)
		.filter((file) => file.endsWith('.xlsx'))
		.sort((a, b) => parseInt(a) - parseInt(b))
		.map((file) => {
			const rows = spreadsheetRows(`${POP_JAZZ}/${file}`).slice(1);
			return popJazzAnswerKey(
				`pop-jazz ${parseInt(file)}`,
				rows.map((row) => ({ chord: row.C ?? '', tonality: row.F ?? '', numeral: row.G ?? '' }))
			);
		});
}

/**
 * The Rock Corpus's songs, one answer key per analyst.
 * @param {'dt' | 'tdc' | 'both'} [who]
 */
export function rockKeys(who = 'both') {
	if (!existsSync(ROCK)) return [];
	return readdirSync(ROCK)
		.filter((file) => file.endsWith('.har') && (who === 'both' || file.endsWith(`_${who}.har`)))
		.sort()
		.map((file) =>
			rockCorpusAnswerKey(file.replace('.har', ''), readFileSync(`${ROCK}/${file}`, 'utf8'))
		);
}

/**
 * A spreadsheet's first sheet as rows of cells by column letter, read with
 * the system's unzip (an .xlsx is a zip of XML files).
 * @param {string} file
 * @returns {Record<string, string>[]}
 */
function spreadsheetRows(file) {
	const unzip = (/** @type {string} */ part) =>
		execFileSync('unzip', ['-p', file, part], { encoding: 'utf8', maxBuffer: 50e6 });
	const strings = [...unzip('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((si) =>
		[...si[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join('')
	);
	return [...unzip('xl/worksheets/sheet1.xml').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(
		(row) => {
			/** @type {Record<string, string>} */
			const cells = {};
			for (const cell of row[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
				const value = cell[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
				if (value === undefined) continue;
				cells[cell[1]] = (cell[2].includes('t="s"') ? strings[Number(value)] : value).trim();
			}
			return cells;
		}
	);
}
