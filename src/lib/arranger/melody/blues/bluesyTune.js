/**
 * Bluesy is one switch for the song: every line generated from it prefers
 * a bluesy reading wherever the melody allows one (bluesyChords.js, and the
 * blue notes in theory/chordScaleObject.js). It's kept in the tune's ABC,
 * where the generated lines are, as a comment in the header:
 *
 *   % generated lines: bluesy
 */

const MARK = '% generated lines: bluesy';
const MARK_LINE = /^% generated lines: bluesy\n/m;

/** @param {string} abc */
export function isBluesy(abc) {
	return MARK_LINE.test(abc);
}

/**
 * The ABC with the switch on or off (put just before the K: line, the header's last;
 * a tune with no K: yet has no header to keep it in).
 * @param {string} abc
 * @param {boolean} on
 */
export function withBluesy(abc, on) {
	const without = abc.replace(MARK_LINE, '');
	if (!on) return without;
	const key = without.search(/^K:/m);
	if (key < 0) return without;
	return `${without.slice(0, key)}${MARK}\n${without.slice(key)}`;
}
