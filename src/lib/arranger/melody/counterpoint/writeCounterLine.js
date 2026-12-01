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
import { figureChoices, skeletonLength, skeletonOffset, stepsToward } from './figures.js';
import { busyLevel } from './busyLevels.js';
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
/** A walk with this many steps more than the way to the next note turns round it; a longer one dips past it. */
const TURN_STEPS = 2;

/**
 * @typedef {import('./readLead.js').Lead} Lead
 * @typedef {import('./phrasePlan.js').Unit} Unit
 * @typedef {import('./figures.js').Figure} Figure
 * @typedef {import('./counterParts.js').CounterPart} CounterPart
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {import('../harmony/writeHarmonies.js').HarmonyOf} HarmonyOf
 * @typedef {{ style: string, busy?: number, variation?: number }} LineWay
 *   how a line is written: its style (counterStyles.js) and rhythm (busyLevels.js, variations.js)
 */

/**
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 * @param {HarmonyOf} line sings: a counter part (counterParts.js); style: a counter style;
 *   busy, variation: its rhythm (busyLevels.js, variations.js)
 * @param {HarmonyOf[]} [alongside] the lines written from the same lead: each is written,
 *   in its own style, against those before it (counterParts.js)
 * @returns {string | null} its music (no V: line); null when the lead can't be found
 */
export function counterMusic(abc, tune, chordAt, { lead, sings, ...way }, alongside = []) {
	const part = counterPart(sings);
	const voice = voiceChannels(tune).indexOf(lead);
	const music = voiceMusic(abc, lead);
	if (!part || voice < 0 || !music) return null;
	const read = readLead(abc, tune, voice, music, chordAt);
	if (read.notes.length === 0) return null;

	const notes = writtenUpTo(read, part, way, alongside);

	const written = rewriteAbc(abc, { ...read.score, chords: [] }, notes, { every: true });
	const grown = written.length - abc.length;
	return withoutWords(written.slice(music.from, music.to + grown));
}

/**
 * The lines before this one and then this one, each written in its own
 * style against those before it.
 * @param {Lead} lead
 * @param {CounterPart} part
 * @param {LineWay} way this line's
 * @param {HarmonyOf[]} alongside
 * @returns {DrawnNote[]}
 */
function writtenUpTo(lead, part, way, alongside) {
	/** @type {Map<string, DrawnNote[]>} */
	const written = new Map();
	for (const each of [...linesBefore(part, alongside), part]) {
		const decorates = linesBefore(each, alongside).length === 0;
		const own = each === part ? way : (alongside.find((line) => line.sings === each.id) ?? way);
		written.set(each.id, counterNotes(lead, each, own, written, decorates));
	}
	return written.get(part.id) ?? [];
}

/**
 * The line's notes. It keeps to its side of its neighbour: the lead, or
 * the line it sits outside of; every other voice it moves well against.
 * @param {Lead} lead
 * @param {CounterPart} part
 * @param {LineWay} way
 * @param {Map<string, DrawnNote[]>} written the lines already written
 * @param {boolean} decorates it plays the runs and turns where the lead holds
 * @returns {DrawnNote[]}
 */
function counterNotes(lead, part, { style: styleId, busy, variation }, written, decorates) {
	const style = counterStyle(styleId);
	const key = lead.score.key.pc;
	const units = phrasePlan(lead);
	const eighths = lead.notes.some((note) => note.length <= EIGHTH);
	const rhythm = { decorates, eighths, busy, variation };
	const choices = units.map((unit, i) => figureChoices(unit, units[i + 1], rhythm));
	const figures = choices.map((each) => each[0]);
	const level = busyLevel(busy);
	const tryOthers = level.onClash === 'next';
	const chords = units.map((unit) => (unit.chord ? readChordName(unit.chord.split('/')[0]) : null));
	const scales = chords.map((chord) => stepNotes(style, chord, key));
	const toneSets = chords.map((chord) => skeletonNotes(style, chord, key));
	const range = rangeOf(lead, part.range, key);
	const neighbour = (part.outside && written.get(part.outside)) || lead.notes;
	const others = [...written.values(), lead.notes].filter((line) => line !== neighbour);

	const slots = units.map((unit, i) => {
		const tick = unit.start + skeletonOffset(figures[i]);
		const chord = chords[i];
		const tones = toneSets[i];
		const melody = soundingAt(neighbour, tick);
		const until =
			level.hears === 'bar' ? unit.start + unit.length : tick + skeletonLength(figures[i]);
		return {
			tick,
			melodyWhile: neighbour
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
				approach(a, b, stepsToward(figures[i]), scales[i])[0] ?? b
		};
	});
	const skeleton = bestSkeleton(slots, style);
	/** @type {DrawnNote[]} */
	const line = [];
	units.forEach((unit, i) => {
		const next = skeleton[i + 1] ?? skeleton[i];
		const tryFirst = tryOthers
			? choices[i].flatMap((each) => [each, upsideDown(each)])
			: [figures[i]];
		line.push(...notesThatFit(unit, tryFirst, skeleton[i], next, scales[i], neighbour, part.side));
	});
	return line;
}

/**
 * The notes of the first figure whose decorations don't clash with the
 * neighbour, or, when every one would, the first played plainly.
 * @param {Unit} unit
 * @param {Figure[]} figures the figure to use, then any others to try
 * @param {number} skeleton
 * @param {number} next the next unit's skeleton note
 * @param {number[]} scale pitch classes the steps walk on
 * @param {{ start: number, length: number, midi: number }[]} neighbour
 * @param {number} side
 */
function notesThatFit(unit, figures, skeleton, next, scale, neighbour, side) {
	for (const figure of figures) {
		const notes = figureNotes(unit, figure, skeleton, next, scale);
		const played = figure.filter(([, what]) => what !== 'rest');
		const fits = notes.every(
			(note, j) =>
				played[j][1] === 'sk' ||
				(sitsWell(note, neighbour, side) && note.midi !== notes[j - 1]?.midi)
		);
		if (fits) return notes;
	}
	return figureNotes(unit, plainly(figures[0]), skeleton, next, scale);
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
	const firstToward = figure.findIndex(([, what]) => what === 'toward');
	const walk = firstToward < 0 ? [] : approach(skeleton, next, figure.length - firstToward, scale);
	/** @type {DrawnNote[]} */
	const notes = [];
	let at = unit.start;
	figure.forEach(([beats, what], i) => {
		const length = beats * TICKS_PER_QUARTER;
		if (what !== 'rest') {
			const midi =
				what === 'sk'
					? skeleton
					: what === 'toward'
						? walk[i - firstToward]
						: stepFrom(skeleton, what, scale);
			notes.push({ midi, start: at, length });
		}
		at += length;
	});
	return notes;
}

/**
 * The notes walking from one skeleton note to the next, by steps of the
 * scale. A walk with a step or two to spare comes at the next note from
 * this one's side (a turn); a longer one goes on past it and comes back (a dip).
 * @param {number} from this skeleton note
 * @param {number} to the next
 * @param {number} count how many notes walk
 * @param {number[]} scale pitch classes
 * @returns {number[]}
 */
function approach(from, to, count, scale) {
	const apart = stepsBetween(from, to, scale);
	if (count <= apart + TURN_STEPS) {
		const side = to < from ? 1 : -1;
		return Array.from({ length: count }, (_, i) => stepFrom(to, side * (count - i), scale));
	}
	const way = to > from ? 1 : -1;
	const past = Math.ceil((count + 1 - apart) / 2);
	const path = [];
	let note = from;
	for (let i = 0; i < apart + past; i++) path.push((note = stepFrom(note, way, scale)));
	for (let i = 0; i < past; i++) path.push((note = stepFrom(note, -way, scale)));
	path.pop();
	return path.slice(-count);
}

/**
 * The figure with its steps round the note turned the other way (up a 3rd becomes down a 3rd),
 * for a line that would cross its neighbour going up.
 * @param {Figure} figure
 * @returns {Figure}
 */
function upsideDown(figure) {
	return figure.map(([beats, what]) => [beats, typeof what === 'number' ? -what : what]);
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
			plain.push([beats, what === 'rest' ? what : 'sk']);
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
