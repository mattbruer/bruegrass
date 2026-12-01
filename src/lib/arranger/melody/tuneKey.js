/**
 * The tune's key and the chart's: the K: written in the ABC names the
 * song's key ([K:] in the chart), so a tune pasted in K:Edor makes the song
 * E Dorian.
 */
import { keyName, parseKeyName } from '../chart/key.js';
import { keyFieldName, withKeyField } from '../chart/keyField.js';

/** abcjs's modes as the chart writes them ([K:Edor]). */
const MODE_TEXT = /** @type {Record<string, string>} */ ({
	'': '',
	m: 'm',
	Dor: 'dor',
	Phr: 'phr',
	Lyd: 'lyd',
	Mix: 'mix',
	Loc: 'loc'
});

/**
 * A K: field as the chart names a key ("Edor", "F#m", "G"), from abcjs's
 * reading of it. Null for a key with no tonic (K:none, the bagpipes' HP).
 * @param {{ root?: string, acc?: string, mode?: string }} signature tune.getKeySignature(), or a [K:] element
 * @returns {string | null}
 */
export function tuneKeyName({ root = '', acc = '', mode = '' }) {
	if (!/^[A-G]$/.test(root) || MODE_TEXT[mode] === undefined) return null;
	return `${root}${acc}${MODE_TEXT[mode]}`;
}

/**
 * The chart naming the tune's key, when the tune names one the song isn't in.
 * @param {string} chart
 * @param {import('../chart/key.js').Key | null} songKey the key the song is in now (null: none yet)
 * @param {any} tune abcjs's parse of the tune
 */
export function chartInTuneKey(chart, songKey, tune) {
	const name = tune ? tuneKeyName(tune.getKeySignature()) : null;
	const key = name ? parseKeyName(name) : null;
	if (!key) return chart;
	const keyText = keyName(key);
	if (songKey && keyName(songKey) === keyText && keyFieldName(chart)) return chart;
	return withKeyField(chart, keyText);
}
