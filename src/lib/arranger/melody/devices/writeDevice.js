/**
 * A device line's music: worked out from the lead and the chords
 * (deviceParts.js says which devices there are, this says how each is made).
 */
import { lineMusicOver, readLeadLane } from '../harmony/lineFromLead.js';
import { noTiesInto } from '../pad/heldNotes.js';
import { devicePart } from './deviceParts.js';
import { guideNotes } from './guideTones.js';
import { pedalNotes } from './pedalPoint.js';
import { approachNotes } from './approachNotes.js';
import { embellishedNotes } from './embellish.js';

/**
 * Each device's notes, from the lead, the ticks a held note mustn't be tied over, and its style.
 * @type {Record<string, (lead: import('../counterpoint/readLead.js').Lead, unbroken: Set<number>, style: string) => import('../pad/heldNotes.js').DrawnNote[]>}
 */
const NOTES = {
	'guide-tone': (lead, unbroken) => guideNotes(lead, unbroken),
	approach: (lead, unbroken) => approachNotes(lead, unbroken),
	pedal: pedalNotes,
	embellish: embellishedNotes
};

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 * @param {import('../harmony/writeHarmonies.js').HarmonyOf} line sings: a device (deviceParts.js)
 * @returns {string | null} its music (no V: line); null when the lead can't be found
 */
export function deviceMusic(abc, tune, chordAt, { lead, sings, style }) {
	const part = devicePart(sings);
	const lane = part && readLeadLane(abc, tune, chordAt, lead);
	if (!part || !lane) return null;
	return lineMusicOver(abc, lane, NOTES[part.id](lane.lead, noTiesInto(abc, lane.lead), style));
}
