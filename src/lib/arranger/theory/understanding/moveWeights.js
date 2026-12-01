/**
 * How much each kind of move counts when reading where chords lead
 * (moves.js, whereChordsLead.js). Learned from the Jazz Harmony Treebank
 * (Harasim et al., ISMIR 2020; CC BY-NC-SA 4.0) by scripts/learnMoveWeights.js:
 * don't edit by hand, run it again. The numbers only mean something against
 * each other: higher is likelier.
 */
export const MOVE_WEIGHTS = {
	'extends 0 between': -2,
	'extends 1 between': -0.4,
	'extends 2 between': -0.1,
	'extends 3 between': -1.1,
	'extends 4 between': -2.6,
	'extends other': -6.6,
	'extends relative': 1.4,
	'extends sameRoot': -1,
	'prepares 0 between': 1.9,
	'prepares 1 between': 3.9,
	'prepares 2 between': 0.3,
	'prepares 3 between': 0.9,
	'prepares 4 between': -0.9,
	'prepares dominantDownAFifth': 5,
	'prepares downAFifth': -1.8,
	'prepares downAHalfStep': -2.2,
	'prepares other': -5.5,
	'prepares passingDiminished': -0.6,
	'prepares repeat': 7.1,
	'prepares sameRoot': -0.9,
	'prepares tritoneSub': 2.8,
	'prepares twoDownAFifth': 3.9,
	'prepares upAStep': -1.6
};
