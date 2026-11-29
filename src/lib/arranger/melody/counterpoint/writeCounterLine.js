/**
 * A counter-line's music: its rhythm (counterRhythm.js), its notes (the
 * cheapest line in its style: counterCosts.js, bestLine.js) and the ABC,
 * written bar for bar over the lead's own bars (the piano roll's bar
 * writer), so bar lines, repeats, parts and key changes are the lead's.
 */
import { readLead } from './readLead.js';
import { counterRhythm, strengthAt } from './counterRhythm.js';
import { bestLine } from './bestLine.js';
import { NEVER, noteCost, STYLE_COSTS } from './counterCosts.js';
import { counterPart, COUNTER_PARTS } from './counterParts.js';
import { chordScaleFor } from '../../theory/chordScaleFor.js';
import { chordPitchClasses, readChordName } from '../../theory/chordTypes.js';
import { voiceChannels } from '../harmony/partChannels.js';
import { voiceMusic } from '../harmony/voiceText.js';
import { withoutWords } from '../harmony/writeHarmonies.js';
import { rewriteAbc } from '../roll/scoreToAbc.js';

/** How far from the middle of the lead's range a line may go (semitones): [nearest, furthest], below and above. */
const RANGE = { below: [3, 17], above: [3, 12] };
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

/**
 * @typedef {import('./readLead.js').Lead} Lead
 * @typedef {import('./counterCosts.js').Slot} Slot
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {import('../harmony/writeHarmonies.js').HarmonyOf} HarmonyOf
 */

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 * @param {HarmonyOf} line sings: a counter part (counterParts.js); style: a counter style
 * @param {string[]} [alongside] the other lines written from the same lead (part ids):
 *   a line above is written against the line below when there is one
 * @returns {string | null} its music (no V: line); null when the lead can't be found
 */
export function counterMusic(abc, tune, chordAt, { lead, sings, style }, alongside = []) {
	const part = counterPart(sings);
	const voice = voiceChannels(tune).indexOf(lead);
	const music = voiceMusic(abc, lead);
	if (!part || voice < 0 || !music) return null;
	const read = readLead(abc, tune, voice, music, chordAt);
	if (read.notes.length === 0) return null;
	const costs = STYLE_COSTS[/** @type {keyof typeof STYLE_COSTS} */ (style)] ?? STYLE_COSTS.chords;

	const below = COUNTER_PARTS.find((each) => each.side < 0 && each.id !== part.id);
	const others =
		part.side > 0 && below && alongside.includes(below.id)
			? [counterNotes(read, below, costs, [])]
			: [];
	const notes = counterNotes(read, part, costs, others);

	const written = rewriteAbc(abc, { ...read.score, chords: [] }, notes, { every: true });
	const grown = written.length - abc.length;
	return withoutWords(written.slice(music.from, music.to + grown));
}

/**
 * The line's notes.
 * @param {Lead} lead
 * @param {import('./counterParts.js').CounterPart} part
 * @param {import('./counterCosts.js').Costs} costs
 * @param {DrawnNote[][]} others lines already written, to move well against
 * @returns {DrawnNote[]}
 */
export function counterNotes(lead, part, costs, others) {
	const rhythm = counterRhythm(lead, part);
	const playing = rhythm.filter((slot) => !slot.rest);
	const slots = playing.map((slot, i) =>
		slotOf(lead, part, slot.start, others, {
			afterRest: rhythm[rhythm.indexOf(slot) - 1]?.rest ?? false,
			last: i === playing.length - 1,
			previous: playing[i - 1]?.start ?? null
		})
	);
	const choices = slots.map((slot) => choicesFor(lead, part, costs, slot));
	const pitches = bestLine(costs, slots, choices);
	return playing.map((slot, i) => ({ midi: pitches[i], start: slot.start, length: slot.length }));
}

/**
 * What's under one note of the line: the beat, the lead, the chord and its scale.
 * @param {Lead} lead
 * @param {{ side: number }} part
 * @param {number} start
 * @param {DrawnNote[][]} others
 * @param {{ afterRest: boolean, last: boolean, previous: number | null }} where
 * @returns {Slot}
 */
function slotOf(lead, part, start, others, { afterRest, last, previous }) {
	const key = lead.score.key.pc;
	const name = lead.chordAt(start);
	const chord = name ? readChordName(name.split('/')[0]) : null;
	const next = chord ? nextChord(lead, start, name) : null;
	const roles = chord ? chordScaleFor({ tonic: key, minor: false }, chord, next).roles : null;
	const inKey = (/** @type {number} */ midi) => MAJOR_SCALE.includes(mod(midi - key, 12));
	return {
		start,
		strength: strengthAt(lead.score.bars, start),
		lead: soundingAt(lead.notes, start),
		leadBefore: soundingAt(lead.notes, start - 1),
		others: others.map((line) => ({
			at: soundingAt(line, start),
			before: soundingAt(line, start - 1)
		})),
		roleOf: (midi) => {
			if (!chord || !roles) return inKey(midi) ? 'tone' : 'outside';
			return roles.get(mod(midi - chord.root, 12)) ?? 'outside';
		},
		root: chord?.root ?? null,
		chordTones: chord ? chordPitchClasses(chord) : [],
		change: previous !== null && lead.chordAt(previous) !== name,
		afterRest,
		last,
		side: part.side,
		inKey,
		tonic: key
	};
}

/**
 * The notes a slot may have: its side of the lead, in range, nothing the style never allows.
 * @param {Lead} lead
 * @param {{ side: number }} part
 * @param {import('./counterCosts.js').Costs} costs
 * @param {Slot} slot
 */
function choicesFor(lead, { side }, costs, slot) {
	const middle = median(lead.notes.map((note) => note.midi));
	const [near, far] =
		side < 0
			? [middle - RANGE.below[1], middle - RANGE.below[0]]
			: [middle + RANGE.above[0], middle + RANGE.above[1]];
	const all = [];
	for (let midi = near; midi <= far; midi++) all.push(midi);
	const allowed = all.filter((midi) => noteCost(costs, slot, midi) < NEVER);
	if (allowed.length > 0) return allowed;
	const chordNotes = all.filter((midi) => slot.roleOf(midi) === 'tone');
	return chordNotes.length > 0 ? chordNotes : all;
}

/**
 * The next chord the band plays after this one (the first, when the tune ends).
 * @param {Lead} lead
 * @param {number} start
 * @param {string | null} name
 */
function nextChord(lead, start, name) {
	for (let tick = start; tick < lead.end; tick += 24) {
		const other = lead.chordAt(tick);
		if (other && other !== name) return readChordName(other.split('/')[0]);
	}
	const first = lead.chordAt(0);
	return first ? readChordName(first.split('/')[0]) : null;
}

/**
 * The note sounding at a tick, or null.
 * @param {{ start: number, length: number, midi: number }[]} notes
 * @param {number} tick
 */
function soundingAt(notes, tick) {
	return notes.find((note) => note.start <= tick && note.start + note.length > tick)?.midi ?? null;
}

/** @param {number[]} values */
function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.floor(sorted.length / 2)] ?? 60;
}

/** @param {number} n @param {number} m */
const mod = (n, m) => ((n % m) + m) % m;
