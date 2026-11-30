/**
 * The tin whistle: which holes to cover for a note. Every whistle is
 * fingered the same way from its own bottom note (all six holes covered),
 * so a whistle is just that note; the second octave is the first again,
 * blown harder.
 *
 * A tune is usually played on the whistle an octave or two above where
 * it's written, so the whole part moves by octaves to sit on the whistle
 * (octaveShiftFor), keeping its shape.
 */

/**
 * @typedef {{ id: string, name: string, lowest: number }} Whistle
 *   lowest: the note with every hole covered, as it sounds (MIDI)
 * @typedef {'x' | 'o' | 'h'} Hole covered, open, half covered
 * @typedef {{ holes: Hole[], overblow: boolean }} WhistleFingering
 *   holes: top hole (nearest the mouth) first
 */

/** The usual whistles, the most played first. */
export const WHISTLES = Object.freeze([
	{ id: 'D', name: 'D', lowest: 74 },
	{ id: 'C', name: 'C', lowest: 72 },
	{ id: 'Bb', name: 'B♭', lowest: 70 },
	{ id: 'A', name: 'A', lowest: 69 },
	{ id: 'G', name: 'G', lowest: 79 },
	{ id: 'F', name: 'F', lowest: 77 },
	{ id: 'Eb', name: 'E♭', lowest: 75 },
	{ id: 'lowD', name: 'Low D', lowest: 62 }
]);

export const DEFAULT_WHISTLE = 'D';

/** The holes for each semitone above the whistle's bottom note (on a D whistle: D, D♯, E … C♯). */
const FIRST_OCTAVE = [
	'xxxxxx',
	'xxxxxh',
	'xxxxxo',
	'xxxxho',
	'xxxxoo',
	'xxxooo',
	'xxhooo',
	'xxoooo',
	'xhoooo',
	'xooooo',
	'oxxooo', // the 7th a semitone down (C on a D whistle) is cross-fingered
	'oooooo'
];

/** Second-octave notes that don't simply repeat the first octave's holes. */
const SECOND_OCTAVE_CHANGES = { 10: 'oxoooo' };

const OCTAVE = 12;
/** The highest note worth playing, in semitones above the bottom one. */
const HIGHEST_STEP = 2 * OCTAVE - 1;

/**
 * @param {string | null | undefined} id
 * @returns {Whistle}
 */
export function whistleOf(id) {
	return WHISTLES.find((whistle) => whistle.id === id) ?? whistleOf(DEFAULT_WHISTLE);
}

/**
 * @param {number} midi the note as it sounds on the whistle
 * @param {Whistle} whistle
 * @returns {WhistleFingering | null} null: off the whistle
 */
export function whistleFingering(midi, whistle) {
	const step = midi - whistle.lowest;
	if (step < 0 || step > HIGHEST_STEP) return null;
	const overblow = step >= OCTAVE;
	const inOctave = step % OCTAVE;
	const holes = (overblow && SECOND_OCTAVE_CHANGES[inOctave]) || FIRST_OCTAVE[inOctave];
	return { holes: /** @type {Hole[]} */ ([...holes]), overblow };
}

/**
 * How many octaves to move the part so most of it lies on the whistle
 * (the lower of two that fit equally well).
 * @param {number[]} midis the part's notes
 * @param {Whistle} whistle
 */
export function octaveShiftFor(midis, whistle) {
	const fits = (/** @type {number} */ octaves) =>
		midis.filter((midi) => whistleFingering(midi + octaves * OCTAVE, whistle)).length;
	return [-1, 0, 1, 2, 3].reduce((best, octaves) => (fits(octaves) > fits(best) ? octaves : best));
}

/**
 * The whistle that plays a key most easily: one whose bottom note is the
 * key's, or a fifth below it (a D whistle plays G, with its C cross-fingered).
 * @param {number} majorPitchClass the major key with the song's key signature
 */
export function suggestedWhistle(majorPitchClass) {
	const plays = (/** @type {Whistle} */ whistle, /** @type {number} */ above) =>
		(whistle.lowest + above) % OCTAVE === majorPitchClass;
	const usual = WHISTLES.filter((whistle) => whistle.id !== 'lowD');
	const found =
		usual.find((whistle) => plays(whistle, 0) || plays(whistle, 5)) ?? whistleOf(DEFAULT_WHISTLE);
	return found.id;
}
