/**
 * The chords around one chord of a progression, as many as the rules for its
 * scale and numeral may need: an extended dominant or a chain of ii–Vs
 * reaches several chords either way. Repeats of the same chord count once.
 */

/** How many different chords to look at each way */
const REACH = 4;

/**
 * @param {(string | null)[]} names the chords in play order (null: no chord)
 * @param {number} i the chord to look around
 * @returns {{ before: string[], after: string[] }} each in play order
 */
export function chordsAround(names, i) {
	const own = names[i];
	return {
		before: differentChords(names.slice(0, i).reverse(), own).reverse(),
		after: differentChords(names.slice(i + 1), own)
	};
}

/**
 * The first REACH chords of a list that change from the one before them.
 * @param {(string | null)[]} names nearest first
 * @param {string | null} start the chord the list leads away from
 */
function differentChords(names, start) {
	/** @type {string[]} */
	const found = [];
	let last = start;
	for (const name of names) {
		if (!name || name === last) continue;
		found.push(name);
		last = name;
		if (found.length === REACH) break;
	}
	return found;
}
