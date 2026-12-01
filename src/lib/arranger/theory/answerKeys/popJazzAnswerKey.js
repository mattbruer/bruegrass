/**
 * An answer key from one piece of the Chord Jazzification set (Chen,
 * Fukayama, Goto, Su, ISMIR 2020; reference/chord-jazzification): 50 pop-jazz
 * piano solos, each chord with the key it's in and its Roman numeral.
 * No licence is stated, so it's for checking on this computer only.
 */

import { readNumeral } from './readNumeral.js';
import { readChordName } from '../chordTypes.js';

/**
 * @typedef {import('./scoreReadings.js').AnswerKey} AnswerKey
 * @typedef {{ chord: string, tonality: string, numeral: string }} PopJazzRow
 *   chord: "Db:M7", "Eb:7(-9)"; tonality: "F:m", "Bb:M"; numeral: "VI^7", "V7/III"
 */

/** The set's chord qualities as the app writes them, where they differ */
const QUALITIES = {
	M: '',
	M7: 'maj7',
	M6: '6',
	mM7: 'mmaj7',
	'm7-5': 'm7b5',
	Madd2: 'add9',
	madd2: 'm(add9)',
	'M(2)': 'add9',
	'M6(2)': '69'
};
const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/**
 * @param {string} title
 * @param {PopJazzRow[]} rows the piece's chords in order (a row with no chord is skipped)
 * @returns {AnswerKey}
 */
export function popJazzAnswerKey(title, rows) {
	const chords = rows
		.filter((row) => row.chord.includes(':'))
		.map((row) => {
			const chord = appChordName(row.chord);
			const key = keyCentre(row.tonality);
			const root = readChordName(chord.split('/')[0])?.root;
			const numeral = root === undefined ? null : readNumeral(row.numeral, root, key.tonic);
			return { chord, key, numeral: numeral ?? undefined };
		});
	const first = chords[0]?.key ?? { tonic: 0, minor: false };
	return {
		title,
		source: 'Chord Jazzification set (ISMIR 2020)',
		key: { tonic: { letter: 0, accidental: 0 }, minor: Boolean(first.minor) },
		chords
	};
}

/** @param {string} symbol e.g. "Db:M7", "Eb:7(-9)", "G:m7-5", "Db:aug/B" */
function appChordName(symbol) {
	const [root, rest] = symbol.split(':');
	const [quality, bass] = rest.split('/');
	const written =
		QUALITIES[/** @type {keyof QUALITIES} */ (quality)] ??
		quality
			.replace(/^M7/, 'maj7')
			.replace(/^M6/, '6')
			.replace(/^mM7/, 'mmaj7')
			.replace('m7-5', 'm7b5');
	return root + written.replaceAll('+', '#').replaceAll('-', 'b') + (bass ? `/${bass}` : '');
}

/** @param {string} tonality e.g. "F:m", "Bb:M" */
function keyCentre(tonality) {
	const [note, mode] = tonality.split(':');
	const sign = note[1] === '#' ? 1 : note[1] === 'b' ? -1 : 0;
	return {
		tonic: (PITCH[/** @type {keyof PITCH} */ (note[0])] + sign + 12) % 12,
		minor: mode === 'm'
	};
}
