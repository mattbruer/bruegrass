/**
 * After a lead (the melody, or a part you added) changes, the lines
 * generated from it follow only where it changed: those bars are written
 * fresh (harmony/generatedParts.js), unless you've locked them; every other
 * bar stays as it is. A generated line is written from its lead's own text,
 * so its bars line up with the lead's one for one.
 */
import { generatedParts, withPartsWritten } from '../harmony/generatedParts.js';
import { voiceChannels } from '../harmony/partChannels.js';
import { readScore } from './readScore.js';
import { changedBars } from './scoreToAbc.js';
import { counterPart } from '../counterpoint/counterParts.js';
import { keptBars, withBarsKept } from '../harmony/keptBars.js';

/**
 * @param {string} abc the lead already changed, its lines not yet
 * @param {(abc: string) => any} parse abcjs parseOnly, first tune
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 * @param {string} lead the voice that changed
 * @param {Iterable<number>} bars the lead's changed bars
 */
export function withFreshHarmonyBars(abc, parse, chordAt, lead, bars) {
	const parts = generatedParts(abc).filter((part) => part.lead === lead);
	const changed = new Set(bars);
	if (parts.length === 0 || changed.size === 0) return abc;
	const tune = parse(abc);
	if (!tune) return abc;
	const fresh = withPartsWritten(abc, tune, chordAt, parts);
	return withPartBars(
		abc,
		fresh,
		parse,
		parts.map((part) => part.id),
		changed
	);
}

/**
 * After the ABC is typed: every generated line written again in the bars
 * where its lead changed (all its bars when the lead's bars were added or
 * taken away), as after an edit in the piano roll.
 * @param {string} before the ABC before the typing
 * @param {string} after the ABC as typed
 * @param {(abc: string) => any} parse abcjs parseOnly, first tune
 * @param {import('../harmony/writeHarmonies.js').ChordAt} chordAt
 */
export function withLinesFollowingTyping(before, after, parse, chordAt) {
	const oldTune = parse(before);
	const newTune = parse(after);
	if (!oldTune || !newTune) return after;
	const leads = new Set(generatedParts(after).map((part) => part.lead));
	let text = after;
	for (const lead of leads) {
		const oldVoice = voiceChannels(oldTune).indexOf(lead);
		const newVoice = voiceChannels(newTune).indexOf(lead);
		if (oldVoice < 0 || newVoice < 0) continue;
		const old = readScore(before, oldTune, oldVoice).score;
		const now = readScore(after, newTune, newVoice).score;
		const bars =
			old.bars.length === now.bars.length
				? changedBars(old, now.notes)
				: now.bars.map((_, index) => index);
		text = withFreshHarmonyBars(text, parse, chordAt, lead, bars);
	}
	return text;
}

/**
 * Lines written again whole (a style tried), with the bars you'd
 * locked put back as they were, still locked.
 * @param {string} fresh the ABC with the lines rewritten
 * @param {string} old the ABC before
 * @param {(abc: string) => any} parse
 * @param {string[]} partIds the lines rewritten
 */
export function withKeptBarsFrom(fresh, old, parse, partIds) {
	const oldTune = parse(old);
	if (!oldTune) return fresh;
	const channels = voiceChannels(oldTune);
	return partIds.reduce((text, id) => {
		const voice = channels.indexOf(id);
		if (voice < 1) return text;
		const kept = keptBars(old, readScore(old, oldTune, voice).score.bars);
		if (kept.size === 0) return text;
		const withNotes = withPartBars(text, old, parse, [id], kept);
		const tune = parse(withNotes);
		const at = tune ? voiceChannels(tune).indexOf(id) : -1;
		if (at < 1) return withNotes;
		return withBarsKept(withNotes, readScore(withNotes, tune, at).score.bars, kept, true);
	}, fresh);
}

/**
 * The ABC with some bars of some parts taken from another version of it
 * (the same leads, the parts written differently); bars you've locked
 * (harmony/keptBars.js) stay as they are. A counter-line takes every bar,
 * not only these: it's planned over whole phrases, so a bar written alone
 * would walk towards a note that's no longer there.
 * @param {string} abc
 * @param {string} source
 * @param {(abc: string) => any} parse
 * @param {string[]} partIds
 * @param {Iterable<number>} bars
 */
export function withPartBars(abc, source, parse, partIds, bars) {
	const tune = parse(abc);
	const sourceTune = parse(source);
	if (!tune || !sourceTune) return abc;

	const sourceVoices = voiceChannels(sourceTune);
	const lines = generatedParts(abc);
	const isCounterLine = (/** @type {string} */ id) =>
		counterPart(lines.find((line) => line.id === id)?.sings ?? '') !== null;
	/** @type {{ from: number, to: number, text: string }[]} */
	const swaps = [];
	voiceChannels(tune).forEach((id, voice) => {
		const sourceVoice = sourceVoices.indexOf(id);
		if (voice === 0 || sourceVoice < 1 || !partIds.includes(id)) return;
		const oldBars = readScore(abc, tune, voice).score.bars;
		const newBars = readScore(source, sourceTune, sourceVoice).score.bars;
		if (oldBars.length !== newBars.length) return; // out of shape: leave it be
		const kept = keptBars(abc, oldBars);
		for (const index of isCounterLine(id) ? oldBars.keys() : bars) {
			if (kept.has(index)) continue;
			const old = oldBars[index];
			const neu = newBars[index];
			if (old?.from == null || old.to == null || neu?.from == null || neu.to == null) continue;
			swaps.push({ from: old.from, to: old.to, text: source.slice(neu.from, neu.to) });
		}
	});

	let text = abc;
	for (const swap of swaps.sort((a, b) => b.from - a.from)) {
		text = text.slice(0, swap.from) + swap.text + text.slice(swap.to);
	}
	return text;
}
