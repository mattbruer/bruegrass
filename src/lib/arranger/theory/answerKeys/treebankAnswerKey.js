/**
 * An answer key from one tune of the Jazz Harmony Treebank (Harasim et al.,
 * ISMIR 2020; reference/jazz-harmony-treebank, CC BY-NC-SA 4.0): for every
 * chord, where the experts' tree says it's heading.
 *
 * A tree pairs chords up. In each pair one is the head, the chord the pair
 * is about (the parent carries its name), and the other depends on it:
 * on the head's left it prepares it (Dm7 G7, then that pair before C), on
 * its right it extends it (C^7 Am7), and the same chord twice repeats.
 * The tree's bottom row is the chords it analysed, in play order.
 */
import { parseKeyName } from '../../chart/key.js';

/**
 * @typedef {import('./scoreReadings.js').AnswerKey} AnswerKey
 * @typedef {import('./scoreReadings.js').Heading} Heading
 * @typedef {{ label: string, children: TreeNode[] }} TreeNode
 * @typedef {{ title: string, key: string, trees?: { complete_constituent_tree: TreeNode }[] }} TreebankTune
 */

/** The treebank's chord spellings (iRealPro's) as the app writes them */
const SPELLINGS = { '^7': 'maj7', '^': '', '%7': 'm7b5', o7: 'dim7', sus: 'sus4', 'm^7': 'mmaj7' };

/**
 * @param {TreebankTune} tune one with a tree
 * @param {number} [which] which of its analyses (a few tunes have two)
 * @returns {AnswerKey}
 */
export function treebankAnswerKey(tune, which = 0) {
	const tree = /** @type {{ complete_constituent_tree: TreeNode }[]} */ (tune.trees)[which];
	const { chords, headings } = readTree(tree.complete_constituent_tree);
	return {
		title: tune.title,
		source: `Jazz Harmony Treebank, analysis ${which + 1}`,
		key: treebankKey(tune.key),
		chords: chords.map((chord, i) => ({ chord: appChordName(chord), heading: headings[i] }))
	};
}

/**
 * @param {TreeNode} root
 * @returns {{ chords: string[], headings: (Heading | null)[] }}
 */
function readTree(root) {
	/** @type {string[]} */
	const chords = [];
	/** @type {(Heading | null)[]} */
	const headings = [];

	/**
	 * @param {TreeNode} node
	 * @returns {{ head: number, from: number, to: number }} the chord it's about, and its stretch
	 */
	function visit(node) {
		if (node.children.length === 0) {
			chords.push(node.label);
			headings.push(null);
			return { head: chords.length - 1, from: chords.length - 1, to: chords.length - 1 };
		}
		if (node.children.length === 1) return visit(node.children[0]);
		const [leftNode, rightNode] = node.children;
		const left = visit(leftNode);
		const right = visit(rightNode);
		const rightIsHead = rightNode.label === node.label || leftNode.label !== node.label;
		const head = rightIsHead ? right : left;
		const dependent = rightIsHead ? left : right;
		headings[dependent.head] = {
			relation:
				leftNode.label === rightNode.label ? 'repeats' : rightIsHead ? 'prepares' : 'extends',
			target: head.head,
			span: [head.from, head.to]
		};
		return { head: head.head, from: left.from, to: right.to };
	}

	visit(root);
	return { chords, headings };
}

/** @param {string} symbol e.g. "Bb^7", "F#%7", "Eo7" */
function appChordName(symbol) {
	const [, root, rest] = /** @type {RegExpMatchArray} */ (symbol.match(/^([A-G][#b]?)(.*)$/));
	return root + (SPELLINGS[/** @type {keyof SPELLINGS} */ (rest)] ?? rest);
}

/**
 * The treebank writes a key as a letter, upper case for major, lower for
 * minor, with "-" for flat: "B-" is B♭ major, "c#" is C♯ minor.
 * @param {string} written
 */
function treebankKey(written) {
	const tonic = written[0].toUpperCase() + written.slice(1).replace('-', 'b');
	const minor = written[0] === written[0].toLowerCase();
	return /** @type {import('../../chart/key.js').Key} */ (
		parseKeyName(minor ? `${tonic}m` : tonic)
	);
}
