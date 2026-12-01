/**
 * Where every chord of a tune is heading, read the way a musician reads a
 * lead sheet: the whole tune at once, not chord by chord. Each chord either
 * prepares a later one (a V7 its I, a II its V, a chord before a II–V the
 * goal of that II–V) or carries an earlier one on, and the tune's last chord
 * is the goal everything leads to. Of all the ways to hang the chords on one
 * another, the one whose moves weigh most wins (moves.js, moveWeights.js).
 *
 * The first piece of the song's Understanding (docs/theory/chord-analysis.md).
 */
import { bestTree } from './bestTree.js';
import { moveFeatures, plainChord } from './moves.js';
import { MOVE_WEIGHTS } from './moveWeights.js';

/**
 * @typedef {{ target: number, relation: 'prepares' | 'extends' }} Lead
 *   target: the chord it depends on, by index
 * @typedef {Record<string, number>} Weights
 */

/**
 * @param {string[]} names the chords in play order, ending on the tune's goal
 * @param {Weights} [weights] how much each kind of move counts (others for learning them)
 * @returns {(Lead | null)[]} one per chord; null for the goal
 */
export function whereChordsLead(names, weights = MOVE_WEIGHTS) {
	const heads = dependencies(names, weights);
	return heads.map((head, i) =>
		head === null ? null : { target: head, relation: i < head ? 'prepares' : 'extends' }
	);
}

/**
 * Which chord each chord depends on (null for the goal).
 * @param {string[]} names
 * @param {Weights} weights
 */
export function dependencies(names, weights) {
	const chords = names.map(plainChord);
	return bestTree(names.length, names.length - 1, (head, dependent) =>
		moveFeatures(chords, head, dependent).reduce(
			(total, feature) => total + (weights[feature] ?? 0),
			0
		)
	);
}
