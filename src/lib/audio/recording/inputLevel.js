/**
 * An input's gain and its meter, between the mic and whatever records it:
 *
 *   mic ─ gain ─┬─ (the recorder connects here)
 *               └─ analyser   (the input meter reads it)
 *
 * The gain is for a mic with no knob (an iPad's, a laptop's); with an audio
 * interface, its own gain knob is the one to turn, and this stays at 0 dB.
 */

/** Samples the meter reads per frame: a little over a 60 Hz frame at 48 kHz, so no peak slips between frames. */
const METER_WINDOW = 1024;

/** How far the gain goes, in dB. A quiet built-in mic needs a lot of boost. */
export const INPUT_GAIN_RANGE = Object.freeze({ min: -12, max: 36 });

/**
 * @param {BaseAudioContext} context
 * @param {AudioNode} source the mic
 * @param {number} gainDb where the gain starts
 */
export function createInputLevel(context, source, gainDb) {
	const gain = context.createGain();
	const analyser = context.createAnalyser();
	analyser.fftSize = METER_WINDOW;
	source.connect(gain);
	gain.connect(analyser);
	const samples = new Float32Array(METER_WINDOW); // reused every frame: no garbage while you play

	/** @param {number} db */
	function setGainDb(db) {
		gain.gain.setTargetAtTime(10 ** (db / 20), context.currentTime, 0.01);
	}
	setGainDb(gainDb);

	return {
		/** What to record: the mic after the gain. */
		output: /** @type {AudioNode} */ (gain),
		setGainDb,

		/** The latest samples after the gain (for the meter, -1 to 1). */
		read() {
			analyser.getFloatTimeDomainData(samples);
			return samples;
		},

		dispose() {
			source.disconnect(gain);
			gain.disconnect();
		}
	};
}

/** @typedef {ReturnType<typeof createInputLevel>} InputLevel */
