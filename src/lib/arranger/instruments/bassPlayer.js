/**
 * The bass part played on its voice (bassVoices.js): the upright synth, or
 * a tune instrument's samples, through the voice's own level (`levelDb`).
 * Either way it takes the part's notes (upright.js `UprightNote`) at the
 * pitch the piano roll shows.
 */
import { createUpright } from './upright.js';
import { createTuneVoice } from './tuneVoice.js';
import { tuneInstrument } from './tuneInstruments.js';

/** Milliseconds a stopped voice's level stays, so its fade-out isn't cut. */
const LET_GO_AFTER_MS = 300;

/**
 * @typedef {{
 *   ready: Promise<unknown>,
 *   play: (note: import('./upright.js').UprightNote, time: number) => void,
 *   stop: () => void
 * }} BassPlayer
 *   ready: resolves when its samples have loaded (at once for the synth)
 */

/**
 * @param {typeof import('tone')} Tone
 * @param {import('tone').InputNode} destination
 * @param {import('./bassVoices.js').BassVoice} voice
 * @param {{ live?: boolean }} [options] as createTuneVoice's
 * @returns {BassPlayer}
 */
export function createBassPlayer(Tone, destination, voice, { live = true } = {}) {
	const level = new Tone.Volume(voice.levelDb).connect(/** @type {any} */ (destination));
	const player = voicePlayer(Tone, level, voice, live);
	return {
		...player,
		stop() {
			player.stop();
			setTimeout(() => level.dispose(), LET_GO_AFTER_MS);
		}
	};
}

/**
 * @param {typeof import('tone')} Tone
 * @param {import('tone').InputNode} output
 * @param {import('./bassVoices.js').BassVoice} voice
 * @param {boolean} live
 * @returns {BassPlayer}
 */
function voicePlayer(Tone, output, voice, live) {
	if (!voice.instrument) {
		const upright = createUpright(Tone, output);
		return { ready: Promise.resolve(), play: upright.play, stop: upright.stop };
	}
	const samples = createTuneVoice(Tone, tuneInstrument(voice.instrument), output, { live });
	return {
		ready: samples.ready,
		play: (note, time) => samples.play(note.pitch, note.duration, time, velocityDb(note.velocity)),
		stop: () => samples.stop()
	};
}

/** @param {number} velocity 0 to 1 */
function velocityDb(velocity) {
	return 20 * Math.log10(Math.max(velocity, 0.01));
}
