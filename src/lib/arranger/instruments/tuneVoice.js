/**
 * A tune instrument (tuneInstruments.js) ready to play into a channel: each
 * note is the nearest sample, pitched to the note. Its samples load once
 * per page and are shared by every voice on that instrument; a note asked
 * for before they've arrived is left out (`loadTuneSamples` waits for them).
 */
import { loadBuffer } from './band.js';
import { SAMPLE_SETS, holdsNotes } from './tuneInstruments.js';
import { CROSSFADE, heldPieces } from './heldNote.js';
import { levelMatchDb } from './sampleLoudness.js';
import { startOnTheBeat } from './soundStart.js';

/** Seconds a note fades out when it ends, or when the same pitch is struck again. */
const RELEASE = 0.15;
const DAMP = 0.02;
/** A note started afresh: its whole attack, no fade-in. */
const FRESH = { skip: 0, attack: 0 };

/**
 * Loaded, by instrument id; each sample's `gainDb` brings the set to one loudness (sampleLoudness.js).
 * @type {Map<string, { midi: number, buffer: import('tone').ToneAudioBuffer, gainDb: number }[]>}
 */
const loaded = new Map();

/**
 * Load an instrument's samples (once).
 * @param {typeof import('tone')} Tone
 * @param {import('./tuneInstruments.js').TuneInstrument} instrument
 */
export async function loadTuneSamples(Tone, instrument) {
	if (loaded.has(instrument.id)) return;
	const { url } = SAMPLE_SETS[instrument.set];
	const buffers = await Promise.all(
		instrument.notes.map((midi) => loadBuffer(Tone, url(instrument.folder, midi)))
	);
	const gains = levelMatchDb(buffers, { eachNote: instrument.uneven });
	const samples = instrument.notes.map((midi, i) => ({
		midi,
		buffer: buffers[i],
		gainDb: gains[i]
	}));
	loaded.set(instrument.id, samples);
}

/**
 * @param {typeof import('tone')} Tone
 * @param {import('./tuneInstruments.js').TuneInstrument} instrument
 * @param {import('tone').InputNode} destination
 * @param {{ live?: boolean }} [options] live: let each note's player go when it ends
 *   (not offline, where Tone reports a player stopped before it has played: band.js)
 */
export function createTuneVoice(Tone, instrument, destination, { live = true } = {}) {
	/** @type {Set<import('tone').Player>} */
	const players = new Set();
	/** @type {Map<number, import('tone').Player[]>} the last note on each pitch (its pieces: heldNote.js) */
	const lastOn = new Map();
	const pending = loadTuneSamples(Tone, instrument).catch(console.error);

	return {
		/** Resolves when its samples have loaded. */
		ready: pending,

		/**
		 * @param {number} midi the pitch as the piano roll shows it, which is what sounds
		 * @param {number} duration seconds
		 * @param {number} time audio-clock time
		 * @param {number} levelDb the note's level as the guitar would play it
		 * @param {{ skip: number, attack: number }} [touch] how the note starts (articulation.js):
		 *   skip: seconds of the sample after its attack left out (a slurred note: not started afresh);
		 *   attack: seconds of fade-in
		 */
		play(midi, duration, time, levelDb, touch = FRESH) {
			const samples = loaded.get(instrument.id);
			if (!samples) return;
			const nearest = samples.reduce((best, each) =>
				Math.abs(each.midi - midi) < Math.abs(best.midi - midi) ? each : best
			);
			for (const player of lastOn.get(midi) ?? []) player.stop(Math.max(0, time - DAMP));

			const rate = 2 ** ((midi - nearest.midi) / 12);
			const pieces = holdsNotes(instrument)
				? heldPieces(duration, nearest.buffer.duration / rate)
				: [{ at: 0, offset: 0, length: duration }];
			/** @type {import('tone').Player[]} */
			const note = [];
			pieces.forEach((piece, i) => {
				const [first, last] = [i === 0, i === pieces.length - 1];
				const player = new Tone.Player({
					url: nearest.buffer,
					volume: nearest.gainDb + instrument.volumeDb + levelDb,
					fadeIn: first ? touch.attack : CROSSFADE,
					fadeOut: last ? RELEASE : CROSSFADE,
					playbackRate: rate
				}).connect(/** @type {any} */ (destination));
				if (live)
					player.onstop = () => {
						players.delete(player);
						if (last && lastOn.get(midi) === note) lastOn.delete(midi);
						player.dispose();
					};
				players.add(player);
				note.push(player);
				if (!first) player.start(time + piece.at, piece.offset * rate);
				else if (instrument.struck || touch.skip > 0)
					startOnTheBeat(player, nearest.buffer, time, touch.skip, rate);
				else player.start(time);
				player.stop(time + piece.at + piece.length);
			});
			lastOn.set(midi, note);
		},

		/** Stop at once and let go of the players. */
		stop() {
			for (const player of players) {
				try {
					player.stop();
				} catch {
					// already stopped
				}
				player.dispose();
			}
			players.clear();
			lastOn.clear();
		}
	};
}
