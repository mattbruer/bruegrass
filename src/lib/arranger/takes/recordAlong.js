/**
 * Recording along with the band, in two parts:
 *
 * - The input (`openRecordInput`): the mic (and the camera, on an A/V lane),
 *   its gain and its meter, opened in the band's own audio context (Tone's),
 *   so a take and the band share one sample clock and line up to the sample,
 *   give or take the delay measured here. It stays open while a lane is
 *   armed, so you can set your level before you record.
 * - A take (`captureTake`): the recorder (and the film), made fresh for each
 *   take from the open input, and let go of when it's saved.
 *
 * Nothing goes to the headphones from the mic (no monitoring): you hear
 * yourself with one ear off, or through an audio interface's own monitoring.
 *
 * Open the input from a tap (browsers need one before the mic starts), and
 * close it when you're done: that lets go of the mic.
 */
import { openMicInput } from '$lib/audio/recording/micInput.js';
import { holdForMic } from '$lib/audio/audioSession.js';
import { keepAwake } from '$lib/audio/keepAwake.js';
import { nativeContextOf } from '$lib/audio/nativeContext.js';
import { createInputLevel } from '$lib/audio/recording/inputLevel.js';
import { createTakeRecorder } from '$lib/audio/recording/takeRecorder.js';
import { createWorkletNode } from '../../audio/worklets/worklets.js';
import { cameraConstraints } from '$lib/video/camera.js';
import { createVideoRecorder } from '$lib/video/videoRecorder.js';
import { cameraReady } from '$lib/video/cameraReady.js';

/** Input names that mean Bluetooth: a long delay, and call-quality sound. */
const BLUETOOTH_NAMES = /airpods|bluetooth|hands-?free|beats|buds/i;

/**
 * @param {typeof import('tone')} Tone
 * @param {string | null} deviceId which input (null: the device's default)
 * @param {{ filming?: boolean, cameraId?: string | null, gainFor?: (inputName: string) => number }} [options]
 *   filming: an A/V lane, with the camera (cameraId: which; null: the front camera);
 *   gainFor: the gain (dB) to start this input at, by its name
 */
export async function openRecordInput(
	Tone,
	deviceId,
	{ filming = false, cameraId = null, gainFor = () => 0 } = {}
) {
	const releaseSession = holdForMic(); // iPhone/iPad: before anything is awaited, while still in the tap
	// The clock must run the whole time: the meter reads it, and the film's start is read from it
	const letGoOfClock = keepAwake(nativeContextOf(Tone));
	const audio = /** @type {AudioContext} */ (/** @type {unknown} */ (Tone.getContext().rawContext));
	const mic = await Tone.start()
		.then(() =>
			openMicInput(audio, deviceId, {
				channels: 1,
				camera: filming ? cameraConstraints(cameraId) : null
			})
		)
		.catch((problem) => {
			releaseSession();
			letGoOfClock();
			throw problem;
		});
	const level = createInputLevel(audio, mic.source, gainFor(mic.label));
	try {
		if (filming) await cameraReady(mic.stream); // or the film's picture starts late against its sound
	} catch (problem) {
		close();
		throw problem;
	}

	function close() {
		level.dispose();
		mic.close();
		releaseSession();
		letGoOfClock();
	}

	return {
		Tone,
		audio,
		level,
		filming,
		/** The whole stream: the mic, and the camera on an A/V lane (for the film and a preview). */
		stream: mic.stream,
		/** The camera, for a preview (null: not filming). */
		camera: filming ? mic.stream : null,
		inputName: mic.label,
		/** Bluetooth headphones' mic: worth a warning. */
		bluetooth: BLUETOOTH_NAMES.test(mic.label),
		/** How late the take is, from what the browser reports (seconds). */
		roundTrip: outputLatency(audio) + mic.latency,
		close
	};
}

/** @typedef {Awaited<ReturnType<typeof openRecordInput>>} RecordInput */

/**
 * A take's recorder (and film, on an A/V lane), from the open input. Dispose
 * of it once the take is saved; the input stays open.
 * @param {RecordInput} input
 */
export async function captureTake(input) {
	const { Tone, audio, level, filming, stream } = input;
	const recorder = await createTakeRecorder(audio, level.output, 1, (options) =>
		createWorkletNode(Tone, 'take-recorder', options)
	);
	const video = filming ? createVideoRecorder(stream) : null;
	return {
		recorder,
		/** Films the take (null: an audio lane). */
		video,
		dispose() {
			video?.dispose();
			recorder.dispose();
		}
	};
}

/** @typedef {Awaited<ReturnType<typeof captureTake>>} TakeCapture */

/**
 * The delay from the audio clock to the headphones. Browsers that don't
 * report it give the smaller part they do know (the context's own buffer).
 * @param {AudioContext} audio
 */
function outputLatency(audio) {
	return audio.outputLatency || audio.baseLatency || 0;
}
