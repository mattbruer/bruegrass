/**
 * A Roman numeral as an analyst writes it, reduced to what can be compared
 * between analysts who write differently: the degree it's counted from
 * (`of`: 0 for the key itself, 2 for "/ii", 7 for "/V") and its root above
 * that degree (7 for V, 1 for the bII of a tritone sub). Quality marks and
 * inversions are left out: the chord symbol already says those.
 *
 * Analysts count degrees in minor differently (VI in F minor is Db for one,
 * D for another), so the actual pitches come from the chord itself: only the
 * analyst's decision is kept, whether the chord is applied and what it is to
 * its target (V, II, bII).
 *
 * Both sources write numerals the classical way: upper case major, lower
 * case minor, a flat or sharp before, "/x" for an applied chord (V7/vi,
 * iih7/vi, bII7/VI). The pop-jazz set also brackets chords that are one
 * function ("[V7", "V7*", "V7]"); the marks are dropped.
 */

/** @typedef {{ of: number, root: number }} Numeral */

const DEGREES = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
const ONE = '([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)';
const WRITTEN = new RegExp(`^${ONE}([^/]*)(?:/${ONE})?$`);

/**
 * @param {string} written e.g. "V7/vi", "[ii=7", "bII7/VI", "I64*"
 * @param {number} chordRoot the chord's root, pitch class
 * @param {number} tonic the key's tonic, pitch class
 * @returns {Numeral | null} null for anything else (Gr+6, N6, None)
 */
export function readNumeral(written, chordRoot, tonic) {
	const match = written
		.replace(/[[\]*]/g, '')
		.trim()
		.match(WRITTEN);
	if (!match) return null;
	const [, accidental, numeral, , , ofNumeral] = match;
	const fromKey = (chordRoot - tonic + 12) % 12;
	if (!ofNumeral) return { of: 0, root: fromKey };
	const root = degree(accidental, numeral);
	return { of: (fromKey - root + 12) % 12, root };
}

/**
 * @param {string} accidental
 * @param {string} numeral
 */
function degree(accidental, numeral) {
	const sign = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
	return (DEGREES[/** @type {keyof DEGREES} */ (numeral.toUpperCase())] + sign + 12) % 12;
}
