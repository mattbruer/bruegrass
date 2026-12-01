/**
 * Grace notes played as a player plays them: a quick cut on the beat, the
 * note it leads into straight after, not started afresh. abcjs plays each
 * grace note as a real note taking time from the note after; a grace note
 * is the only note it plays with no place in the text (no startChar).
 */
import { CUT_QUARTERS } from '../instruments/articulation.js';

/**
 * @template {{ time: number, length: number, volume: number, startChar?: number, hammered?: boolean }} Note
 * @param {Note[]} voice one voice's notes as abcjs plays them, in order
 * @returns {Note[]}
 */
export function withGracesAsCuts(voice) {
	/** @type {Note[]} */
	const played = [];
	/** @type {Note[]} */
	let graces = [];
	for (const note of voice) {
		if (note.startChar === undefined) {
			graces.push(note);
			continue;
		}
		played.push(...cut(graces, note));
		graces = [];
	}
	return played;
}

/**
 * The notes as written, grace notes left out: the note they lead into
 * starts where they did (abcjs takes their time from it).
 * @template {{ time: number, length: number, startChar?: number }} Note
 * @param {Note[]} voice one voice's notes as abcjs plays them, in order
 * @returns {Note[]}
 */
export function withoutGraces(voice) {
	/** @type {Note[]} */
	const written = [];
	/** @type {number | null} */
	let graceStart = null;
	for (const note of voice) {
		if (note.startChar === undefined) {
			graceStart ??= note.time;
			continue;
		}
		const start = graceStart ?? note.time;
		written.push({ ...note, time: start, length: note.time + note.length - start });
		graceStart = null;
	}
	return written;
}

/**
 * @template {{ time: number, length: number, volume: number, hammered?: boolean }} Note
 * @param {Note[]} graces
 * @param {Note} main
 * @returns {Note[]}
 */
function cut(graces, main) {
	if (graces.length === 0) return [main];
	const beat = graces[0].time;
	const end = main.time + main.length;
	const each = Math.min(CUT_QUARTERS, (end - beat) / 2 / graces.length);
	const mainStart = beat + each * graces.length;
	return [
		// On the beat, so as loud as the beat: abcjs plays grace notes quieter
		...graces.map((grace, i) => ({
			...grace,
			time: beat + i * each,
			length: each,
			volume: main.volume,
			hammered: i > 0
		})),
		{ ...main, time: mainStart, length: end - mainStart, hammered: true }
	];
}
