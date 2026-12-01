/**
 * Key menus: the keys a singer can move the song to (the Key menu), and
 * every key the song could be in (to name it when the first chord misleads).
 */
import { keyName, parseKeyName, tonicName } from './key.js';

/* How far the Key menu reaches from the song's key, in semitones */
const SEMITONES_DOWN = 5;
const SEMITONES_UP = 6;

/**
 * Each key the song can be moved to: how many semitones that is (the
 * `transpose` setting) and the key's name as it sounds.
 * @param {import('./key.js').Key | null} key the song's key, as written
 * @returns {{ transpose: number, name: string }[]}
 */
export function keyChoicesFor(key) {
	if (!key) return [];

	const choices = [];
	for (let transpose = -SEMITONES_DOWN; transpose <= SEMITONES_UP; transpose++) {
		const name = keyName(key, transpose);
		choices.push({ transpose, name: transpose === 0 ? `${name} (original)` : name });
	}
	return choices;
}

/** The song-key menus' groups, each starting from C. */
export const KEY_GROUPS = /** @type {const} */ ([
	{ name: 'Major', from: 'C' },
	{ name: 'Minor', from: 'Cm' },
	{ name: 'Dorian', from: 'Cdor' },
	{ name: 'Mixolydian', from: 'Cmix' },
	{ name: 'Lydian', from: 'Clyd' },
	{ name: 'Phrygian', from: 'Cphr' }
]);

/**
 * Every key in every mode the menus offer, to name the song's key ([K:] in
 * the chart), grouped as KEY_GROUPS.
 * @returns {{ group: string, value: string, name: string, tonic: string }[]}
 *   value: the key, as [K:] writes it; tonic: its note alone, for a menu that shows the mode apart
 */
export function songKeyChoices() {
	return KEY_GROUPS.flatMap(({ name: group, from }) => {
		const key = /** @type {import('./key.js').Key} */ (parseKeyName(from));
		return Array.from({ length: 12 }, (_, semitones) => {
			const name = keyName(key, semitones);
			return { group, value: name, name, tonic: tonicName(key, semitones) };
		});
	});
}
