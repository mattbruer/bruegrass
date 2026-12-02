/**
 * What every line written whole from a lead shares (counter-lines, pads):
 * the lead read as the piano roll reads it, and the line's notes written
 * back as ABC bar for bar over the lead's own bars, so bar lines, repeats,
 * parts and key changes are the lead's.
 */
import { readLead } from '../counterpoint/readLead.js';
import { voiceChannels } from './partChannels.js';
import { voiceMusic } from './voiceText.js';
import { withoutWords } from './writeHarmonies.js';
import { rewriteAbc } from '../roll/scoreToAbc.js';

/**
 * @typedef {import('../counterpoint/readLead.js').Lead} Lead
 * @typedef {{ lead: Lead, music: { from: number, to: number } }} LeadLane
 */

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {import('./writeHarmonies.js').ChordAt} chordAt
 * @param {string} lead the lane's id
 * @returns {LeadLane | null} null when the lead can't be found or has no notes
 */
export function readLeadLane(abc, tune, chordAt, lead) {
	const voice = voiceChannels(tune).indexOf(lead);
	const music = voiceMusic(abc, lead);
	if (voice < 0 || !music) return null;
	const read = readLead(abc, tune, voice, music, chordAt);
	return read.notes.length > 0 ? { lead: read, music } : null;
}

/**
 * A line's music (no V: line), written over the lead's bars.
 * @param {string} abc
 * @param {LeadLane} lane
 * @param {import('../roll/editNotes.js').DrawnNote[]} notes
 */
export function lineMusicOver(abc, { lead, music }, notes) {
	const written = rewriteAbc(abc, { ...lead.score, chords: [] }, notes, { every: true });
	const grown = written.length - abc.length;
	return withoutWords(written.slice(music.from, music.to + grown));
}
