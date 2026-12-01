/**
 * Keys, transposition and chord display.
 *
 * Chords are spelled by scale degree, not just by pitch: transposing keeps
 * each chord on the same letter step from the tonic, so G–C–D in G becomes
 * Bb–Eb–F in Bb (never A#–D#–F), and an F (bVII) in G becomes G in A.
 *
 * The song's key is the chart's `[K:G]` field before the first bar when it
 * has one (see keyField.js). Otherwise it's taken from the first chord
 * (bluegrass songs almost always start on the I chord); a minor first chord
 * makes it minor. A `[K:]` later in the chart changes the key from that bar
 * on (`keyOfChord`).
 *
 * A key can be in a mode, written as ABC and abcjs write it ([K:Edor],
 * [K:Amix]). A mode with a minor 3rd counts as minor everywhere a key is
 * only major or minor (the chord display, the analysis); its `mode` keeps
 * which one, for its name and its key signature.
 */
import { MAJOR_SCALE_MODES, MODES } from '../theory/modes.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
/** Conventional spelling of each key (the one with fewer accidentals). */
const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const SUPERSCRIPT = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
/**
 * A mode as ABC names it, by its first three letters in any case, as abcjs
 * reads it ("Edor", "E Dorian", "Amix"); "m" alone is minor.
 */
const ABC_MODES = /** @type {Record<string, ChurchMode>} */ ({
	maj: 'ionian',
	ion: 'ionian',
	min: 'aeolian',
	aeo: 'aeolian',
	m: 'aeolian',
	dor: 'dorian',
	phr: 'phrygian',
	lyd: 'lydian',
	mix: 'mixolydian',
	loc: 'locrian'
});

/** @typedef {{ letter: number, accidental: number }} Note letter index into LETTERS, accidental in semitones */
/** @typedef {typeof MAJOR_SCALE_MODES[number]} ChurchMode */
/**
 * @typedef {{ tonic: Note, minor: boolean, mode?: ChurchMode }} Key
 *   minor: its 3rd is minor; mode: only for a mode that's neither major nor minor (Dorian, Mixolydian…)
 */
/** @typedef {'shapes' | 'concert' | 'roman' | 'nashville'} ChordDisplay */

/** The ways chords can be shown, in the order the Chord display buttons offer them. */
export const CHORD_DISPLAYS = /** @type {const} */ ([
	{ id: 'shapes', name: 'Guitar shapes' },
	{ id: 'concert', name: 'Concert' },
	{ id: 'roman', name: 'Roman' },
	{ id: 'nashville', name: 'Nashville' }
]);

/**
 * A saved display that still exists, else guitar shapes.
 * @param {string} id
 * @returns {ChordDisplay}
 */
export function validChordDisplay(id) {
	return CHORD_DISPLAYS.find((display) => display.id === id)?.id ?? 'shapes';
}

/** @param {number} n */
export function mod12(n) {
	return ((n % 12) + 12) % 12;
}

/** @param {string} text e.g. "Bb", "F#" */
function parseNote(text) {
	const letter = LETTERS.indexOf(text[0]);
	let accidental = 0;
	for (const char of text.slice(1)) accidental += char === '#' ? 1 : -1;
	return { letter, accidental };
}

/** @param {Note} note */
export function notePc(note) {
	return mod12(NATURAL[note.letter] + note.accidental);
}

/** @param {Note} note */
export function noteName(note) {
	const sign = note.accidental > 0 ? '#' : 'b';
	return LETTERS[note.letter] + sign.repeat(Math.abs(note.accidental));
}

/**
 * A note as a musician writes it: C♯, B♭.
 * @param {Note} note
 */
export function writtenNote(note) {
	const name = noteName(note);
	return name[0] + name.slice(1).replaceAll('#', '♯').replaceAll('b', '♭');
}

/**
 * Split a chord name into root, quality/extension and optional bass note.
 * @param {string} name e.g. "G", "F#m7", "Bb/D"
 */
export function parseChord(name) {
	const match = name.match(/^([A-G][#b]*)([^/]*)(?:\/([A-G][#b]*))?$/);
	if (!match) return null;
	return {
		root: parseNote(match[1]),
		rest: match[2],
		bass: match[3] ? parseNote(match[3]) : null
	};
}

/** @param {string} rest */
function isMinor(rest) {
	return /^(m(?!aj)|min)/.test(rest);
}

/**
 * The song's key: as the chart names it, else guessed from its first chord.
 * @param {{ measures: string[][], key?: Key | null }[]} sections
 * @returns {Key | null}
 */
export function songKey(sections) {
	return sections[0]?.key ?? guessedKey(sections);
}

/**
 * The key a chord is in: the one a `[K:]` named for it, else the song's.
 * @param {{ keys?: (Key | null)[][] }} section
 * @param {number} measure
 * @param {number} chord
 * @param {Key | null} songsKey
 * @returns {Key | null}
 */
export function keyOfChord(section, measure, chord, songsKey) {
	return section.keys?.[measure]?.[chord] ?? songsKey;
}

/**
 * The key a song's first chord suggests.
 * @param {{ measures: string[][] }[]} sections
 * @returns {Key | null}
 */
export function guessedKey(sections) {
	const first = sections
		.flatMap((section) => section.measures.flat())
		.find((name) => parseChord(name) !== null);
	const chord = first ? parseChord(first) : null;
	return chord ? { tonic: chord.root, minor: isMinor(chord.rest) } : null;
}

/**
 * A key as written: "G", "Bb", "F#m", "Em", "Amin", "Dmaj", "Edor", "A Mixolydian".
 * @param {string} text
 * @returns {Key | null}
 */
export function parseKeyName(text) {
	const match = text.trim().match(/^([A-G][#b]?)\s*([A-Za-z]*)$/);
	if (!match) return null;
	const mode = match[2] === '' ? 'ionian' : modeOfWord(match[2]);
	if (!mode) return null;
	const tonic = parseNote(match[1]);
	const minor = MODES[mode].scale[2] === 3;
	const plain = mode === 'ionian' || mode === 'aeolian';
	return plain ? { tonic, minor } : { tonic, minor, mode };
}

/**
 * The mode a word names, as ABC reads it: its first three letters in any
 * case ("dor", "Dorian"), or "m" alone for minor (none: not a mode).
 * @param {string} word
 * @returns {ChurchMode | undefined}
 */
export function modeOfWord(word) {
	const lower = word.toLowerCase();
	return ABC_MODES[lower === 'm' ? 'm' : lower.slice(0, 3)];
}

/**
 * The key's name a number of semitones from it, as the chart and ABC write
 * it: "G", "F#m", "Edor".
 * @param {Key} key
 * @param {number} shift semitones
 */
export function keyName(key, shift = 0) {
	const tonic = tonicName(key, shift);
	if (key.mode) return tonic + key.mode.slice(0, 3);
	return key.minor ? `${tonic}m` : tonic;
}

/**
 * The key's tonic a number of semitones from it, spelled as its key
 * signature has it (E in E Dorian, from D major's notes).
 * @param {Key} key
 * @param {number} shift semitones
 */
export function tonicName(key, shift = 0) {
	const pc = mod12(notePc(key.tonic) + shift);
	if (!key.mode) return key.minor ? MINOR_KEYS[pc] : MAJOR_KEYS[pc];
	const degree = MAJOR_SCALE_MODES.indexOf(key.mode);
	const major = parseNote(MAJOR_KEYS[mod12(pc - MAJOR_SCALE[degree])]);
	const letter = (major.letter + degree) % 7;
	return noteName({ letter, accidental: mod12(pc - NATURAL[letter] + 6) - 6 });
}

/**
 * The key's own chord: G in G, Em in E minor or E Dorian, D in D Mixolydian.
 * @param {Key} key
 */
export function tonicChordName(key) {
	return tonicName(key, 0) + (key.minor ? 'm' : '');
}

/**
 * The major key with the same key signature: G for E minor, D for E Dorian.
 * @param {Key} key
 */
export function signatureMajorName(key) {
	const mode = key.mode ?? (key.minor ? 'aeolian' : 'ionian');
	const degree = MAJOR_SCALE_MODES.indexOf(mode);
	return MAJOR_KEYS[mod12(notePc(key.tonic) - MAJOR_SCALE[degree])];
}

/**
 * Move a note into a new key, keeping its letter step from the tonic.
 * @param {Note} note
 * @param {Note} from old tonic
 * @param {Note} to new tonic
 * @param {number} shift semitones
 * @returns {Note}
 */
function transposeNote(note, from, to, shift) {
	const steps = (note.letter - from.letter + 7) % 7;
	const letter = (to.letter + steps) % 7;
	const target = mod12(notePc(note) + shift);
	const accidental = mod12(target - NATURAL[letter] + 6) - 6;
	// Avoid double sharps/flats: fall back to the plainest spelling
	if (Math.abs(accidental) > 1) return parseNote(MAJOR_KEYS[target]);
	return { letter, accidental };
}

/** How each number of semitones above the tonic is spelled: scale steps up, then the accidental. */
const STEPS_ABOVE_TONIC = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];

/**
 * A pitch class spelled as a degree of the key: flats for ♭II, ♭III, ♭VI and
 * ♭VII, a sharp for ♯IV (Bb in G, never A#; C# in G).
 * @param {Note} tonic
 * @param {number} pitchClass
 * @returns {Note}
 */
export function noteOfKey(tonic, pitchClass) {
	const above = mod12(pitchClass - notePc(tonic));
	const letter = (tonic.letter + STEPS_ABOVE_TONIC[above]) % 7;
	const accidental = mod12(pitchClass - NATURAL[letter] + 6) - 6;
	if (Math.abs(accidental) > 1) return parseNote(MAJOR_KEYS[mod12(pitchClass)]);
	return { letter, accidental };
}

/**
 * A note as a scale degree of the key: degree index (0 = tonic), semitones
 * off the major scale's note, and that as an accidental prefix.
 * @param {Note} note
 * @param {Note} tonic
 */
export function degree(note, tonic) {
	const steps = (note.letter - tonic.letter + 7) % 7;
	const offset = mod12(notePc(note) - notePc(tonic) - MAJOR_SCALE[steps] + 6) - 6;
	const prefix = (offset > 0 ? '#' : 'b').repeat(Math.abs(offset));
	return { steps, offset, prefix };
}

/**
 * How to show a chord.
 * - shapes: the shape the guitar holds (the chart's chord moved by the Key, less the capo)
 * - concert: the sounding chord, after the key change
 * - nashville: its scale degree in the key (the same in every key)
 * - roman: what it does, which needs the chords around it, so it's worked
 *   out for the whole chart (chart/chartAnalysis.js), not here
 *
 * @param {string} name chord as written
 * @param {{ key: Key | null, shift: number, mode: ChordDisplay }} options
 *   shift: how far shapes or concert chords are from the chart, in semitones
 */
export function chordLabel(name, { key, shift, mode }) {
	const chord = parseChord(name);
	if (!key || !chord) return name;

	if (mode === 'shapes' || mode === 'concert') {
		if (mod12(shift) === 0) return name;
		const to = parseNote(tonicName(key, shift));
		const root = noteName(transposeNote(chord.root, key.tonic, to, shift));
		const bass = chord.bass ? `/${noteName(transposeNote(chord.bass, key.tonic, to, shift))}` : '';
		return root + chord.rest + bass;
	}

	let rest = chord.rest;
	let quality = '';
	if (/^(dim|°)/.test(rest)) {
		rest = rest.replace(/^(dim|°)/, '');
		quality = '°';
	} else if (/^(aug|\+)/.test(rest)) {
		rest = rest.replace(/^(aug|\+)/, '');
		quality = '+';
	} else if (isMinor(rest)) {
		rest = rest.replace(/^(min|m)/, '');
		quality = 'm';
	}

	const { steps, prefix } = degree(chord.root, key.tonic);
	let bass = '';
	if (chord.bass) {
		const b = degree(chord.bass, key.tonic);
		bass = `/${b.prefix}${b.steps + 1}`;
	}

	// Extensions are superscript so 5 with a 7th (5⁷) can't be misread as "57"
	const extension = rest.replace(/\d/g, (digit) => SUPERSCRIPT[Number(digit)]);
	return `${prefix}${steps + 1}${quality}${extension}${bass}`;
}
