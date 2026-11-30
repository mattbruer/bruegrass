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
import { apartFigures, untied } from './apartFigures.js';
import { bestSkeleton } from './skeleton.js';
import { counterPart, linesBefore } from './counterParts.js';
import { counterStyle, skeletonNotes, stepNotes } from './counterStyles.js';
import { chordPitchClasses, readChordName } from '../../theory/chordTypes.js';
import { voiceChannels } from '../harmony/partChannels.js';
import { voiceMusic } from '../harmony/voiceText.js';
import { withoutWords } from '../harmony/writeHarmonies.js';
import { rewriteAbc } from '../roll/scoreToAbc.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';

const EIGHTH = TICKS_PER_QUARTER / 2;

/**
 * @typedef {import('./readLead.js').Lead} Lead
 * @typedef {import('./phrasePlan.js').Unit} Unit
 * @typedef {import('./figures.js').Figure} Figure
 * @typedef {import('./counterParts.js').CounterPart} CounterPart
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {import('../harmony/writeHarmonies.js').HarmonyOf} HarmonyOf
 * @typedef {{ scale: number[], chromatic: boolean }} Steps
 *   scale: pitch classes the steps walk on; chromatic: the last step into a skeleton note is a half step
 */

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 * @param {HarmonyOf} line sings: a counter part (counterParts.js); style: a counter style
 * @param {HarmonyOf[]} [alongside] the lines written from the same lead: each is written,
 *   in its own style, against those before it (counterParts.js)
 * @returns {string | null} its music (no V: line); null when the lead can't be found
 */
export function counterMusic(abc, tune, chordAt, { lead, sings, style }, alongside = []) {
	const part = counterPart(sings);
	const voice = voiceChannels(tune).indexOf(lead);
	const music = voiceMusic(abc, lead);
	if (!part || voice < 0 || !music) return null;
	const read = readLead(abc, tune, voice, music, chordAt);
	if (read.notes.length === 0) return null;

	const notes = writtenUpTo(read, part, style, alongside);

	const written = rewriteAbc(abc, { ...read.score, chords: [] }, notes, { every: true });
	const grown = written.length - abc.length;
	return withoutWords(written.slice(music.from, music.to + grown));
}

/**
 * The lines before this one and then this one, each written in its own
 * style against those before it.
 * @param {Lead} lead
 * @param {CounterPart} part
 * @param {string} styleId this line's
 * @param {HarmonyOf[]} alongside
 * @returns {DrawnNote[]}
 */
function writtenUpTo(lead, part, styleId, alongside) {
	/** @type {Map<string, DrawnNote[]>} */
	const written = new Map();
	for (const each of [...linesBefore(part, alongside), part]) {
		const decorates = linesBefore(each, alongside).length === 0;
		const style =
			each === part
				? styleId
				: (alongside.find((line) => line.sings === each.id)?.style ?? styleId);
		written.set(each.id, counterNotes(lead, each, style, written, decorates));
	}
	return written.get(part.id) ?? [];
}

/**
 * The line's notes. It keeps to its side of its neighbour: the lead, or
 * the line it sits outside of; every other voice it moves well against.
 * @param {Lead} lead
 * @param {CounterPart} part
 * @param {string} styleId
 * @param {Map<string, DrawnNote[]>} written the lines already written
 * @param {boolean} decorates it plays the runs and turns where the lead holds
 * @returns {DrawnNote[]}
 */
function counterNotes(lead, part, styleId, written, decorates) {
	const style = counterStyle(styleId);
	const key = lead.score.key.pc;
	const units = phrasePlan(lead);
	const eighths = lead.notes.some((note) => note.length <= EIGHTH);
	const figures =
		style.rhythm === 'apart'
			? apartFigures(units, written.size > 0 ? [...written.values()] : [lead.notes], lead.notes, {
					eighths,
					syncopated: style.syncopated
				})
			: units.map((unit, i) => figureFor(unit, units[i + 1], { decorates, eighths }));
	const chords = units.map((unit) => (unit.chord ? readChordName(unit.chord.split('/')[0]) : null));
	const scales = chords.map((chord) => stepNotes(style, chord, key));
	const notesOn = chords.map((chord) => skeletonNotes(style, chord, key));
	const range = rangeOf(lead, part.range, key);
	const neighbour = (part.outside && written.get(part.outside)) || lead.notes;
	const others = [...written.values(), lead.notes].filter((line) => line !== neighbour);

	const slots = units.map((unit, i) => {
		const tick = unit.start + skeletonOffset(figures[i]);
		const chord = chords[i];
		const { tones, colours } = notesOn[i];
		const melody = soundingAt(neighbour, tick);
		const until = tick + skeletonLength(figures[i]);
		return {
			tick,
			melodyWhile: neighbour
				.filter((note) => note.start < until && note.start + note.length > tick)
				.map((note) => note.midi),
			side: part.side,
			choices: choicesFor([...tones, ...colours], range, melody, part.side),
			colours,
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
	/** @type {DrawnNote[]} */
	const line = [];
	units.forEach((unit, i) => {
		const next = skeleton[i + 1] ?? skeleton[i];
		const before = line.at(-1);
		let figure = figures[i];
		if (figure[0][1] === 'tie') {
			const consonant = [...notesOn[i].tones, ...notesOn[i].colours];
			const tied = tiesWell(before, unit.start, skeleton[i], consonant, neighbour, part.side);
			if (tied && before) before.length += figure[0][0] * TICKS_PER_QUARTER;
			else figure = untied(figure);
		}
		const steps = { scale: scales[i], chromatic: style.approach === 'chromatic' };
		line.push(...notesThatFit(unit, figure, skeleton[i], next, steps, neighbour, part.side));
	});
	return line;
}

/**
 * A figure's notes, or, when a decoration would clash with the neighbour, the figure played plainly.
 * @param {Unit} unit
 * @param {Figure} figure
 * @param {number} skeleton
 * @param {number} next the next unit's skeleton note
 * @param {Steps} steps
 * @param {{ start: number, length: number, midi: number }[]} neighbour
 * @param {number} side
 */
function notesThatFit(unit, figure, skeleton, next, steps, neighbour, side) {
	const notes = figureNotes(unit, figure, skeleton, next, steps);
	const played = figure.filter(([, what]) => what !== 'rest' && what !== 'tie');
	const fits = notes.every(
		(note, j) =>
			played[j][1] === 'sk' || (sitsWell(note, neighbour, side) && note.midi !== notes[j - 1]?.midi)
	);
	return fits ? notes : figureNotes(unit, plainly(figure), skeleton, next, steps);
}

/**
 * The note before may be held on into a unit (a suspension): it ends where
 * the unit starts, sits well against the neighbour there, and is in the new
 * chord or a step from the note it moves on to.
 * @param {DrawnNote | undefined} before
 * @param {number} start the unit's
 * @param {number} skeleton the unit's skeleton note
 * @param {number[]} tones the notes that sound well on the unit's chord (pitch classes)
 * @param {{ start: number, length: number, midi: number }[]} neighbour
 * @param {number} side
 */
function tiesWell(before, start, skeleton, tones, neighbour, side) {
	if (!before || before.start + before.length !== start || before.midi === skeleton) return false;
	const resolves = tones.includes(mod(before.midi, 12)) || Math.abs(before.midi - skeleton) <= 2;
	return resolves && sitsWell({ ...before, start }, neighbour, side);
}

/**
 * A figure's notes around its skeleton note: steps towards the next
 * skeleton note come at it from this one's side (from below if it's the same note);
 * chromatic: the last of them a half step from it.
 * @param {Unit} unit
 * @param {Figure} figure
 * @param {number} skeleton
 * @param {number} next the next unit's skeleton note
 * @param {Steps} steps
 * @returns {DrawnNote[]}
 */
function figureNotes(unit, figure, skeleton, next, { scale, chromatic }) {
	const side = next < skeleton ? 1 : -1;
	/** @type {DrawnNote[]} */
	const notes = [];
	let at = unit.start;
	figure.forEach(([beats, what], i) => {
		const length = beats * TICKS_PER_QUARTER;
		if (what !== 'rest' && what !== 'tie') {
			const fromEnd = figure.length - i;
			const midi =
				what === 'sk'
					? skeleton
					: what === 'toward'
						? chromatic && fromEnd === 1
							? next + side
							: stepFrom(next, side * fromEnd, scale)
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
		if (what === 'sk' || what === 'rest' || what === 'tie' || !last)
			plain.push([beats, what === 'rest' || what === 'tie' ? what : 'sk']);
		else last[0] += beats;
	}
	return plain;
}

/**
 * A decoration sits well: on its side of its neighbour, never a half step or major 7th from it.
 * @param {DrawnNote} note
 * @param {{ start: number, length: number, midi: number }[]} neighbour
 * @param {number} side
 */
function sitsWell(note, neighbour, side) {
	const melody = soundingAt(neighbour, note.start);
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
 * Where the line lives, measured from the middle of the lead's notes (counterParts.js).
 * @param {Lead} lead
 * @param {CounterPart['range']} range
 * @param {number} key
 */
function rangeOf(lead, { from, wide, onKeyNote }, key) {
	const pitches = lead.notes.map((note) => note.midi).sort((a, b) => a - b);
	const middle = pitches[Math.floor(pitches.length / 2)] ?? 60;
	let low = middle + from;
	while (onKeyNote && mod(low - key, 12) !== 0) low--;
	return { low, high: low + wide };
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
