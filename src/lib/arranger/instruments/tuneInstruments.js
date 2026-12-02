/**
 * What the tune's voices (the melody and each harmony part) can play on:
 * recorded instruments from free sample sets, chosen by ear. Each voice's channel picks one on its mixer strip. A new
 * instrument is one entry in TUNE_INSTRUMENTS; a new sample set is one entry
 * in SAMPLE_SETS. How they're played: tuneVoice.js.
 *
 * The samples load from where the sets are published (GitHub Pages) for
 * now; copying them to our own storage is a change to `url` only.
 * Licences: tonejs-instruments CC BY 3.0 (credit nbrosowsky), FluidR3 GM MIT,
 * VSCO-2 Community Edition CC0 (Versilian Studios).
 * The band's own guitar (our samples, one per string and fret) is here too,
 * for parts that are the guitar's: a fill sounds like the guitar playing it.
 */
import { BAND_GUITAR_NOTES, bandGuitarSampleUrl } from './guitarSamples.js';
import { PAD_PARTS } from '../melody/pad/padParts.js';
import { DEVICE_PARTS } from '../melody/devices/deviceParts.js';

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   family: string,
 *   set: keyof typeof SAMPLE_SETS,
 *   folder: string,
 *   notes: number[],
 *   volumeDb: number,
 *   struck?: boolean,
 *   uneven?: boolean
 * }} TuneInstrument
 *   family: the heading it's listed under; folder: the instrument's name in its set;
 *   notes: the MIDI notes it has a sample of (the others are pitched from the nearest);
 *   struck: each note starts at its strike (soundStart.js), past the sample's silence and pick scrape;
 *   uneven: its notes were recorded at very different levels, so each is brought to the same one (sampleLoudness.js)
 */

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const octaveOf = (/** @type {number} */ midi) => Math.floor(midi / 12) - 1;

/** The notes loaded: a voice is never pitched further than this range allows. */
const LOWEST = 36;
const HIGHEST = 96;
/** VSCO-2 CE pinned to one commit, so its files never move under us. */
const VSCO_COMMIT = '440300901dfe9275fd84e0b7763af1f8443ae62e';
/** The plucked cello section's notes: C2 to F5, a third apart. */
const VSCO_CELLO_PIZZ_NOTES = [36, 40, 43, 47, 50, 53, 57, 60, 64, 67, 71, 74, 77];
/**
 * The plucked solo double bass's notes: E1 to B3, about a third apart.
 * Not its D2 (38) or F#2 (42): they drone with no pluck, so a D sounded
 * quiet on a downbeat (the user), and G2, played from F#2, was weak too.
 */
const VSCO_BASS_PIZZ_NOTES = [28, 30, 31, 34, 36, 40, 44, 45, 49, 52, 56, 59];

/** A General MIDI set has every note; a sample every this many semitones is plenty. */
const GM_STEP = 3;

export const SAMPLE_SETS = {
	tonejs: {
		/** @param {string} folder @param {number} midi */
		url: (folder, midi) =>
			`https://nbrosowsky.github.io/tonejs-instruments/samples/${folder}/${NOTE_NAMES[midi % 12].replace('#', 's')}${octaveOf(midi)}.mp3`
	},
	band: {
		/** @param {string} _folder @param {number} midi */
		url: (_folder, midi) => bandGuitarSampleUrl(midi)
	},
	/*
	 * WAV, up to 1 MB a note. Each instrument names its files its own way, so
	 * its `folder` is the file's path with {note} where the note goes; notes
	 * are named an octave below ours (their C3 is middle C).
	 */
	vsco: {
		/** @param {string} folder @param {number} midi */
		url: (folder, midi) => {
			const note = encodeURIComponent(`${NOTE_NAMES[midi % 12]}${octaveOf(midi) - 1}`);
			return `https://cdn.jsdelivr.net/gh/sgossner/VSCO-2-CE@${VSCO_COMMIT}/${folder.replace('{note}', note)}`;
		}
	},
	fluidR3: {
		/** @param {string} folder @param {number} midi */
		url: (folder, midi) =>
			`https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/${folder}-mp3/${FLAT_NAMES[midi % 12]}${octaveOf(midi)}.mp3`
	}
};

/** @param {string} list notes as tonejs-instruments names its files: "A3,As3,C4" */
function tonejsNotes(list) {
	return list
		.split(',')
		.map((name) => {
			const octave = Number(name.slice(-1));
			return (octave + 1) * 12 + NOTE_NAMES.indexOf(name.slice(0, -1).replace('s', '#'));
		})
		.filter((midi) => midi >= LOWEST && midi <= HIGHEST);
}

const GM_NOTES = Array.from(
	{ length: Math.floor((HIGHEST - LOWEST) / GM_STEP) + 1 },
	(_, i) => LOWEST + i * GM_STEP
);

/**
 * @param {string} id
 * @param {string} name
 * @param {string} family
 * @param {string} list
 * @returns {TuneInstrument}
 */
const tonejs = (id, name, family, list) => ({
	id,
	name,
	family,
	set: 'tonejs',
	folder: id,
	notes: tonejsNotes(list),
	volumeDb: 0
});

/**
 * @param {string} folder
 * @param {string} name
 * @param {string} family
 * @returns {TuneInstrument}
 */
const fluidR3 = (folder, name, family) => ({
	id: folder.replaceAll('_', '-'),
	name,
	family,
	set: 'fluidR3',
	folder,
	notes: GM_NOTES,
	volumeDb: 0
});

/** The band's own guitar, for a part the guitar plays (its fills). */
export const BAND_GUITAR = 'band-guitar';

/**
 * Fretted instruments: a string sounds one note at a time, so its notes cut each other (melody.js).
 * A mandolin melody sample set joins under the id 'mandolin' when it's added.
 */
const STRUNG = new Set([BAND_GUITAR, 'banjo', 'mandolin']);

/** @param {TuneInstrument} instrument */
export function isStrung(instrument) {
	return STRUNG.has(instrument.id);
}

/** Families whose notes hold as long as they're played (bowed, blown), longer than their samples (heldNote.js). */
const HOLDING_FAMILIES = new Set(['Strings', 'Winds', 'Brass', 'Organ', 'Reeds']);

/** @param {TuneInstrument} instrument */
export function holdsNotes(instrument) {
	return HOLDING_FAMILIES.has(instrument.family);
}

/** @type {TuneInstrument[]} */
export const TUNE_INSTRUMENTS = [
	tonejs(
		'piano',
		'Piano',
		'Keys',
		'A1,A2,A3,A4,A5,A6,C2,C3,C4,C5,C6,C7,Ds2,Ds3,Ds4,Ds5,Ds6,Fs2,Fs3,Fs4,Fs5,Fs6'
	),
	fluidR3('electric_piano_1', 'Electric piano', 'Keys'),
	tonejs(
		'organ',
		'Organ',
		'Organ',
		'A1,A2,A3,A4,A5,C1,C2,C3,C4,C5,C6,Ds1,Ds2,Ds3,Ds4,Ds5,Fs1,Fs2,Fs3,Fs4,Fs5'
	),
	fluidR3('rock_organ', 'Rock organ', 'Organ'),
	fluidR3('accordion', 'Accordion', 'Reeds'),
	fluidR3('tango_accordion', 'Tango accordion', 'Reeds'),
	fluidR3('harmonica', 'Harmonica (closest to a melodica)', 'Reeds'),
	{
		id: BAND_GUITAR,
		name: 'Bluegrass guitar (the band’s)',
		family: 'Plucked',
		set: 'band',
		folder: '',
		notes: BAND_GUITAR_NOTES,
		volumeDb: 0,
		struck: true
	},
	fluidR3('banjo', 'Banjo', 'Plucked'),
	fluidR3('sitar', 'Sitar', 'Plucked'),
	fluidR3('pizzicato_strings', 'Pizzicato strings', 'Plucked'),
	{
		id: 'cello-pizz',
		name: 'Cello, plucked',
		family: 'Plucked',
		set: 'vsco',
		folder: 'Strings/Cello%20Section/pizzT/pizzT_{note}_v2_RR1.wav',
		notes: VSCO_CELLO_PIZZ_NOTES,
		volumeDb: 0,
		struck: true,
		uneven: true
	},
	{
		id: 'bass-pizz',
		name: 'Upright bass, plucked',
		family: 'Plucked',
		set: 'vsco',
		// The soft dynamic: the loud one has only the lowest notes
		folder: 'Strings/Solo%20Contrabass/Pizz/BKCtbss_Pizz_{note}_v1_rr1.wav',
		notes: VSCO_BASS_PIZZ_NOTES,
		volumeDb: 0,
		struck: true,
		uneven: true
	},
	fluidR3('string_ensemble_1', 'String section', 'Strings'),
	tonejs('violin', 'Violin', 'Strings', 'A3,A4,A5,A6,C4,C5,C6,C7,E4,E5,E6,G3,G4,G5,G6'),
	tonejs(
		'cello',
		'Cello',
		'Strings',
		'A2,A3,A4,As2,As3,B2,B3,B4,C2,C3,C4,C5,Cs3,Cs4,D2,D3,D4,Ds2,Ds3,Ds4,E2,E3,E4,F2,F3,F4,Fs3,Fs4,G2,G3,G4,Gs2,Gs3,Gs4'
	),
	tonejs('flute', 'Flute', 'Winds', 'A4,A5,A6,C4,C5,C6,C7,E4,E5,E6'),
	tonejs('clarinet', 'Clarinet', 'Winds', 'As3,As4,As5,D3,D4,D5,D6,F3,F4,F5,Fs6'),
	fluidR3('oboe', 'Oboe', 'Winds'),
	fluidR3('bassoon', 'Bassoon', 'Winds'),
	tonejs('trumpet', 'Trumpet', 'Brass', 'A3,A5,As4,C4,C6,D5,Ds4,F3,F4,F5,G4'),
	tonejs('xylophone', 'Xylophone', 'Tuned percussion', 'C5,C6,C7,C8,G4,G5,G6,G7'),
	fluidR3('vibraphone', 'Vibraphone', 'Tuned percussion'),
	fluidR3('marimba', 'Marimba', 'Tuned percussion'),
	fluidR3('glockenspiel', 'Glockenspiel', 'Tuned percussion'),
	fluidR3('celesta', 'Celesta', 'Tuned percussion'),
	fluidR3('steel_drums', 'Steel drums', 'Tuned percussion')
];

/** What every tune channel starts on. */
const FALLBACK = 'electric-piano-1';
/** A channel listed here starts on its own instrument instead, by channel id. */
/** @type {Record<string, string>} */
export const TUNE_INSTRUMENT_DEFAULTS = Object.fromEntries([
	...PAD_PARTS.map((part) => [part.id, 'string-ensemble-1']),
	...DEVICE_PARTS.filter((part) => part.instrument).map((part) => [part.id, part.instrument])
]);

/**
 * The instruments by family, in list order.
 * @returns {{ family: string, instruments: TuneInstrument[] }[]}
 */
export function instrumentFamilies() {
	const families = [...new Set(TUNE_INSTRUMENTS.map((each) => each.family))];
	return families.map((family) => ({
		family,
		instruments: TUNE_INSTRUMENTS.filter((each) => each.family === family)
	}));
}

/**
 * The instrument with this id, or `fallback`'s (no id, or one not in the list).
 * @param {string | undefined} id
 * @param {string} [fallback]
 * @returns {TuneInstrument}
 */
export function tuneInstrument(id, fallback = FALLBACK) {
	const found = (/** @type {string | undefined} */ each) =>
		TUNE_INSTRUMENTS.find((instrument) => instrument.id === each);
	return found(id) ?? found(fallback) ?? TUNE_INSTRUMENTS[0];
}

/**
 * The tune channel's own starting instrument.
 * @param {string} channelId
 */
export function defaultTuneInstrument(channelId) {
	return TUNE_INSTRUMENT_DEFAULTS[channelId] ?? FALLBACK;
}

/**
 * The instrument a mixer channel plays the tune on.
 * @param {{ id: string, instrument?: string }[]} channels the live mixer's or a saved mix's
 * @param {string} channelId
 */
export function channelInstrument(channels, channelId) {
	const chosen = channels.find((channel) => channel.id === channelId)?.instrument;
	return tuneInstrument(chosen, defaultTuneInstrument(channelId));
}
