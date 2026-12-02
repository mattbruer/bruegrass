/**
 * Ways to harmonise a melody. There's no one right harmony, so a part can
 * be written in any of these and the singer picks by ear. Each style picks
 * the part's note against one melody note, knowing the chord under it and
 * the note the part sang before. A new style is one entry in the list.
 *
 * Notes are steps of the key (theory/musicInKey.js). `count` is the part's
 * place around the lead (harmonyParts.js): 1 the next chord tone up, -1 the
 * next down, 2 and -2 one further.
 */
import { chordScale } from '../../theory/chordScales.js';
import { semitones } from '../../theory/musicInKey.js';
import { harmonyNote } from './harmonyNote.js';

/* Parts count root, third and fifth: a 7th chord's seventh is treated as a passing note. */
const TRIAD = 3;
/** How far from the lead a part may sing, in semitones, by how far out it sits. */
const RANGE = { 1: [1, 9], 2: [5, 16] };

/**
 * @typedef {import('../../theory/musicInKey.js').Note} Note
 * @typedef {import('../../theory/musicInKey.js').Chord} Chord
 * @typedef {{
 *   lead: Note, chord: Chord, count: number, previous: Note | null, scale?: Note[] | null,
 *   role?: import('../../theory/noteRoles.js').Role, roleChord?: Chord | null, strong?: boolean
 * }} Moment
 *   scale: the chord's scale where it sits in the song (harmonyScale.js); role: what the melody note is doing (harmonyRoles.js); roleChord: the chord it belongs
 *   to by that role (a passing chord, the chord an anticipation reaches), null: the band's;
 *   strong: the note is on a strong beat (where the bass plays)
 */

export const HARMONY_STYLES = Object.freeze([
	{
		id: 'stack',
		name: 'Bluegrass stack',
		/** The next chord tone up or down from the lead: the classic sound. */
		pick: (/** @type {Moment} */ { lead, chord, count, scale }) =>
			harmonyNote(lead, chord, count, scale)
	},
	{
		id: 'smooth',
		name: 'Smooth',
		/** The chord tone nearest the last note sung (on the part's side of the lead). */
		pick: (/** @type {Moment} */ moment) => nearestChordTone(moment) ?? stack(moment)
	},
	{
		id: 'holds',
		name: 'Holds through passing notes',
		/** The stack on chord tones; on a passing note, keep singing the last note. */
		pick: (/** @type {Moment} */ moment) =>
			isChordTone(moment.lead, moment.chord) ? stack(moment) : (kept(moment) ?? stack(moment))
	},
	{
		id: 'fewest',
		name: 'Fewest moves',
		/** Stay on the last note while it still fits the chord; else move as little as possible. */
		pick: (/** @type {Moment} */ moment) =>
			(stillFits(moment) ? moment.previous : null) ??
			(isChordTone(moment.lead, moment.chord) ? nearestChordTone(moment) : kept(moment)) ??
			stack(moment)
	},
	{
		id: 'parallel',
		name: 'Parallel thirds and sixths',
		/** Twin-fiddle style: a third, or a sixth when the third isn't a chord tone. */
		pick: (/** @type {Moment} */ moment) => parallelTone(moment)
	},
	{
		id: 'passing',
		name: 'Passing chords',
		/**
		 * The stack on the notes heard as the chord, and chord tones on a strong
		 * beat even when the lead sings a colour note (bluegrass); an approach note gets a
		 * passing chord of its own (the dominant of the chord it leads to,
		 * first), an anticipation the chord it reaches early, and through a
		 * suspension the part holds its note. The Berklee way (pp. 11–14).
		 */
		pick: (/** @type {Moment} */ moment) => {
			const suspended = moment.role === 'suspension' || moment.role === 'retardation';
			if (suspended && moment.previous) return moment.previous;
			const chord = moment.roleChord ?? moment.chord;
			const colourOnAStrongBeat = moment.strong && !isChordTone(moment.lead, chord);
			if (colourOnAStrongBeat) return chordToneAround({ ...moment, chord }) ?? stack(moment);
			return stack({ ...moment, chord });
		}
	}
]);

/** @typedef {(typeof HARMONY_STYLES)[number]['id']} HarmonyStyleId */

/**
 * Where the roots line sings: the octave whose top is this many semitones
 * under the key's tonic nearest middle C (in G about D3 to C#4, in C about
 * G2 to F#3: a bass singer's range). One octave, so each chord's root has
 * one place and the line never drifts.
 */
const ROOTS_TOP = -6;
/** It drops an octave rather than come closer than this under the melody (semitones). */
const ROOTS_UNDER_AT_LEAST = 3;

/**
 * The bass singer's line: the band's chord root, in the bass singer's
 * octave, always under the melody. Not one of the styles: it doesn't count from the lead.
 */
export const ROOTS = {
	id: 'roots',
	name: 'Roots',
	/** @param {Moment} moment */
	pick: ({ lead, chord }) => {
		const root = chord.root;
		let octaves = Math.ceil((semitones(root) - ROOTS_TOP) / 12);
		if (semitones(root) - 12 * octaves > semitones(lead) - ROOTS_UNDER_AT_LEAST) octaves++;
		return { step: root.step - 7 * octaves, alt: root.alt };
	}
};

/** @param {string} id */
export function harmonyStyle(id) {
	return HARMONY_STYLES.find((style) => style.id === id) ?? HARMONY_STYLES[0];
}

/**
 * A third from the lead, or a sixth when the third isn't a chord tone (a 7th
 * or tension is not sung): twin-fiddle thirds and sixths. Over a passing
 * note it stays a plain third, parallel with the tune. The outer part counts
 * a sixth, then a tenth.
 * @param {Moment} moment
 */
function parallelTone({ lead, chord, count }) {
	const direction = Math.sign(count);
	const intervals = Math.abs(count) === 1 ? [2, 5] : [5, 9];
	const candidates = intervals.map((interval) => ({
		step: lead.step + direction * interval,
		alt: 0
	}));
	if (!isChordTone(lead, chord)) return candidates[0];
	return candidates.find((note) => isChordTone(note, chord)) ?? candidates[0];
}

/**
 * The chord tone the part would count to from the lead (the next one up
 * for the tenor, the next down for the baritone, one further for the outer
 * parts), when the lead itself isn't a chord tone.
 * @param {Moment} moment
 */
function chordToneAround({ lead, chord, count }) {
	const leadPitch = semitones(lead);
	const side = tonesInRange(lead, chord, count)
		.filter((note) => Math.sign(semitones(note) - leadPitch) === Math.sign(count))
		.sort((a, b) => Math.abs(semitones(a) - leadPitch) - Math.abs(semitones(b) - leadPitch));
	return side[Math.abs(count) - 1] ?? null;
}

/** @param {Moment} moment */
function stack({ lead, chord, count, scale }) {
	return harmonyNote(lead, chord, count, scale);
}

/**
 * The chord tone in the part's range nearest the note it sang last (null
 * on a passing note, or for the first note).
 * @param {Moment} moment
 */
function nearestChordTone({ lead, chord, count, previous }) {
	if (!previous || !isChordTone(lead, chord)) return null;
	const target = semitones(previous);
	const options = tonesInRange(lead, chord, count);
	options.sort((a, b) => Math.abs(semitones(a) - target) - Math.abs(semitones(b) - target));
	return options[0] ?? null;
}

/**
 * The last note again, if it's still on the part's side of the lead and in range.
 * @param {Moment} moment
 */
function kept({ lead, count, previous }) {
	return previous && inRange(lead, previous, count) ? previous : null;
}

/**
 * The last note is a chord tone of this chord and still in range.
 * @param {Moment} moment
 */
function stillFits(moment) {
	return Boolean(kept(moment)) && isChordTone(/** @type {Note} */ (moment.previous), moment.chord);
}

/**
 * The chord's root, third and fifth in every octave, within the part's range of the lead.
 * @param {Note} lead
 * @param {Chord} chord
 * @param {number} count
 */
function tonesInRange(lead, chord, count) {
	const triad = chordScale(chord).tones.slice(0, TRIAD);
	return [-2, -1, 0, 1, 2]
		.flatMap((octave) =>
			triad.map((tone) => ({
				step: lead.step + mod(tone.step - lead.step, 7) + 7 * octave,
				alt: tone.alt
			}))
		)
		.filter((note) => inRange(lead, note, count));
}

/**
 * @param {Note} lead
 * @param {Note} note
 * @param {number} count
 */
function inRange(lead, note, count) {
	const [near, far] = RANGE[/** @type {1 | 2} */ (Math.min(2, Math.abs(count)))];
	const distance = (semitones(note) - semitones(lead)) * Math.sign(count);
	return distance >= near && distance <= far;
}

/**
 * @param {Note} note
 * @param {Chord} chord
 */
function isChordTone(note, chord) {
	return chordScale(chord)
		.tones.slice(0, TRIAD)
		.some((tone) => mod(semitones(tone) - semitones(note), 12) === 0);
}

/** @param {number} n @param {number} m */
const mod = (n, m) => ((n % m) + m) % m;
