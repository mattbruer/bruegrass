/**
 * The kinds of move one chord makes toward another, named the way a
 * musician names them. Each possible dependency between two chords is
 * described by its kind of move and how far it reaches; how strongly each
 * description counts is learned from analysed lead sheets (moveWeights.js,
 * written by scripts/learnMoveWeights.js).
 *
 * A chord before the one it depends on prepares it (G7 → C, Dm7 → G7,
 * Fmaj7 → F6). A chord after the one it depends on carries it on
 * (Cmaj7 → Am7, Dm → Dm6).
 */
import { readChordName } from '../chordTypes.js';

/** @typedef {'dominant' | 'minor' | 'halfDiminished' | 'diminished' | 'major' | 'other'} Quality */
/** @typedef {{ root: number, quality: Quality, name: string }} PlainChord root: pitch class */

/** Further than this many chords apart counts as this far */
const FARTHEST = 4;

/**
 * @param {string} name
 * @returns {PlainChord | null}
 */
export function plainChord(name) {
	const chord = readChordName(name.split('/')[0]);
	if (!chord) return null;
	return { root: chord.root, quality: qualityOf(chord.type.tones), name };
}

/** @param {string} tones e.g. "1 3 5 b7" */
function qualityOf(tones) {
	const has = (/** @type {string} */ degree) => tones.split(' ').includes(degree);
	if (has('3') && has('b7')) return 'dominant';
	if (has('b3') && has('b5') && has('bb7')) return 'diminished';
	if (has('b3') && has('b5')) return 'halfDiminished';
	if (has('b3')) return 'minor';
	if (has('3')) return 'major';
	return 'other';
}

/**
 * What a chord that comes first does toward a later one it might prepare.
 * @param {PlainChord} from
 * @param {PlainChord} to
 */
export function preparingMove(from, to) {
	if (from.name === to.name) return 'repeat';
	const down = (from.root - to.root + 12) % 12;
	if (down === 7 && from.quality === 'dominant') return 'dominantDownAFifth'; // G7 → C
	if (down === 7 && (from.quality === 'minor' || from.quality === 'halfDiminished'))
		return to.quality === 'dominant' ? 'twoDownAFifth' : 'downAFifth'; // Dm7 → G7
	if (down === 7) return 'downAFifth'; // Bbmaj7 → Ebmaj7
	if (down === 1 && from.quality === 'dominant') return 'tritoneSub'; // Db7 → C
	if (down === 11 && from.quality === 'diminished') return 'passingDiminished'; // C#dim7 → Dm7
	if (down === 1) return 'downAHalfStep'; // Ebmaj7 → D7, Gm7 → Gb7
	if (down === 10) return 'upAStep'; // F → G
	if (down === 0) return 'sameRoot'; // Fmaj7 → F6
	return 'other';
}

/**
 * What a chord after another does to it, when it might carry it on.
 * @param {PlainChord} head
 * @param {PlainChord} after
 */
export function extendingMove(head, after) {
	const down = (head.root - after.root + 12) % 12;
	if (down === 0) return 'sameRoot'; // Dm → Dm6
	if (down === 3 && head.quality === 'major' && after.quality === 'minor') return 'relative'; // C → Am
	return 'other';
}

/**
 * What describes one chord depending on another: its kind of move and how
 * far it reaches, as names the weights are kept under ("prepares
 * dominantDownAFifth", "prepares 0 between").
 * @param {(PlainChord | null)[]} chords
 * @param {number} head
 * @param {number} dependent
 * @returns {string[]}
 */
export function moveFeatures(chords, head, dependent) {
	const [headChord, dependentChord] = [chords[head], chords[dependent]];
	if (!headChord || !dependentChord) return ['not a chord'];
	const before = dependent < head;
	const side = before ? 'prepares' : 'extends';
	const kind = before
		? preparingMove(dependentChord, headChord)
		: extendingMove(headChord, dependentChord);
	const between = Math.min(Math.abs(head - dependent) - 1, FARTHEST);
	return [`${side} ${kind}`, `${side} ${between} between`];
}
