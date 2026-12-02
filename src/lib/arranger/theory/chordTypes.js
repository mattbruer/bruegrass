/**
 * The basic kinds of chord, as plain data: its suffix in a chord
 * name, its notes as degrees above the root, and whether it's everyday
 * bluegrass or a jazzier colour. Any of them can take written tensions on
 * top (chordTypeOf builds "7(b9 13)" from "7"). A new kind of chord is one entry; the
 * guitar's shapes (instruments/guitarVoicing.js), the chord suggestions
 * (chordsThatFit.js) and the chord scales (chordScaleFor.js) all read it.
 *
 * `avoid`: a note that clashes with the chord even as a tension (a sus
 * chord's 3rd, which fights its 4th). `scale`: a dominant whose symbol names
 * its scale (7alt: altered), from the book's p. 19 table.
 */
import { readDegrees } from './degreeLabels.js';

/**
 * @typedef {{
 *   suffix: string, aliases: string[], name: string, tones: string,
 *   bluegrass: boolean, avoid?: string, scale?: string
 * }} ChordType
 */

export const CHORD_TYPES = Object.freeze([
	{ suffix: '', aliases: [], name: 'major', tones: '1 3 5', bluegrass: true },
	{ suffix: 'm', aliases: ['min', '-'], name: 'minor', tones: '1 b3 5', bluegrass: true },
	{ suffix: '5', aliases: [], name: 'no third', tones: '1 5', bluegrass: true },
	{ suffix: '7', aliases: [], name: 'seventh', tones: '1 3 5 b7', bluegrass: true },
	{ suffix: 'dim', aliases: ['°', 'o'], name: 'diminished', tones: '1 b3 b5', bluegrass: false },
	{ suffix: 'aug', aliases: ['+'], name: 'augmented', tones: '1 3 #5', bluegrass: false },
	{ suffix: '6', aliases: [], name: 'sixth', tones: '1 3 5 6', bluegrass: false },
	{ suffix: 'm6', aliases: ['-6'], name: 'minor sixth', tones: '1 b3 5 6', bluegrass: false },
	{
		suffix: 'maj7',
		aliases: ['M7', 'Δ'],
		name: 'major seventh',
		tones: '1 3 5 7',
		bluegrass: false
	},
	{
		suffix: 'm7',
		aliases: ['-7', 'min7'],
		name: 'minor seventh',
		tones: '1 b3 5 b7',
		bluegrass: false
	},
	{
		suffix: 'mmaj7',
		aliases: ['m(maj7)', '-maj7', '-(maj7)', 'mM7', '-M7', 'm(M7)', '-(M7)'],
		name: 'minor major seventh',
		tones: '1 b3 5 7',
		bluegrass: false
	},
	{
		suffix: 'm7b5',
		aliases: ['ø', 'ø7', '-7b5', 'm7(b5)', '-7(b5)'],
		name: 'half-diminished',
		tones: '1 b3 b5 b7',
		bluegrass: false
	},
	{
		suffix: 'dim7',
		aliases: ['°7', 'o7'],
		name: 'diminished seventh',
		tones: '1 b3 b5 bb7',
		bluegrass: false
	},
	{
		suffix: 'sus4',
		aliases: ['sus'],
		name: 'suspended fourth',
		tones: '1 4 5',
		bluegrass: false,
		avoid: '3'
	},
	{ suffix: 'sus2', aliases: [], name: 'suspended second', tones: '1 2 5', bluegrass: false },
	{
		suffix: '7sus4',
		aliases: ['7sus'],
		name: 'seventh, suspended fourth',
		tones: '1 4 5 b7',
		bluegrass: false,
		avoid: '3'
	},
	{ suffix: 'add9', aliases: [], name: 'added ninth', tones: '1 3 5 9', bluegrass: false },
	{ suffix: '9', aliases: [], name: 'ninth', tones: '1 3 5 b7 9', bluegrass: false },
	{ suffix: 'm9', aliases: ['-9'], name: 'minor ninth', tones: '1 b3 5 b7 9', bluegrass: false },
	/* Extended and altered: jazz harmony (the dominant's are the book's p. 19 table) */
	{
		suffix: 'maj9',
		aliases: ['M9', 'Δ9'],
		name: 'major ninth',
		tones: '1 3 5 7 9',
		bluegrass: false
	},
	{
		suffix: 'maj7#11',
		aliases: ['M7#11', 'Δ#11', 'maj7(#11)'],
		name: 'major seventh, sharp eleventh',
		tones: '1 3 5 7 #11',
		bluegrass: false
	},
	{
		suffix: 'maj13',
		aliases: ['M13', 'Δ13'],
		name: 'major thirteenth',
		tones: '1 3 5 7 9 13',
		bluegrass: false
	},
	{
		suffix: '69',
		aliases: ['6add9', '6(9)'],
		name: 'six-nine',
		tones: '1 3 5 6 9',
		bluegrass: false
	},
	{
		suffix: 'm69',
		aliases: ['-69', 'm6add9'],
		name: 'minor six-nine',
		tones: '1 b3 5 6 9',
		bluegrass: false
	},
	{
		suffix: 'm11',
		aliases: ['-11', 'min11'],
		name: 'minor eleventh',
		tones: '1 b3 5 b7 9 11',
		bluegrass: false
	},
	{ suffix: '13', aliases: [], name: 'thirteenth', tones: '1 3 5 b7 9 13', bluegrass: false },
	{
		suffix: '7b9',
		aliases: ['7(b9)'],
		name: 'seventh, flat nine',
		tones: '1 3 5 b7 b9',
		bluegrass: false
	},
	{
		suffix: '7#9',
		aliases: ['7(#9)'],
		name: 'seventh, sharp nine',
		tones: '1 3 5 b7 #9',
		bluegrass: false
	},
	{
		suffix: '7#11',
		aliases: ['7(#11)'],
		name: 'seventh, sharp eleven',
		tones: '1 3 5 b7 #11',
		bluegrass: false
	},
	{
		suffix: '7b13',
		aliases: ['7(b13)'],
		name: 'seventh, flat thirteen',
		tones: '1 3 5 b7 b13',
		bluegrass: false
	},
	{
		suffix: '13b9',
		aliases: ['13(b9)'],
		name: 'thirteenth, flat nine',
		tones: '1 3 5 b7 b9 13',
		bluegrass: false
	},
	{
		suffix: '7b5',
		aliases: ['7(b5)'],
		name: 'seventh, flat five',
		tones: '1 3 b5 b7',
		bluegrass: false
	},
	{
		suffix: '7#5',
		aliases: ['+7', 'aug7', '7(#5)'],
		name: 'augmented seventh',
		tones: '1 3 #5 b7',
		bluegrass: false,
		scale: 'whole tone'
	},
	{
		suffix: '7alt',
		aliases: ['alt'],
		name: 'altered',
		tones: '1 3 b7 #9 b13',
		bluegrass: false,
		scale: 'altered'
	},
	{
		suffix: '9sus4',
		aliases: ['9sus', '11'],
		name: 'ninth, suspended fourth',
		tones: '1 4 5 b7 9',
		bluegrass: false,
		avoid: '3'
	}
]);

/**
 * The chord's notes as semitones above its root.
 * @param {ChordType} type
 */
export function toneSemitones(type) {
	return readDegrees(type.tones).map((degree) => degree.semitones);
}

/**
 * The type a chord name's suffix names, or null. A suffix can be any listed
 * type followed by any tensions, bracketed or not: "7(b9 13)", "7(b9,13)",
 * "7b9b13", "maj7(#11)", "m7(11)".
 * @param {string} suffix what follows the root, e.g. "m7", "°7", "" (a variant after ":" left off)
 */
export function chordTypeOf(suffix) {
	return listedType(suffix) ?? withTensions(suffix);
}

/** @param {string} suffix */
function listedType(suffix) {
	return (
		CHORD_TYPES.find((type) => type.suffix === suffix || type.aliases.includes(suffix)) ?? null
	);
}

/** A tension or altered 5th as written in a chord symbol: "b9", "#11", "13", "add9", "b5" */
const TENSION = /^(add)?([#b]?(?:9|11|13)|[#b]5)/;
/** A written tension replaces the base chord's note of the same kind (♭9 replaces 9) */
const SAME_KIND = { 2: 9, 4: 11, 6: 13, 9: 9, 11: 11, 13: 13, 5: 5 };

/** @type {Map<string, ChordType | null>} built once per suffix, so a type is always the same object */
const built = new Map();

/** @param {string} suffix */
function withTensions(suffix) {
	if (!built.has(suffix)) built.set(suffix, buildType(suffix));
	return built.get(suffix) ?? null;
}

/**
 * The longest listed type the suffix starts with, plus the tensions after it.
 * @param {string} suffix
 * @returns {ChordType | null}
 */
function buildType(suffix) {
	for (const written of baseNamesLongestFirst()) {
		if (!suffix.startsWith(written)) continue;
		const tensions = readTensions(suffix.slice(written.length));
		if (!tensions || tensions.length === 0) continue;
		const base = /** @type {ChordType} */ (listedType(written));
		const { degrees, added, sus } = readOnChord(base.tones, tensions);
		const tones = addTensions(degrees, added);
		const avoid = sus ? '3' : base.avoid;
		return (
			sameNotes(tones) ?? {
				suffix: `${base.suffix}(${tensions.join(' ')})`,
				aliases: [],
				name: `${base.name}, with ${added.map((note) => (note === '4' ? 'sus4' : note)).join(', ')}`,
				tones,
				bluegrass: false,
				...(avoid && { avoid })
			}
		);
	}
	return null;
}

/** @type {string[] | null} */
let baseNames = null;
function baseNamesLongestFirst() {
	baseNames ??= CHORD_TYPES.flatMap((type) => [type.suffix, ...type.aliases]).sort(
		(a, b) => b.length - a.length
	);
	return baseNames;
}

/**
 * The tensions in what follows a chord's base, or null if anything else is there.
 * Outside brackets a plain 9, 11 or 13 needs "add": straight after a chord
 * it names a stacked chord (C13 has a 7th), a listed type of its own.
 * @param {string} text e.g. "(b9 13)", "b9b13", "(#11)", "add9"
 */
function readTensions(text) {
	const tensions = [];
	let inBrackets = false;
	let rest = text;
	while (rest) {
		if ('()'.includes(rest[0])) inBrackets = rest[0] === '(';
		if (' ,()'.includes(rest[0])) {
			rest = rest.slice(1);
			continue;
		}
		const match = rest.match(TENSION);
		const plain = match && !match[1] && /^\d/.test(match[2]);
		if (!match || (plain && !inBrackets)) return null;
		tensions.push(match[2]);
		rest = rest.slice(match[0].length);
	}
	return tensions;
}

/**
 * What written tensions mean on this chord. An 11 on a chord with a major
 * 3rd is a sus4: it takes the 3rd's place (C7(11) is C7sus4). A 13 on a
 * chord with no 7th is a 6 (G with an E is G6, not G13).
 * @param {string} tones the base chord's degrees, e.g. "1 3 5 b7"
 * @param {string[]} tensions as written, e.g. ["11"]
 */
function readOnChord(tones, tensions) {
	const degrees = tones.split(' ');
	const hasSeventh = degrees.some((degree) => ['b7', '7', 'bb7'].includes(degree));
	const sus = degrees.includes('3') && tensions.includes('11');
	const added = tensions.map((note) => {
		if (sus && note === '11') return '4';
		if (!hasSeventh && note === '13') return '6';
		return note;
	});
	return {
		degrees: (sus ? degrees.filter((degree) => degree !== '3') : degrees).join(' '),
		added,
		sus
	};
}

/**
 * @param {string} tones the base chord's degrees, e.g. "1 3 5 b7 9"
 * @param {string[]} tensions e.g. ["b9", "13"]
 */
function addTensions(tones, tensions) {
	const kindOf = (/** @type {string} */ degree) =>
		SAME_KIND[/** @type {keyof SAME_KIND} */ (Number(degree.replace(/[#b]/g, '')))];
	const replaced = new Set(tensions.map(kindOf));
	const kept = tones.split(' ').filter((degree) => !replaced.has(kindOf(degree)));
	return [...kept, ...tensions].join(' ');
}

/**
 * The listed type with exactly these notes, so "7(b9)" and "7b9" are one chord.
 * @param {string} tones
 */
function sameNotes(tones) {
	const notes = (/** @type {string} */ degrees) =>
		readDegrees(degrees)
			.map((degree) => degree.semitones)
			.sort((a, b) => a - b)
			.join();
	return CHORD_TYPES.find((type) => notes(type.tones) === notes(tones)) ?? null;
}

const NOTE_PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/**
 * A minor 3rd and no major 3rd. A ♯9 is the same pitch as a minor 3rd, so
 * it's only a minor chord when there's no major 3rd beside it (G7♯9 is a dominant).
 * @param {ChordType} type
 */
export function isMinorType(type) {
	const tones = toneSemitones(type);
	return tones.includes(3) && !tones.includes(4);
}

/**
 * A major 3rd and either a ♭7 or nothing that would stop it acting as a
 * dominant (a minor 3rd, a ♯5, a major 7th): G, G7, G7♯9, G7alt, not Gmaj7 or G+.
 * @param {ChordType} type
 */
export function isDominantType(type) {
	const tones = toneSemitones(type);
	if (!tones.includes(4) || tones.includes(11)) return false;
	return tones.includes(10) || (!tones.includes(3) && !tones.includes(8));
}

/**
 * A chord name's root pitch class and type, or null for a name the theory
 * doesn't know.
 * @param {string} name without a slash bass or variant, e.g. "F#m7"
 * @returns {{ root: number, type: ChordType } | null}
 */
export function readChordName(name) {
	const match = name.match(/^([A-G])([#b]?)(.*)$/);
	const type = match && chordTypeOf(match[3]);
	if (!match || !type) return null;
	const sign = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
	return { root: (NOTE_PITCH[/** @type {keyof NOTE_PITCH} */ (match[1])] + sign + 12) % 12, type };
}

/**
 * The pitch classes a chord sounds.
 * @param {{ root: number, type: ChordType }} chord
 */
export function chordPitchClasses(chord) {
	return toneSemitones(chord.type).map((tone) => (chord.root + tone) % 12);
}
