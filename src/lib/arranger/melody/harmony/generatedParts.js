/**
 * Generated parts: lines written for you from another lane of the tune
 * (the lead: the melody, or a part you added) and the band's chords, each
 * singing a harmony part (harmonyParts.js) in a style (harmonyStyles.js).
 *
 * Each is an added part (extraParts.js: a voice of the tune's ABC with its
 * own lane and mixer channel) whose V: line says what it's written from, so
 * the ABC is the one place that's kept, by section too:
 *
 *   V:part-3 name="P3" % harmony from=melody sings=tenor style=stack
 *
 * A counter-line also says how busy it is:
 *
 *   V:part-1 name="P1" % harmony from=melody sings=counter-below style=chords busy=1
 *
 * Whether they're all bluesy is one switch for the tune (blues/bluesyTune.js).
 *
 * A lead with an embellished line (devices/embellish.js) is heard that way:
 * its other lines are written from the embellished line, so they're written
 * after it, and again whenever it changes.
 *
 * A generated part follows its lead and the chords (written again in the
 * bars they change: freshHarmonyBars.js, harmonyFollowsChords.js), so it
 * isn't edited by hand; copied to a lane of its own, it's yours to change.
 * Later, the same line could carry what you've shaped by hand, for the app
 * to write around (the user's aim: a writing partner, never a fight).
 */
import { EXTRA_PARTS, isExtraPart, withLeadVoice, withoutExtraPart } from '../extraParts.js';
import { harmonyMusic } from './writeHarmonies.js';
import { voiceBlocks } from './voiceText.js';
import { counterPart } from '../counterpoint/counterParts.js';
import { counterMusic } from '../counterpoint/writeCounterLine.js';
import { PAD_STYLES, padPart } from '../pad/padParts.js';
import { padMusic } from '../pad/writePad.js';
import { EMBELLISHED, devicePart } from '../devices/deviceParts.js';
import { deviceMusic } from '../devices/writeDevice.js';
import { bluesyChordAt } from '../blues/bluesyChords.js';
import { isBluesy } from '../blues/bluesyTune.js';
import { readLeadLane } from './lineFromLead.js';

const MARK = /%\s*harmony\s+from=(\S+)\s+sings=(\S+)\s+style=(\S+)(?:\s+busy=(\d+))?/;
/** A new line's style, until you pick another. */
export const FIRST_STYLE = 'stack';
/** A new counter-line's. */
const FIRST_COUNTER_STYLE = 'chords';

/**
 * @typedef {import('./writeHarmonies.js').HarmonyOf & { id: string }} Generated
 *   id: its voice and channel (an added part's)
 * @typedef {import('./writeHarmonies.js').ChordAt} ChordAt
 */

/**
 * The tune's generated parts, in order.
 * @param {string} abc
 * @returns {Generated[]}
 */
export function generatedParts(abc) {
	/** @type {Generated[]} */
	const found = [];
	for (const block of voiceBlocks(abc)) {
		const mark = MARK.exec(block.line);
		if (!mark || !isExtraPart(block.id) || found.some((each) => each.id === block.id)) continue;
		found.push({
			id: block.id,
			lead: mark[1],
			sings: mark[2],
			style: mark[3],
			...(mark[4] && { busy: Number(mark[4]) })
		});
	}
	return found;
}

/**
 * Have exactly these harmony parts written from one lead: one it has
 * already stays as it is, a new
 * one goes in the next free added part, one not asked for goes.
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {ChordAt} chordAt
 * @param {string} lead
 * @param {string[]} sings harmony part ids
 * @param {(abc: string) => any} parse abcjs parseOnly, first tune
 * @returns {{ abc: string, added: Generated[], removed: string[], problem: string }}
 */
export function withLeadHarmonies(abc, tune, chordAt, lead, sings, parse) {
	const all = generatedParts(abc);
	const own = all.filter((part) => part.lead === lead);
	const removed = own.filter((part) => !sings.includes(part.sings)).map((part) => part.id);
	const kept = own.filter((part) => sings.includes(part.sings));
	const free = EXTRA_PARTS.filter(
		(part) => !voiceBlocks(abc).some((block) => block.id === part.id)
	);
	const wanted = sings.filter((each) => !kept.some((part) => part.sings === each));
	if (wanted.length > free.length) {
		return { abc, added: [], removed: [], problem: 'There’s no room for more lanes.' };
	}
	const keptPad = kept.find((part) => padPart(part.sings));
	/** @type {Generated[]} */
	const added = wanted.map((each, i) => ({
		id: free[i].id,
		lead,
		sings: each,
		style: counterPart(each)
			? FIRST_COUNTER_STYLE
			: padPart(each)
				? (keptPad?.style ?? PAD_STYLES[0].id)
				: (devicePart(each)?.styles[0].id ?? FIRST_STYLE),
		...(padPart(each) && keptPad?.busy && { busy: keptPad.busy })
	}));
	const alongside = [...kept, ...added];
	const music = new Map(
		added.map((part) => [part.id, lineMusic(abc, tune, chordAt, part, alongside)])
	);
	if ([...music.values()].some((each) => each === null)) {
		return { abc, added: [], removed: [], problem: 'That lane has no notes to harmonise yet.' };
	}

	let text = abc;
	for (const id of removed) text = withoutExtraPart(text, id);
	if (added.length > 0) {
		const blocks = added.map((part) => `${generatedLine(part)}\n${music.get(part.id)}`);
		text = `${withLeadVoice(text).trimEnd()}\n${blocks.join('\n')}\n`;
	}
	const goneSings = own.filter((part) => removed.includes(part.id)).map((part) => part.sings);
	if ([...added.map((part) => part.sings), ...goneSings].includes(EMBELLISHED)) {
		text = withLeadLinesAgain(text, chordAt, lead, parse);
	}
	return { abc: text, added, removed, problem: '' };
}

/**
 * The ABC with these generated parts written again whole, from their leads
 * as they are now (`style` given: in that style from now on).
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {ChordAt} chordAt
 * @param {Generated[]} asked
 * @param {(abc: string) => any} parse abcjs parseOnly, first tune
 */
export function withPartsWritten(abc, tune, chordAt, asked, parse) {
	const all = generatedParts(abc);
	const parts = withFollowers(withPadSiblings(asked, all), all);
	const embellished = parts.filter((part) => part.sings === EMBELLISHED);
	const others = parts.filter((part) => part.sings !== EMBELLISHED);
	if (embellished.length === 0) return written(abc, tune, chordAt, others, all);
	const first = written(abc, tune, chordAt, embellished, all);
	const firstTune = parse(first);
	return firstTune ? written(first, firstTune, chordAt, others, all) : first;
}

/**
 * Every line from a lead but its embellished one written again (it came or went).
 * @param {string} abc
 * @param {ChordAt} chordAt
 * @param {string} lead
 * @param {(abc: string) => any} parse
 */
function withLeadLinesAgain(abc, chordAt, lead, parse) {
	const others = generatedParts(abc).filter(
		(part) => part.lead === lead && part.sings !== EMBELLISHED
	);
	const tune = others.length > 0 ? parse(abc) : null;
	return tune ? written(abc, tune, chordAt, others, generatedParts(abc)) : abc;
}

/**
 * An embellished line written again takes the lines heard from it along.
 * @param {Generated[]} parts
 * @param {Generated[]} all the tune's generated parts
 */
function withFollowers(parts, all) {
	const leads = parts.filter((part) => part.sings === EMBELLISHED).map((part) => part.lead);
	const followers = all.filter(
		(each) => leads.includes(each.lead) && !parts.some((part) => part.id === each.id)
	);
	return [...parts, ...followers];
}

/**
 * These parts' music worked out from one version of the ABC, then written in.
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune parsed from this ABC
 * @param {ChordAt} chordAt
 * @param {Generated[]} parts
 * @param {Generated[]} all the tune's generated parts
 */
function written(abc, tune, chordAt, parts, all) {
	const music = new Map(
		parts.map((part) => {
			const alongside = all
				.filter((each) => each.lead === part.lead)
				.map((each) => parts.find((asked) => asked.id === each.id) ?? each);
			return [part.id, lineMusic(abc, tune, chordAt, part, alongside)];
		})
	);
	return withParts(abc, parts, music);
}

/**
 * A pad has one style and rhythm for all its voices: asking for one voice's
 * takes its sisters along.
 * @param {Generated[]} parts
 * @param {Generated[]} all the tune's generated parts
 */
function withPadSiblings(parts, all) {
	const siblings = all
		.filter((each) => padPart(each.sings) && !parts.some((part) => part.id === each.id))
		.map((each) => {
			const same = parts.find((part) => padPart(part.sings) && part.lead === each.lead);
			return same ? { ...each, style: same.style, busy: same.busy } : null;
		});
	return [...parts, ...siblings.filter((each) => each !== null)];
}

/**
 * A generated line's music: a harmony line, a counter-line, or a pad's voice.
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune
 * @param {ChordAt} chordAt
 * @param {import('./writeHarmonies.js').HarmonyOf} part
 * @param {import('./writeHarmonies.js').HarmonyOf[]} alongside the parts written from the same lead
 */
function lineMusic(abc, tune, bandChordAt, asked, alongside) {
	const blues = isBluesy(abc);
	const lead =
		asked.sings === EMBELLISHED ? asked.lead : (embellishedLine(abc, asked.lead) ?? asked.lead);
	const part = { ...asked, lead, blues };
	const chordAt = blues ? chordsHeardBluesy(abc, tune, bandChordAt, part.lead) : bandChordAt;
	if (counterPart(part.sings)) return counterMusic(abc, tune, chordAt, part, alongside);
	if (padPart(part.sings)) return padMusic(abc, tune, chordAt, part, alongside);
	if (devicePart(part.sings)) return deviceMusic(abc, tune, chordAt, part);
	return harmonyMusic(abc, tune, chordAt, part);
}

/**
 * The band's chords as a bluesy line hears them, its lead's melody winning (melody/blues/).
 * @param {string} abc
 * @param {import('abcjs').TuneObject} tune
 * @param {ChordAt} chordAt
 * @param {string} lead
 */
function chordsHeardBluesy(abc, tune, chordAt, lead) {
	const lane = readLeadLane(abc, tune, chordAt, lead);
	return lane ? bluesyChordAt(chordAt, lane.lead) : chordAt;
}

/**
 * The lead's embellished line, if it has one: what its other lines are written from.
 * @param {string} abc
 * @param {string} lead
 * @returns {string | null}
 */
function embellishedLine(abc, lead) {
	return (
		generatedParts(abc).find((part) => part.lead === lead && part.sings === EMBELLISHED)?.id ?? null
	);
}

/**
 * Is this line written again whole when it follows its lead: one written
 * whole, or one heard from an embellished line (whose figures reach across bars)?
 * @param {Generated[]} lines generatedParts of the tune
 * @param {string} id
 */
export function followsWhole(lines, id) {
	const line = lines.find((each) => each.id === id);
	if (!line) return false;
	const fromEmbellished = lines.some(
		(each) => each.lead === line.lead && each.sings === EMBELLISHED
	);
	return writtenWhole(line.sings) || fromEmbellished;
}

/**
 * Is this line written whole from its lead (a counter-line or a pad), not
 * bar by bar like a harmony line?
 * @param {string} sings
 */
export function writtenWhole(sings) {
	return counterPart(sings) !== null || padPart(sings) !== null || devicePart(sings) !== null;
}

/**
 * The ABC without the parts generated from a lead (a lane that's going).
 * @param {string} abc
 * @param {string} lead
 */
export function withoutPartsFrom(abc, lead) {
	return generatedParts(abc)
		.filter((part) => part.lead === lead)
		.reduce((text, part) => withoutExtraPart(text, part.id), abc);
}

/**
 * Is this voice a generated part?
 * @param {Generated[]} generated generatedParts of the tune
 * @param {string} id
 */
export function isGenerated(generated, id) {
	return generated.some((part) => part.id === id);
}

/**
 * The ABC with these parts' V: lines and music replaced (music worked out
 * beforehand, all from the same ABC, so writing one doesn't move another's lead).
 * @param {string} abc
 * @param {Generated[]} parts
 * @param {Map<string, string | null>} music
 */
function withParts(abc, parts, music) {
	const blocks = voiceBlocks(abc);
	const edits = parts.flatMap((part) => {
		const block = blocks.find((each) => each.id === part.id);
		const written = music.get(part.id);
		return block && written != null
			? [{ from: block.from, to: block.to, text: `${generatedLine(part)}\n${written}\n` }]
			: [];
	});
	let text = abc;
	for (const edit of edits.sort((a, b) => b.from - a.from)) {
		text = text.slice(0, edit.from) + edit.text + text.slice(edit.to);
	}
	return text;
}

/** @param {Generated} part */
function generatedLine({ id, lead, sings, style, busy }) {
	const label = EXTRA_PARTS.find((part) => part.id === id)?.label ?? id;
	const rhythm = busy ? ` busy=${busy}` : '';
	return `V:${id} name="${label}" % harmony from=${lead} sings=${sings} style=${style}${rhythm}`;
}
