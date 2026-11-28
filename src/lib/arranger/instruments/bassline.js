/**
 * The band's own bluegrass bass part, independent of the guitar's boom notes.
 *
 * - One note on each boom of the rhythm grid: beats 1 and 3 in 4/4, beat 1
 *   in 3/4 (a waltz bass holds the downbeat, so root and fifth alternate
 *   bar to bar). Root first, then the fifth, above or below.
 * - Where each chord's root and fifth go is one score (`placeChord`): close
 *   to the last note (good voice leading), low (the line lives at the bottom
 *   of the instrument: `lowest`, the upright's open E, a cello's open C),
 *   and the fifth moving the opposite way to the guitar's boom notes
 *   (guitar up to its fifth → bass down to the fifth below), which wins on
 *   most chords; parallel now and then is fine.
 * - Notes are released early (punchy, not organ-like), with the odd
 *   staccato note on beat 3.
 *
 * Pitches are MIDI where they sound, as the piano roll shows them (the
 * upright's open E is E1, 28), in concert pitch, so the Key setting
 * (`shift`) transposes the line. Choices are seeded, so the same arrangement always exports the
 * same bass part.
 */
import {
	alternatingPitchClass,
	bassNote,
	fifthInterval,
	midiNote,
	rootPitchClass,
	slashBassPitchClass
} from './guitar.js';
import { rhythm } from '../chart/timeline.js';
import { createRng } from './seededRandom.js';
import { UPRIGHT_RANGE } from './instrumentRanges.js';

/** Roots stay within this many semitones of the lowest note (an upright: open E up to the open G string). */
const ROOT_SPAN = 15;
/** A fifth above the root may reach a little higher (an upright: up the G string). */
const FIFTH_SPAN = 20;
/** How strongly the line prefers the low end of the range (per semitone a root sits above the lowest). */
const LOW_PULL = 0.5;
/** A leap of an octave or more counts as what's left over plus this: dropping to the same note an octave down is easy on a bass. */
const OCTAVE_LEAP = 2;
/**
 * What a fifth moving the same way as the guitar's costs, in semitones of
 * leap. Contrary motion sounds much better (the user, by ear), so it's worth
 * more than an octave's low pull on most chords; parallel is fine sometimes,
 * as the bass is in another range. 4.5 to 7.5 all give about 90% contrary on
 * the upright; below 3, about 60%.
 */
const SAME_WAY_AS_GUITAR = 5;

/* Articulation: fraction of each note's length it is held */
const GATE = { downbeat: 0.7, backbeat: 0.6, staccato: 0.35 };
const STACCATO_CHANCE = 0.15; // of beat-3 notes
const GATE_JITTER = 0.08; // ± fraction of the note length
const VELOCITY = { downbeat: 120, backbeat: 112 }; // a strong, driving bass
const VELOCITY_JITTER = 4;

/**
 * @typedef {{ beat: number, length: number, gate: number, pitch: number, velocity: number }} BassNote
 * @typedef {'downbeat' | 'backbeat'} Role
 * @typedef {{ beat: number, length: number, pitch: number, role: Role }} RawNote
 * @typedef {{ low: number, high: number, fifthHigh: number }} Reach where the line's roots and fifths may go
 */

/**
 * @param {import('../chart/timeline.js').Section[]} sections
 * @param {{ shift?: number, lowest?: number }} options lowest: the instrument's lowest note
 *   (instrumentRanges.js), in this file's numbering
 * @returns {BassNote[]} beats are quarter notes from the start
 */
export function bassLine(sections, { shift = 0, lowest = UPRIGHT_RANGE.lowest } = {}) {
	const reach = { low: lowest, high: lowest + ROOT_SPAN, fifthHigh: lowest + FIFTH_SPAN };
	const LOW = reach.low;
	const { beats, slots } = rhythm(sections);
	/** @type {RawNote[]} */
	const notes = [];
	let chord = { root: LOW, fifth: LOW };
	let previousSlot = null;
	let boomOfChord = 0;

	for (const beat of beats) {
		if (beat.role !== 'boom') continue;
		const slot = slots[beat.slot];
		// A new chord, the same one starting a new section, or a hit starts on its root
		const sameChord =
			previousSlot !== null &&
			previousSlot.name === slot.name &&
			previousSlot.section === slot.section &&
			!slot.hit;
		if (sameChord) boomOfChord++;
		else {
			chord = placeChord(slot.name, notes.at(-1)?.pitch ?? LOW, shift, reach);
			boomOfChord = 0;
		}
		previousSlot = slot;

		notes.push({
			beat: beat.time,
			length: beat.length,
			pitch: boomOfChord % 2 === 0 ? chord.root : chord.fifth,
			role: beat.beatInBar === 0 ? 'downbeat' : 'backbeat'
		});
	}
	return articulate(notes);
}

/**
 * Where a chord's root and fifth go, near a pitch: of every root in reach
 * and the fifth below or above it, the placing with the lowest score
 * (`placingScore`).
 * @param {string} name
 * @param {number} near
 * @param {number} shift
 * @param {Reach} reach
 */
function placeChord(name, near, shift, reach) {
	const slashBass = slashBassPitchClass(name);
	if (slashBass !== null) {
		// The slash note is the bass's root, alternating with the chord's fifth (or root)
		const bass = nearest((slashBass + shift) % 12, near, reach);
		return { root: bass, fifth: nearest((alternatingPitchClass(name) + shift) % 12, bass, reach) };
	}
	const up = fifthInterval(name);
	const guitarUp = guitarFifthIsAbove(name);
	const rootPc = (rootPitchClass(name) + shift) % 12;
	let best = null;
	let bestScore = Infinity;
	for (const root of pitchesOf(rootPc, reach.low, reach.high)) {
		for (const fifth of [root - (12 - up), root + up]) {
			if (fifth < reach.low || fifth > reach.fifthHigh) continue;
			const score = placingScore({ root, fifth }, near, reach, guitarUp);
			if (score < bestScore) {
				best = { root, fifth };
				bestScore = score;
			}
		}
	}
	return best ?? { root: nearest(rootPc, near, reach), fifth: nearest(rootPc, near, reach) };
}

/**
 * Lower is better: how far the root leaps from the last note, how high it
 * sits, and a little if the fifth goes the guitar's way.
 * @param {{ root: number, fifth: number }} placing
 * @param {number} near the last note
 * @param {Reach} reach
 * @param {boolean} guitarUp the guitar's boom goes up from root to fifth
 */
function placingScore({ root, fifth }, near, reach, guitarUp) {
	const sameWayAsGuitar = fifth > root === guitarUp;
	return (
		leapCost(root, near) +
		(root - reach.low) * LOW_PULL +
		(sameWayAsGuitar ? SAME_WAY_AS_GUITAR : 0)
	);
}

/**
 * How hard a leap is to play smoothly, in semitones: an octave or more counts as what's left over, plus `OCTAVE_LEAP`.
 * @param {number} pitch
 * @param {number} from
 */
function leapCost(pitch, from) {
	const leap = Math.abs(pitch - from);
	return leap >= 12 ? leap - 12 + OCTAVE_LEAP : leap;
}

/**
 * Every pitch of this pitch class from low to high.
 * @param {number} pc
 * @param {number} low
 * @param {number} high
 */
function pitchesOf(pc, low, high) {
	const pitches = [];
	for (let pitch = low; pitch <= high; pitch++) if (pitch % 12 === pc) pitches.push(pitch);
	return pitches;
}

/**
 * Release each note early, like a bassist muting between notes, with a
 * little natural variation in length and attack.
 * @param {RawNote[]} notes
 * @returns {BassNote[]}
 */
function articulate(notes) {
	const rng = createRng(1);
	const jitter = (/** @type {number} */ amount) => (rng() * 2 - 1) * amount;

	return notes.map((note) => {
		const staccato = note.role === 'backbeat' && rng() < STACCATO_CHANCE;
		const base = staccato ? GATE.staccato : GATE[note.role];
		return {
			beat: note.beat,
			length: note.length,
			pitch: note.pitch,
			gate: Math.min(0.95, Math.max(0.2, base + jitter(GATE_JITTER))),
			velocity: Math.min(127, Math.round(VELOCITY[note.role] + jitter(VELOCITY_JITTER)))
		};
	});
}

/**
 * The pitch with this pitch class in the bass range closest to `near`,
 * leaning toward the low end where a bass player lives.
 * @param {number} pc
 * @param {number} near
 * @param {Reach} reach
 */
function nearest(pc, near, reach) {
	let best = null;
	let bestScore = Infinity;
	for (let pitch = reach.low; pitch <= reach.high; pitch++) {
		if (pitch % 12 !== pc) continue;
		const score = leapCost(pitch, near) + (pitch - reach.low) * LOW_PULL;
		if (score < bestScore) {
			best = pitch;
			bestScore = score;
		}
	}
	return /** @type {number} */ (best);
}

/**
 * Whether the guitar's boom goes up from its root to its fifth on this chord.
 * @param {string} name chord name
 */
function guitarFifthIsAbove(name) {
	const root = bassNote(name, 'root');
	const fifth = bassNote(name, 'fifth');
	return midiNote(fifth.string, fifth.fret) > midiNote(root.string, root.fret);
}
