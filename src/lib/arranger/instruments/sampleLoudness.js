/**
 * Sample sets are recorded at very different levels (FluidR3's notes sit
 * 15–20 dB below tonejs-instruments'), so each tune instrument is brought to
 * one loudness when its samples load.
 */
import { rmsLevel, toDecibels } from '../../audio/analysis/levels.js';
import { kWeighted } from '../../audio/output/kWeighting.js';
import { soundStart } from './soundStart.js';

/** How loud a tune instrument's notes are made: a single guitar note measures about -10 (RMS over its first half second). */
export const TUNE_NOTE_LOUDNESS_DB = -10;
/** The part of a note that's measured: its attack and body, not the tail. */
const MEASURED_SECONDS = 0.5;
/**
 * An uneven set's notes are evened out by what's heard of each in a song:
 * its first quarter second from the strike, both sides mixed, as the
 * loudness meter hears it. (Measured on the left side over half a second,
 * the upright's notes came out up to 6 dB apart.)
 */
const HEARD_SECONDS = 0.25;

/**
 * The gain (dB) for each sample that brings the set to TUNE_NOTE_LOUDNESS_DB:
 * one gain for them all (the set's average, keeping how its notes differ),
 * or with `eachNote`, a gain per sample (for a set recorded unevenly, whose
 * quiet notes would otherwise drop out).
 * @param {import('tone').ToneAudioBuffer[]} buffers
 * @param {{ eachNote?: boolean }} [options]
 * @returns {number[]} one per buffer
 */
export function levelMatchDb(buffers, { eachNote = false } = {}) {
	if (eachNote) return buffers.map((buffer) => TUNE_NOTE_LOUDNESS_DB - heardDb(buffer));
	const powers = buffers.map(measuredPower);
	const averagePower = powers.reduce((sum, power) => sum + power, 0) / powers.length;
	return powers.map(() => TUNE_NOTE_LOUDNESS_DB - toDecibels(Math.sqrt(averagePower)));
}

/** @param {import('tone').ToneAudioBuffer} buffer */
function measuredPower(buffer) {
	const samples = buffer.getChannelData(0);
	const length = Math.min(samples.length, Math.round(MEASURED_SECONDS * buffer.sampleRate));
	return rmsLevel(samples.subarray(0, length)) ** 2;
}

/** @param {import('tone').ToneAudioBuffer} buffer */
function heardDb(buffer) {
	const from = Math.round(soundStart(buffer) * buffer.sampleRate);
	const to = from + Math.round(HEARD_SECONDS * buffer.sampleRate);
	const heard = kWeighted(asMono(buffer), buffer.sampleRate).subarray(from, to);
	return toDecibels(rmsLevel(heard));
}

/**
 * Both sides mixed, as a mono channel plays the sample: the VSCO notes were
 * miked in stereo, and one side can be 6 dB louder than the other, a
 * different side from note to note.
 * @param {import('tone').ToneAudioBuffer} buffer
 */
function asMono(buffer) {
	const sides = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
	const mono = new Float32Array(buffer.length);
	for (const side of sides) for (let i = 0; i < mono.length; i++) mono[i] += side[i] / sides.length;
	return mono;
}
