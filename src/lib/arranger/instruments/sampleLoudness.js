/**
 * Sample sets are recorded at very different levels (FluidR3's notes sit
 * 15–20 dB below tonejs-instruments'), so each tune instrument is brought to
 * one loudness when its samples load.
 */
import { rmsLevel, toDecibels } from '../../audio/analysis/levels.js';

/** How loud a tune instrument's notes are made: a single guitar note measures about -10 (RMS over its first half second). */
export const TUNE_NOTE_LOUDNESS_DB = -10;
/** The part of a note that's measured: its attack and body, not the tail. */
const MEASURED_SECONDS = 0.5;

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
	const powers = buffers.map(measuredPower);
	if (eachNote) return powers.map((power) => gainToTarget(power));
	const averagePower = powers.reduce((sum, power) => sum + power, 0) / powers.length;
	return powers.map(() => gainToTarget(averagePower));
}

/** @param {number} power */
function gainToTarget(power) {
	return TUNE_NOTE_LOUDNESS_DB - toDecibels(Math.sqrt(power));
}

/** @param {import('tone').ToneAudioBuffer} buffer */
function measuredPower(buffer) {
	const samples = buffer.getChannelData(0);
	const length = Math.min(samples.length, Math.round(MEASURED_SECONDS * buffer.sampleRate));
	return rmsLevel(samples.subarray(0, length)) ** 2;
}
