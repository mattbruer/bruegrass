/**
 * Guitar shapes built from a chord's notes (voicing.js), for any chord the
 * theory knows (theory/chordTypes.js), so the band can play a chord nobody
 * typed a shape for. Only the bottom of the neck (open position), like the
 * built-in shapes: the backup guitar's sound. Your own shapes and the
 * built-in ones still come first (chordBook.js). Worked out the first time
 * a chord is asked for, then remembered.
 */
import { readChordName } from '../theory/chordTypes.js';
import { voiceChord } from './voicing.js';

/** What makes one shape better: rings most, more strings, more open strings, lower frets. */
const SCORE = { perString: 2, perOpenString: 1.5, perFret: 0.5 };

/** @type {import('./voicing.js').Instrument} */
const OPEN_POSITION_GUITAR = {
	strings: [40, 45, 50, 55, 59, 64],
	lowestFret: 0,
	highestFret: 4, // the bottom of the neck only
	span: 3,
	fewestStrings: 4,
	rootInBass: true,
	everyString: false,
	score: (shape) => {
		const sounding = shape.filter((fret) => fret !== null);
		const open = sounding.filter((fret) => fret === 0).length;
		const frets = sounding.reduce((sum, fret) => sum + Number(fret), 0);
		return sounding.length * SCORE.perString + open * SCORE.perOpenString - frets * SCORE.perFret;
	}
};

/**
 * When no open-position shape holds a chord (a D7♭9, a C13): a movable
 * shape up the neck, no open strings, root in the bass, as a jazz guitarist
 * plays it (D7♯9 = x5456x). Lower on the neck is better.
 * @type {import('./voicing.js').Instrument}
 */
const UP_THE_NECK_GUITAR = {
	...OPEN_POSITION_GUITAR,
	lowestFret: 1,
	highestFret: 12,
	score: (shape) => {
		const sounding = shape.filter((fret) => fret !== null);
		const lowest = Math.min(...sounding.map(Number));
		return sounding.length * SCORE.perString - lowest * SCORE.perFret;
	}
};

/**
 * Last resorts, when nothing else holds a chord: the same hands with the
 * string above the bass muted (a G with no 3rd, 3x0033).
 */
const GUITARS = [
	OPEN_POSITION_GUITAR,
	UP_THE_NECK_GUITAR,
	{ ...OPEN_POSITION_GUITAR, muteNextToBass: true },
	{ ...UP_THE_NECK_GUITAR, muteNextToBass: true }
];

/** @param {import('./voicing.js').Chord} chord */
function firstShape(chord) {
	for (const guitar of GUITARS) {
		const shape = voiceChord(guitar, chord);
		if (shape) return shape;
	}
	return null;
}

/** @type {Map<string, import('./voicing.js').Shape | null>} */
const made = new Map();

/**
 * A shape for a chord name: open position if one holds it, else up the
 * neck; null when the name isn't a chord the theory knows or nothing holds it.
 * @param {string} name without a slash bass or variant, e.g. "Cmaj7", "F#m7b5"
 * @returns {import('./voicing.js').Shape | null}
 */
export function generatedShape(name) {
	if (!made.has(name)) {
		const chord = readChordName(name);
		made.set(name, chord && firstShape(chord));
	}
	return made.get(name) ?? null;
}
