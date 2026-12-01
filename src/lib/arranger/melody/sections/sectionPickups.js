/**
 * A section's pickup laid over the end of whatever plays before it, and
 * lifted back out when the tune as played is written back.
 *
 * A verse's "I was…" belongs to the verse, but it's sung in the last beats
 * of the section before: after the intro once, after a chorus the next
 * time. So when the tune is put together, the last beats before each
 * section with a pickup play that pickup in every voice: notes starting
 * there make way, and a note ringing into them stops where they start. An
 * empty pickup is a rest. (The first section's pickup is the song's pickup
 * bar, before bar 1: playedTune puts it there.)
 *
 * Written back, it's the other way round: notes starting in those beats
 * are the section's pickup, and the section before gets back its own notes
 * there (and its cut note its own length), so drawing a pickup in the roll
 * never changes the section before.
 */
import { readScore } from '../roll/readScore.js';
import { isPickup, rewriteAbc } from '../roll/scoreToAbc.js';
import { barEvents, writeBar } from '../roll/writeBar.js';
import { TICKS_PER_QUARTER } from '../roll/ticks.js';
import { MELODY_VOICE, pickupBar } from './tuneBySection.js';

/**
 * @typedef {import('./tuneBySection.js').TuneBySection} TuneBySection
 * @typedef {import('./tuneBySection.js').SectionInstance} SectionInstance
 * @typedef {import('./tuneBySection.js').Fill} Fill
 * @typedef {import('../roll/editNotes.js').DrawnNote} DrawnNote
 * @typedef {import('../roll/readScore.js').Score} Score
 * @typedef {{ parse: (abc: string) => any, barCounts: number[] }} Reading
 *   parse: abcjs's reader; barCounts: each instance's bars in the chart
 * @typedef {{ source: string, from: number, to: number }} Region
 *   the beats (ticks) a later section's pickup plays in
 */

/**
 * Does any section after the first have a pickup to lay in?
 * @param {TuneBySection} tune
 * @param {SectionInstance[]} instances
 */
export function hasLaterPickups(tune, instances) {
	return instances.slice(1).some((instance) => !!tune.pickups[instance.source]?.quarters);
}

/**
 * The tune as played with every later section's pickup laid in.
 * @param {string} base the tune as played without them (playedTune)
 * @param {TuneBySection} tune
 * @param {SectionInstance[]} instances
 * @param {Fill} fill
 * @param {Reading} reading
 */
export function withPickupsLaidIn(base, tune, instances, fill, reading) {
	const parsed = reading.parse(base);
	if (!parsed) return base;
	let text = base;
	// The last voice first, so the earlier ones' places in the text still hold
	voiceIds(tune)
		.map((id, index) => ({ id, index }))
		.reverse()
		.forEach(({ id, index }) => {
			const { score } = readScore(base, parsed, index);
			let notes = score.notes;
			/** @type {{ region: Region, bar: string }[]} */
			const laid = [];
			for (const region of regionsOf(score, quartersIn(tune), instances, reading)) {
				const bar = pickupBar(tune, id, region.source, fill) ?? '';
				laid.push({ region, bar });
				const pickup = pickupNotes(bar, tune.header, reading).map((note) => ({
					...note,
					start: note.start + region.from
				}));
				notes = [...makeWay(notes, region), ...within(pickup, region)];
			}
			notes = sorted(notes);
			if (sameNotes(notes, score.notes)) return;
			text =
				laidInAsTyped(text, score, laid, notes, (abc) => readVoice(abc, reading, index)) ??
				rewriteAbc(text, score, notes);
		});
	return text;
}

/**
 * Pickups laid in as typed: each over the rest that closes the bar before
 * it (`E2 z2` and `gf` make `E2 gf`), the rest of the bar untouched. Null
 * when a bar doesn't end in a rest there, or the result doesn't play the
 * notes it should: the caller writes those bars from their notes.
 * @param {string} text
 * @param {Score} score the voice as it is in `text`
 * @param {{ region: Region, bar: string }[]} laid each pickup's beats and its bar as typed
 * @param {DrawnNote[]} expected the voice's notes with the pickups laid in
 * @param {(abc: string) => DrawnNote[] | null} notesOf the voice's notes in a text
 */
function laidInAsTyped(text, score, laid, expected, notesOf) {
	let out = text;
	for (const { region, bar } of laid.toReversed()) {
		const at = barAround(score, region.from);
		const music = bar.replace(/\|\s*$/, '').trim();
		const closing = at && CLOSING_RESTS.exec(out.slice(at.from, at.to));
		if (!at || !closing || !music) return null;
		const restAt = at.from + closing.index;
		out = out.slice(0, restAt) + music + closing[1] + out.slice(at.to);
	}
	const read = notesOf(out);
	return read && sameSound(read, expected) ? out : null;
}

/**
 * Pickups lifted out as typed: each bar before one given back the closing
 * rest it had in `base`, and the pickup's own text kept as its bar. Null
 * when the bar was changed some other way (the caller works from the notes).
 * @param {string} written
 * @param {Score} score the voice as written
 * @param {string} base
 * @param {Score} before the voice in `base`
 * @param {Region[]} regions
 * @param {DrawnNote[]} expected the voice's notes with the pickups lifted out
 * @param {(abc: string) => DrawnNote[] | null} notesOf the voice's notes in a text
 * @returns {{ text: string, bars: Map<string, string> } | null}
 */
function liftedAsTyped(written, score, base, before, regions, expected, notesOf) {
	let out = written;
	/** @type {Map<string, string>} */
	const bars = new Map();
	for (const region of regions.toReversed()) {
		const at = barAround(score, region.from);
		const was = barAround(before, region.from);
		if (!at || !was) return null;
		const own = base.slice(was.from, was.to);
		const closing = CLOSING_RESTS.exec(own);
		if (!closing) return null;
		const kept = own.slice(0, closing.index);
		const now = out.slice(at.from, at.to);
		if (!now.startsWith(kept)) return null;
		bars.set(region.source, `${now.slice(kept.length).trim()} |`);
		out = out.slice(0, at.from) + own + out.slice(at.to);
	}
	const read = notesOf(out);
	return read && sameSound(read, expected) ? { text: out, bars } : null;
}

/** The rests that close a bar, and the space after them. */
const CLOSING_RESTS = /(?:z[\d/]*\s+)*z[\d/]*(\s*)$/;

/**
 * The bar the tick is in, with where its music is in the text.
 * @param {Score} score
 * @param {number} tick
 * @returns {{ from: number, to: number } | null}
 */
function barAround(score, tick) {
	const bar = score.bars.find((each) => tick >= each.start && tick < each.start + each.length);
	return bar && bar.from !== null && bar.to !== null ? { from: bar.from, to: bar.to } : null;
}

/**
 * One voice's notes in a text (null: it can't be read).
 * @param {string} abc
 * @param {Reading} reading
 * @param {number} voice
 */
function readVoice(abc, reading, voice) {
	const parsed = reading.parse(abc);
	return parsed ? readScore(abc, parsed, voice).score.notes : null;
}

/**
 * The same notes, however they're typed (letters aside).
 * @param {DrawnNote[]} a
 * @param {DrawnNote[]} b
 */
function sameSound(a, b) {
	const plain = (/** @type {DrawnNote[]} */ notes) =>
		JSON.stringify(sorted(notes).map(({ midi, start, length }) => ({ midi, start, length })));
	return plain(a) === plain(b);
}

/**
 * The tune as played, written back with its later pickups lifted out:
 * each pickup's notes as a bar, and the text with the section before
 * given back its own notes in those beats (from `base`).
 * @param {string} written
 * @param {string} base the tune as played before (playedTune, nothing laid in)
 * @param {TuneBySection} tune
 * @param {SectionInstance[]} instances
 * @param {Reading} reading
 * @returns {{ text: string, lifted: import('./tuneBySection.js').PickupBars } | null}
 *   null when it can't be read (bars added or taken away)
 */
export function withPickupsLifted(written, base, tune, instances, reading) {
	const writtenTune = reading.parse(written);
	const baseTune = reading.parse(base);
	if (!writtenTune || !baseTune) return null;
	/** @type {import('./tuneBySection.js').PickupBars} */
	const lifted = {};
	let text = written;
	const ids = voiceIds(tune);
	for (let index = ids.length - 1; index >= 0; index--) {
		const { score } = readScore(written, writtenTune, index);
		const { score: before } = readScore(base, baseTune, index);
		if (score.bars.length !== before.bars.length) return null;
		let notes = score.notes;
		const regions = regionsOf(score, quartersIn(tune), instances, reading);
		/** @type {Map<string, string>} each pickup's notes written as a bar */
		const fresh = new Map();
		for (const region of regions) {
			if (!fresh.has(region.source))
				fresh.set(region.source, barOf(within(notes, region), region, score));
			const own = before.notes.filter(
				(note) => note.start >= region.from && note.start < region.to
			);
			notes = [...restoreCut(makeWay(notes, region), before.notes, region), ...own];
		}
		notes = sorted(notes);
		const typed = sameSound(notes, score.notes)
			? null
			: liftedAsTyped(text, score, base, before, regions, notes, (abc) =>
					readVoice(abc, reading, index)
				);
		for (const [source, bar] of fresh) {
			(lifted[source] ??= {})[ids[index]] ??= typed?.bars.get(source) ?? bar;
		}
		if (typed) text = typed.text;
		else if (!sameNotes(notes, score.notes)) text = rewriteAbc(text, score, notes);
	}
	return { text, lifted };
}

/**
 * A tune written straight through (a transcription's) with each later
 * section's pickup cut out of the section before: its notes in those beats
 * become the pickup's bar, and the section before rests there.
 * @param {string} abc
 * @param {string[]} ids its voices, in order
 * @param {Record<string, number>} pickupQuarters each section's pickup length, by name
 * @param {SectionInstance[]} instances
 * @param {Reading} reading
 * @returns {{ text: string, lifted: import('./tuneBySection.js').PickupBars } | null}
 */
export function withPickupsCutOut(abc, ids, pickupQuarters, instances, reading) {
	const parsed = reading.parse(abc);
	if (!parsed) return null;
	/** @type {import('./tuneBySection.js').PickupBars} */
	const lifted = {};
	let text = abc;
	for (let index = ids.length - 1; index >= 0; index--) {
		const { score } = readScore(abc, parsed, index);
		let notes = score.notes;
		for (const region of regionsOf(
			score,
			(source) => pickupQuarters[source] ?? 0,
			instances,
			reading
		)) {
			(lifted[region.source] ??= {})[ids[index]] ??= barOf(within(notes, region), region, score);
			notes = makeWay(notes, region);
		}
		notes = sorted(notes);
		if (!sameNotes(notes, score.notes)) text = rewriteAbc(text, score, notes);
	}
	return { text, lifted };
}

/** @param {TuneBySection} tune */
function quartersIn(tune) {
	return (/** @type {string} */ source) => tune.pickups[source]?.quarters ?? 0;
}

/**
 * The beats each later section's pickup plays in.
 * @param {Score} score a voice of the tune as played
 * @param {(source: string) => number} quartersOf each section's pickup length
 * @param {SectionInstance[]} instances
 * @param {Reading} reading
 * @returns {Region[]}
 */
function regionsOf(score, quartersOf, instances, reading) {
	const lead = score.bars.length > 0 && isPickup(score, 0) ? 1 : 0;
	/** @type {Region[]} */
	const regions = [];
	let bar = lead;
	instances.forEach(({ source }, index) => {
		const start = score.bars[bar]?.start;
		bar += reading.barCounts[index] ?? 0;
		const quarters = quartersOf(source);
		if (index === 0 || !quarters || start === undefined) return;
		const from = Math.max(0, start - quarters * TICKS_PER_QUARTER);
		regions.push({ source, from, to: start });
	});
	return regions;
}

/**
 * Notes making way for a pickup: those starting in its beats go, and one
 * ringing into them stops where they start.
 * @param {DrawnNote[]} notes
 * @param {Region} region
 */
function makeWay(notes, region) {
	return notes
		.filter((note) => note.start < region.from || note.start >= region.to)
		.map((note) =>
			note.start < region.from && note.start + note.length > region.from
				? { ...note, length: region.from - note.start }
				: note
		);
}

/**
 * A note cut short by a pickup given back its own length, from before.
 * @param {DrawnNote[]} notes
 * @param {DrawnNote[]} before
 * @param {Region} region
 */
function restoreCut(notes, before, region) {
	return notes.map((note) => {
		if (note.start + note.length !== region.from) return note;
		const own = before.find((each) => each.start === note.start && each.midi === note.midi);
		return own && own.length > note.length ? { ...note, length: own.length } : note;
	});
}

/**
 * Notes starting in a pickup's beats, cut at its end.
 * @param {DrawnNote[]} notes
 * @param {Region} region
 */
function within(notes, region) {
	return notes
		.filter((note) => note.start >= region.from && note.start < region.to)
		.map((note) => ({ ...note, length: Math.min(note.length, region.to - note.start) }));
}

/**
 * A pickup's notes written as its bar.
 * @param {DrawnNote[]} notes in the region
 * @param {Region} region
 * @param {Score} score the voice they're from (its key, unit and time)
 */
function barOf(notes, region, score) {
	const source = score.bars.find((bar) => bar.start <= region.from);
	const meter = source?.meter ?? { num: 4, den: 4 };
	const bar = { start: region.from, length: region.to - region.from, meter, from: null, to: null };
	return `${writeBar(bar, barEvents(bar, notes, []), {
		key: source?.key ?? score.key,
		unit: score.unit,
		pickup: true
	})} |`;
}

/**
 * A pickup bar's notes, timed from its start.
 * @param {string} bar
 * @param {string} header the tune's header (for its key and note length)
 * @param {Reading} reading
 * @returns {DrawnNote[]}
 */
function pickupNotes(bar, header, reading) {
	if (!bar.trim()) return [];
	const abc = `${header.trimEnd()}\n${bar}\n`;
	const parsed = reading.parse(abc);
	return parsed ? readScore(abc, parsed, 0).score.notes : [];
}

/** @param {TuneBySection} tune */
function voiceIds(tune) {
	return [MELODY_VOICE, ...tune.voices.map((voice) => voice.id)];
}

/** @param {DrawnNote[]} notes */
function sorted(notes) {
	return notes.toSorted((a, b) => a.start - b.start || a.midi - b.midi);
}

/**
 * @param {DrawnNote[]} a
 * @param {DrawnNote[]} b
 */
function sameNotes(a, b) {
	return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
}
