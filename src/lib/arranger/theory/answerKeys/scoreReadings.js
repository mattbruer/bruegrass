/**
 * How an analysis compares with an answer key (docs/theory/chord-analysis.md,
 * section 7). An answer key is a tune's chords with what experts say about
 * each one; an analysis gives its own reading of each chord; this counts
 * where they agree.
 *
 * Only what the key says is scored, a layer at a time: the treebank says
 * where each chord is heading, the pop-jazz set and the rock corpus the key
 * centre each chord is in (more layers get their field as their source is added).
 *
 * @typedef {import('../../chart/key.js').Key} Key
 * @typedef {'prepares' | 'extends' | 'repeats'} Relation
 *   prepares: leads into the target (Dm7 → G7, G7 → C); extends: carries the
 *   target on (C^7 Am7); repeats: the same chord again
 * @typedef {{ relation: Relation, target: number, span: [number, number] }} Heading
 *   target: the chord it depends on, as an index in the tune; span: the
 *   stretch of chords that target heads (a II–V–I, a repeated chord)
 * @typedef {{ tonic: number, minor: boolean | null }} KeyCentre tonic: pitch class;
 *   minor null: the source doesn't say (the rock corpus names only the tonic)
 * @typedef {import('./readNumeral.js').Numeral} Numeral
 * @typedef {{ chord: string, heading?: Heading | null, key?: KeyCentre, numeral?: Numeral }} KeyedChord
 *   heading null: the tune's goal; a field left out: the source doesn't say
 * @typedef {{ title: string, source: string, key: Key, chords: KeyedChord[] }} AnswerKey
 * @typedef {{ heading?: number | null, key?: KeyCentre, numeral?: Numeral }} Reading what an
 *   analysis says about one chord: the chord it leads into (null: nowhere), the key
 *   it's in, its Roman numeral
 * @typedef {{ index: number, chord: string, expected: number | null, said: number | null, right: boolean }} Verdict
 * @typedef {{ expected: number, found: number, said: number, saidRight: number, verdicts: Verdict[] }} Score
 *   expected: chords the key says prepare another; found: of those, the ones the
 *   analysis sent to the same place; said: chords the analysis sent somewhere;
 *   saidRight: of those, the ones the key agrees with
 */

/**
 * @param {AnswerKey} answerKey
 * @param {Reading[]} readings one per chord of the key, in order
 * @returns {Score}
 */
export function scoreHeadings(answerKey, readings) {
	const verdicts = answerKey.chords.map((keyed, index) => {
		const expected = keyed.heading?.relation === 'prepares' ? keyed.heading.target : null;
		const said = readings[index]?.heading ?? null;
		const right = said !== null && expected !== null && sameTarget(answerKey, keyed, said);
		return { index, chord: keyed.chord, expected, said, right };
	});
	const expected = verdicts.filter((verdict) => verdict.expected !== null);
	const said = verdicts.filter((verdict) => verdict.said !== null);
	return {
		expected: expected.length,
		found: expected.filter((verdict) => verdict.right).length,
		said: said.length,
		saidRight: said.filter((verdict) => verdict.right).length,
		verdicts
	};
}

/**
 * Where the analysis sent a chord counts as the key's target when it's the
 * same chord within the stretch the target heads: a dominant before a chord
 * held for two bars is heading to it whichever of the two is named.
 * @param {AnswerKey} answerKey
 * @param {KeyedChord} keyed
 * @param {number} said
 */
function sameTarget(answerKey, keyed, said) {
	const heading = /** @type {Heading} */ (keyed.heading);
	const [from, to] = heading.span;
	const target = answerKey.chords[heading.target].chord;
	return said >= from && said <= to && answerKey.chords[said].chord === target;
}

/**
 * Many tunes' scores added up.
 * @param {Score[]} scores
 */
export function totalScore(scores) {
	const sum = (/** @type {'expected' | 'found' | 'said' | 'saidRight'} */ field) =>
		scores.reduce((total, score) => total + score[field], 0);
	return {
		expected: sum('expected'),
		found: sum('found'),
		said: sum('said'),
		saidRight: sum('saidRight')
	};
}

/**
 * How many chords are read in the key centre the key gives them. Where the
 * source names only the tonic, the tonic alone has to match.
 * @param {AnswerKey} answerKey
 * @param {Reading[]} readings
 */
export function scoreKeys(answerKey, readings) {
	let expected = 0;
	let right = 0;
	let tonicRight = 0;
	answerKey.chords.forEach((keyed, i) => {
		const said = readings[i]?.key;
		if (!keyed.key) return;
		expected += 1;
		if (!said || said.tonic !== keyed.key.tonic) return;
		tonicRight += 1;
		if (keyed.key.minor === null || keyed.key.minor === said.minor) right += 1;
	});
	return { expected, right, tonicRight };
}

/**
 * How many chords get the key's Roman numeral: the same degree counted from
 * the same place (V7/ii is not vi7). Also how many agree on whether the
 * chord is applied to another degree at all.
 * @param {AnswerKey} answerKey
 * @param {Reading[]} readings
 */
export function scoreNumerals(answerKey, readings) {
	let expected = 0;
	let right = 0;
	let appliedAgree = 0;
	answerKey.chords.forEach((keyed, i) => {
		const said = readings[i]?.numeral;
		if (!keyed.numeral || !said) return;
		expected += 1;
		if (said.of === keyed.numeral.of && said.root === keyed.numeral.root) right += 1;
		if ((said.of === 0) === (keyed.numeral.of === 0)) appliedAgree += 1;
	});
	return { expected, right, appliedAgree };
}
