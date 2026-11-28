/**
 * What the open song's bass line is written from: its chart and key, and
 * where the bass's voice plays.
 */

/** @typedef {import('./bassAbc.js').BassSong} BassSong */

/**
 * @param {{
 *   arrangement: { sections: any[], key: any },
 *   melodyKey: BassSong['melodyKey'],
 *   bassRange: BassSong['range']
 * }} arranger
 * @returns {BassSong}
 */
export function bassSongOf({ arrangement, melodyKey, bassRange }) {
	return {
		sections: arrangement.sections,
		songKey: arrangement.key,
		melodyKey,
		range: bassRange
	};
}
