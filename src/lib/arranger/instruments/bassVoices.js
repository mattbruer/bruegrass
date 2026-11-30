/**
 * What the bass part can be played on: the upright (our synth, upright.js)
 * or a tune instrument's samples (tuneInstruments.js), chosen on the Bass
 * strip and saved with the mix as the bass channel's `instrument`. A new
 * voice is one entry. How they're played: bassPlayer.js. The band's own
 * line is written in the voice's range (bassline.js), at the bottom of it.
 */
import { CELLO_RANGE, UPRIGHT_RANGE } from './instrumentRanges.js';

/**
 * @typedef {{
 *   id: string, name: string, short: string, instrument?: string,
 *   range: import('./instrumentRanges.js').RowRange, levelDb: number
 * }} BassVoice
 *   short: on the strip, which has room for about ten letters;
 *   instrument: the tune instrument it plays on (none: the upright synth);
 *   range: where it can play (instrumentRanges.js);
 *   levelDb: brings it to where the bass sits at unity gain (BASS_UNDER_GUITAR_DB)
 */

/*
 * At unity, every voice is measured to sit this far under the guitar
 * (K-weighted, as the loudness meter hears; two example songs), so unity
 * sounds right and the fader has room either way. Measured 2026-11-28:
 * guitar -13.3, synth upright -21.2, pizz bass -17.1, pizz cello -13.4 LUFS
 * at 0 dB; each `levelDb` is the difference. Pizz bass and cello moved
 * +0.9 and -3.4 dB on 2026-11-29, when their notes were evened out by what's
 * heard of each (sampleLoudness.js), so they're counted as -16.2 and -16.8.
 */
const BASS_UNDER_GUITAR_DB = 3;

/** @type {BassVoice[]} */
export const BASS_VOICES = [
	{
		id: 'upright',
		name: 'Upright bass (synth)',
		short: 'Upright',
		range: UPRIGHT_RANGE,
		levelDb: 21.2 - 13.3 - BASS_UNDER_GUITAR_DB
	},
	{
		id: 'bass-pizz',
		name: 'Upright bass, plucked (recorded)',
		short: 'Pizz bass',
		instrument: 'bass-pizz',
		range: UPRIGHT_RANGE,
		levelDb: 16.2 - 13.3 - BASS_UNDER_GUITAR_DB
	},
	{
		id: 'cello-pizz',
		name: 'Cello, plucked',
		short: 'Pizz cello',
		instrument: 'cello-pizz',
		range: CELLO_RANGE,
		levelDb: 16.8 - 13.3 - BASS_UNDER_GUITAR_DB
	}
];

export const DEFAULT_BASS_VOICE = 'bass-pizz';

/**
 * The voice with this id, or the default (no id, or one not in the list).
 * @param {string | undefined} id
 * @returns {BassVoice}
 */
export function bassVoiceOf(id) {
	return (
		BASS_VOICES.find((voice) => voice.id === id) ??
		/** @type {BassVoice} */ (BASS_VOICES.find((voice) => voice.id === DEFAULT_BASS_VOICE))
	);
}

/**
 * The bass channel's voice, from a mix (the live mixer's or a saved one).
 * @param {{ id: string, instrument?: string }[]} channels
 * @returns {BassVoice}
 */
export function bassVoiceIn(channels) {
	return bassVoiceOf(channels.find((channel) => channel.id === 'bass')?.instrument);
}
