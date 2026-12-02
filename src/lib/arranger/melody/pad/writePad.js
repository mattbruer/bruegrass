/**
 * A pad voice's music: the whole pad worked out from the lead (bestPad.js),
 * and this voice's notes from it. A note both chords share is held on,
 * tied over the bar line, but never into a repeat, an ending or a new part
 * (what's played next there isn't the next bar written).
 */
import { lineMusicOver, readLeadLane } from '../harmony/lineFromLead.js';
import { bestPad } from './bestPad.js';
import { padPart, PAD_PARTS, PAD_STYLES } from './padParts.js';
import { padChordTones, padVoicings } from './padVoicings.js';
import { padRhythm } from './padRhythms.js';
import { chordChanges, heldOn, struckOn, melodyDuring, middleOf, noTiesInto } from './heldNotes.js';

/** Where the pad's top voice sits best: this far below the middle of the melody (semitones). */
const BELOW_THE_MELODY = 5;

/**
 * @typedef {import('../counterpoint/readLead.js').Lead} Lead
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {{ start: number, length: number, chord: string | null }} Change
 */

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 * @param {import('../harmony/writeHarmonies.js').HarmonyOf} line sings: a pad part (padParts.js)
 * @param {{ sings: string }[]} alongside the lines written from the same lead (the pad's other voices)
 * @returns {string | null} its music (no V: line); null when the lead can't be found
 */
export function padMusic(abc, tune, chordAt, { lead, sings, style, busy }, alongside) {
	const part = padPart(sings);
	const lane = part && readLeadLane(abc, tune, chordAt, lead);
	if (!part || !lane) return null;
	const voices = PAD_PARTS.filter(
		(each) => each === part || alongside.some((line) => line.sings === each.id)
	);
	const pad = padNotes(
		lane.lead,
		voices.length,
		noTiesInto(abc, lane.lead),
		PAD_STYLES.find((each) => each.id === style) ?? PAD_STYLES[0],
		padRhythm(busy)
	);
	return lineMusicOver(abc, lane, pad[voices.length - 1 - voices.indexOf(part)]);
}

/**
 * Every voice's notes, lowest voice first.
 * @param {Lead} lead
 * @param {number} count how many voices
 * @param {Set<number>} unbroken ticks a held note mustn't be tied over
 * @param {import('./padParts.js').PadStyle} style how it's voiced
 * @param {import('./padRhythms.js').PadRhythm} rhythm how it's struck
 * @returns {DrawnNote[][]}
 */
export function padNotes(lead, count, unbroken, { color, open }, rhythm) {
	const changes = chordChanges(lead);
	const slots = changes.map((change) => {
		const tones = padChordTones(change.chord, color);
		const choices = tones ? padVoicings(tones, count, open) : [];
		return {
			...change,
			choices: choices.length > 0 ? choices : [[]],
			melody: melodyDuring(lead, change)
		};
	});
	const voicings = bestPad(slots, middleOf(lead) - BELOW_THE_MELODY);
	return Array.from({ length: count }, (_, voice) => {
		const pitches = voicings.map((voicing) => voicing[voice] ?? null);
		return rhythm.hits
			? struckOn(changes, pitches, lead, rhythm.hits)
			: heldOn(changes, pitches, unbroken);
	});
}
