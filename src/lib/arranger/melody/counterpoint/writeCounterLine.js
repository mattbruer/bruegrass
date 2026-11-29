/**
 * A counter-line's music, made the way the user's chosen sketch was
 * (docs/theory/applying-the-theory.md §7): the phrases and the arc first
 * (phrasePlan.js), a figure for each unit (figures.js), the skeleton notes
 * (skeleton.js), then the figures' notes around them. The ABC is written bar
 * for bar over the lead's own bars (the piano roll's bar writer), so bar
 * lines, repeats, parts and key changes are the lead's.
 */
import { readLead } from './readLead.js';
import { phrasePlan } from './phrasePlan.js';
import { figureFor, skeletonLength, skeletonOffset, stepsToward } from './figures.js';
import { bestSkeleton } from './skeleton.js';
import { counterPart, COUNTER_PARTS } from './counterParts.js';
import { chordScaleFor } from '../../theory/chordScaleFor.js';
import { chordPitchClasses, readChordName } from '../../theory/chordTypes.js';
import { voiceChannels } from '../harmony/partChannels.js';
import { voiceMusic } from '../harmony/voiceText.js';
import { withoutWords } from '../harmony/writeHarmonies.js';
import { rewriteAbc } from '../roll/scoreToAbc.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

/**
 * How each style writes: perfect, the cost of a 5th or octave with the
 * melody; guideTone, of not landing on the 3rd or 7th where the chord
 * changes; scale, what the steps between skeleton notes walk on.
 */
const STYLES = {
	chords: { perfect: 1, guideTone: 2, scale: 'chord' },
	species: { perfect: 3, guideTone: 0, scale: 'key' }
};
/** The line's range (semitones): below, from the key's note this far under the melody's middle, this wide. */
const BELOW = { under: 10, wide: 14 };
/** Above: from this far over the melody's middle, this wide. */
const ABOVE = { over: 3, wide: 9 };
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const EIGHTH = TICKS_PER_QUARTER / 2;

/**
 * @typedef {import('./readLead.js').Lead} Lead
 * @typedef {import('./phrasePlan.js').Unit} Unit
 * @typedef {import('./figures.js').Figure} Figure
 * @typedef {import('./counterParts.js').CounterPart} CounterPart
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

	const below = COUNTER_PARTS.find((each) => each.side < 0 && each.id !== part.id);
	const others =
		part.side > 0 && below && alongside.includes(below.id)
			? [counterNotes(read, below, style, [])]
			: [];
	const notes = counterNotes(read, part, style, others);

	const written = rewriteAbc(abc, { ...read.score, chords: [] }, notes, { every: true });
	const grown = written.length - abc.length;
	return withoutWords(written.slice(music.from, music.to + grown));
}

/**
 * The line's notes.
 * @param {Lead} lead
 * @param {CounterPart} part
 * @param {string} styleId
 * @param {DrawnNote[][]} others lines already written, to move well against
 * @returns {DrawnNote[]}
 */
export function counterNotes(lead, part, styleId, others) {
	const style = STYLES[/** @type {keyof STYLES} */ (styleId)] ?? STYLES.chords;
	const key = lead.score.key.pc;
	const units = phrasePlan(lead);
	const eighths = lead.notes.some((note) => note.length <= EIGHTH);
	const figures = units.map((unit, i) =>
		figureFor(unit, units[i + 1], { decorates: part.decorates, eighths })
	);
	const scales = units.map((unit) => scaleOf(unit, key, style.scale));
	const range = rangeOf(lead, part.side, key);

	const slots = units.map((unit, i) => {
		const tick = unit.start + skeletonOffset(figures[i]);
		const chord = unit.chord ? readChordName(unit.chord.split('/')[0]) : null;
		const tones = chord ? chordPitchClasses(chord) : [0, 4, 7].map((above) => (key + above) % 12);
		const melody = soundingAt(lead.notes, tick);
		const until = tick + skeletonLength(figures[i]);
		return {
			tick,
			melodyWhile: lead.notes
				.filter((note) => note.start < until && note.start + note.length > tick)
				.map((note) => note.midi),
			side: part.side,
			choices: choicesFor(tones, range, melody, part.side),
			target: range.low + unit.height * (range.high - range.low),
			melody,
			others: others.map((line) => soundingAt(line, tick)),
			root: chord?.root ?? key,
			guideTones: chord ? guideTones(chord) : [],
			change: i > 0 && unit.chord !== units[i - 1].chord,
			last: unit.last,
			towardSteps: stepsToward(figures[i]),
			stepsBetween: (/** @type {number} */ a, /** @type {number} */ b) =>
				stepsBetween(a, b, scales[i]),
			walkStart: (/** @type {number} */ a, /** @type {number} */ b) =>
				stepFrom(b, (b < a ? 1 : -1) * stepsToward(figures[i]), scales[i])
		};
	});
	const skeleton = bestSkeleton(slots, style);
	return units.flatMap((unit, i) => {
		const next = skeleton[i + 1] ?? skeleton[i];
		const notes = figureNotes(unit, figures[i], skeleton[i], next, scales[i]);
		const played = figures[i].filter(([, what]) => what !== 'rest');
		const fits = notes.every(
			(note, j) =>
				played[j][1] === 'sk' ||
				(sitsWell(note, lead.notes, part.side) && note.midi !== notes[j - 1]?.midi)
		);
		return fits ? notes : figureNotes(unit, plainly(figures[i]), skeleton[i], next, scales[i]);
	});
}

/**
 * A figure's notes around its skeleton note: steps towards the next
 * skeleton note come at it from this one's side (from below if it's the same note).
 * @param {Unit} unit
 * @param {Figure} figure
 * @param {number} skeleton
 * @param {number} next the next unit's skeleton note
 * @param {number[]} scale pitch classes the steps walk on
 * @returns {DrawnNote[]}
 */
function figureNotes(unit, figure, skeleton, next, scale) {
	const side = next < skeleton ? 1 : -1;
	/** @type {DrawnNote[]} */
	const notes = [];
	let at = unit.start;
	figure.forEach(([beats, what], i) => {
		const length = beats * TICKS_PER_QUARTER;
		if (what !== 'rest') {
			const fromEnd = figure.length - i;
			const midi =
				what === 'sk'
					? skeleton
					: what === 'toward'
						? stepFrom(next, side * fromEnd, scale)
						: stepFrom(skeleton, what, scale);
			notes.push({ midi, start: at, length });
		}
		at += length;
	});
	return notes;
}

/**
 * The figure with its decorations held as the note before them (when they'd clash).
 * @param {Figure} figure
 * @returns {Figure}
 */
function plainly(figure) {
	/** @type {Figure} */
	const plain = [];
	for (const [beats, what] of figure) {
		const last = plain.at(-1);
		if (what === 'sk' || what === 'rest' || !last)
			plain.push([beats, what === 'rest' ? 'rest' : 'sk']);
		else last[0] += beats;
	}
	return plain;
}

/**
 * A decoration sits well: on its side of the melody, never a half step or major 7th from it.
 * @param {DrawnNote} note
 * @param {import('./readLead.js').LeadNote[]} lead
 * @param {number} side
 */
function sitsWell(note, lead, side) {
	const melody = soundingAt(lead, note.start);
	if (melody === null) return true;
	const apart = (melody - note.midi) * -side;
	return apart > 0 && ![1, 11].includes(apart % 12);
}

/**
 * The chord tones a skeleton note may be: in range, on its side of the melody.
 * @param {number[]} tones pitch classes
 * @param {{ low: number, high: number }} range
 * @param {number | null} melody
 * @param {number} side
 */
function choicesFor(tones, { low, high }, melody, side) {
	const all = [];
	for (let midi = low - 3; midi <= high + 3; midi++) if (tones.includes(midi % 12)) all.push(midi);
	const onItsSide = all.filter((midi) => melody === null || (melody - midi) * -side > 0);
	return onItsSide.length > 0 ? onItsSide : all;
}

/**
 * Where the line lives: below, from the key's note under the melody's middle; above, over it.
 * @param {Lead} lead
 * @param {number} side
 * @param {number} key
 */
function rangeOf(lead, side, key) {
	const pitches = lead.notes.map((note) => note.midi).sort((a, b) => a - b);
	const middle = pitches[Math.floor(pitches.length / 2)] ?? 60;
	if (side > 0) return { low: middle + ABOVE.over, high: middle + ABOVE.over + ABOVE.wide };
	let low = middle - BELOW.under;
	while (mod(low - key, 12) !== 0) low--;
	return { low, high: low + BELOW.wide };
}

/**
 * The notes the line's steps walk on in a unit: the key's (species) or the chord's scale.
 * @param {Unit} unit
 * @param {number} key
 * @param {string} kind
 */
function scaleOf(unit, key, kind) {
	const inKey = MAJOR_SCALE.map((step) => (key + step) % 12);
	const chord = unit.chord ? readChordName(unit.chord.split('/')[0]) : null;
	if (kind === 'key' || !chord) return inKey;
	const roles = chordScaleFor({ tonic: key, minor: false }, chord, null).roles;
	return [...roles.keys()].map((above) => (chord.root + above) % 12);
}

/**
 * A note so many steps of the scale up (or down) from another.
 * @param {number} midi
 * @param {number} steps
 * @param {number[]} scale pitch classes
 */
function stepFrom(midi, steps, scale) {
	let note = midi;
	for (let moved = 0; moved < Math.abs(steps); moved++) {
		do note += Math.sign(steps);
		while (!scale.includes(mod(note, 12)));
	}
	return note;
}

/**
 * How many steps of the scale it takes to get from one note to another.
 * @param {number} a
 * @param {number} b
 * @param {number[]} scale
 */
function stepsBetween(a, b, scale) {
	let steps = 0;
	for (let note = Math.min(a, b) + 1; note <= Math.max(a, b); note++)
		if (scale.includes(mod(note, 12))) steps++;
	return steps;
}

/**
 * The chord's 3rd and 7th (pitch classes).
 * @param {{ root: number, type: import('../../theory/chordTypes.js').ChordType }} chord
 */
function guideTones(chord) {
	return chordPitchClasses(chord).filter((pc) => [3, 4, 10, 11].includes(mod(pc - chord.root, 12)));
}

/**
 * The note sounding at a tick, or null.
 * @param {{ start: number, length: number, midi: number }[]} notes
 * @param {number} tick
 */
function soundingAt(notes, tick) {
	return notes.find((note) => note.start <= tick && note.start + note.length > tick)?.midi ?? null;
}

/** @param {number} n @param {number} m */
const mod = (n, m) => ((n % m) + m) % m;
