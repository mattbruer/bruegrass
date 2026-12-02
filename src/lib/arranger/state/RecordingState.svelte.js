/**
 * Recording along with the band, and the open song's takes.
 *
 * Record: a count-in (the player's, playback/metronome/countIn.js), then the band plays the song (or the loop region)
 * once while the mic records onto the chosen track; it stops by itself at
 * the end, or when you press Stop. The take is saved on this device at once
 * (storage/songTakes.js), and from then on plays on its track's mixer channel
 * whenever the song plays. Recording again on a track keeps the old takes;
 * the newest is the one in use.
 *
 * Arming a lane opens its input (the mic, and the camera on an A/V lane)
 * and keeps it open, with a meter and a gain, so you can set your level
 * before you record; arming it again closes it. Record without arming opens
 * the input for the take only.
 *
 * Takes belong to a saved song, so a new song is saved before recording.
 */
import {
	addTake,
	deleteTake,
	listTakes,
	readTakeAudio,
	readTakeVideo,
	updateTake,
	useTake
} from '$lib/storage/songTakes.js';
import { downloadFile } from '$lib/utils/downloadFile.js';
import { settings } from '$lib/settings/settings.svelte.js';
import { slugify } from '$lib/utils/slugify.js';
import { RECORD_TRACKS, trackName } from '../takes/recordTracks.js';
import { freeTrack, takeLanes } from '../tracks/lanes.js';
import { partName, withPartName } from '../melody/partNames.js';
import { firstBar } from '../takes/takeTiming.js';
import { semitonesToFollow, soundingTonic } from '../takes/takeKey.js';
import { captureTake, openRecordInput } from '../takes/recordAlong.js';
import { rememberThisDevicesInputGain, thisDevicesInputGain } from '$lib/storage/thisDevice.js';
import { readAudioFile, takeAsWav } from '../takes/takeFiles.js';
import { forgetStretchSources } from '$lib/audio/stretch/stretchSource.js';
import { nativeContextOf } from '$lib/audio/nativeContext.js';
import { filmOffset } from '../takes/filmOffset.js';
import { monoAsStereoTap } from '$lib/audio/analysis/taps.js';
import { isFilmed, withFilmedLane } from '../video/songVideo.js';

/** Shorter takes are stopped too soon to be worth keeping (seconds). */
const SHORTEST_TAKE = 1;

/**
 * @typedef {import('$lib/storage/songTakes.js').TakeDocument} TakeDocument
 * @typedef {{
 *   input: import('../takes/recordAlong.js').RecordInput,
 *   capture: import('../takes/recordAlong.js').TakeCapture,
 *   songId: string, trackId: string, bpm: number, sounds: number | null,
 *   regionStart: number, barOne: number, started: boolean, filmStarted: number
 * }} Recording
 *   regionStart: where the recorded pass starts in the song (seconds);
 *   barOne: the audio-clock time of its bar 1; started: the recorder is running;
 *   filmStarted: the audio-clock time the camera started (an A/V lane)
 */

export class RecordingState {
	/** @type {import('./Arranger.svelte.js').Arranger} */
	#arranger;

	/** The track the next take goes on. */
	trackId = $state(RECORD_TRACKS[0].id);
	/** 'idle', 'starting' (opening the mic), 'recording', or 'saving'. */
	status = $state(/** @type {'idle' | 'starting' | 'recording' | 'saving'} */ ('idle'));
	/** A problem to show in the record panel. */
	problem = $state('');
	/** The open song's takes, oldest first. */
	takes = $state.raw(/** @type {TakeDocument[]} */ ([]));
	/** What the last recording knew about the input (for the panel). */
	lastInput = $state.raw(
		/** @type {{ name: string, bluetooth: boolean, delayMs: number } | null} */ (null)
	);
	/** The camera while an A/V lane's input is open (null: not filming), for a preview. */
	camera = $state.raw(/** @type {MediaStream | null} */ (null));
	/** The open input: the mic, its gain and meter (null: the mic is closed). */
	input = $state.raw(/** @type {import('../takes/recordAlong.js').RecordInput | null} */ (null));
	/** The open input's gain, in dB (remembered on this device for that input). */
	inputGainDb = $state(0);
	/** You armed a lane to listen: its input stays open between takes. */
	listening = $state(false);
	/** The open input as the armed track's mixer strip meters it (null: the mic is closed). */
	inputTap = $derived(this.input ? monoAsStereoTap(this.input.level.read) : null);

	isRecording = $derived(this.status === 'recording' || this.status === 'starting');
	/** The audio lanes on the Tracks page: record tracks with takes, or added and named. */
	lanes = $derived(
		takeLanes(
			this.takes,
			this.#arranger.song.partNames,
			this.#arranger.song.audioClips,
			this.#arranger.song.video.lanes,
			this.#arranger.arrangement.bpm,
			this.#arranger.arrangement.clock.secondsAt(this.#arranger.player.songStart)
		)
	);
	/** The A/V lanes: each one a tile in the video view. */
	filmedLanes = $derived(this.lanes.filter((lane) => lane.filmed));
	/** The lane Record records on: the one armed, else the first (null: no lanes yet). */
	armedTrack = $derived(
		this.lanes.some((lane) => lane.id === this.trackId) ? this.trackId : (this.lanes[0]?.id ?? null)
	);
	canAddLane = $derived(freeTrack(this.lanes) !== null);
	/** Tracks with something to play: their mixer strips show. (Made afresh on each change, never changed.) */
	tracksInUse = $derived(
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		new Set(this.lanes.filter((lane) => lane.clips.length > 0).map((lane) => lane.id))
	);

	#songId = /** @type {string | null} */ (null);
	/** The input being opened (null: none), so a close meanwhile can let go of it. */
	#opening = /** @type {Promise<import('../takes/recordAlong.js').RecordInput> | null} */ (null);
	/** Each take's audio, ready to play, by take id (made once; audio, not UI state). */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	#buffers = new Map();
	/** Each A/V take's film as a URL a <video> can play, by take id (made once; let go with the song). */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	#films = new Map();

	/** @param {import('./Arranger.svelte.js').Arranger} arranger */
	constructor(arranger) {
		this.#arranger = arranger;
		arranger.player.takesToPlay = (leaveOut) => this.#playable(leaveOut);
	}

	/**
	 * Show this song's takes (null: a new song, which has none).
	 * @param {string | null} songId
	 */
	async showSong(songId) {
		if (songId === this.#songId) return;
		this.stopListening();
		this.#songId = songId;
		this.#buffers.clear();
		this.#letGoOfFilms();
		import('tone').then((Tone) => forgetStretchSources(nativeContextOf(Tone)));
		this.takes = [];
		await this.#reload();
	}

	/** Read the open song's takes again (after takes arrive in a shared song). */
	async refreshTakes() {
		this.#buffers.clear();
		await this.#reload();
	}

	/**
	 * + Audio or + A/V: the next free record track, named, and armed to record on.
	 * @param {string} name
	 * @param {{ filmed?: boolean }} [options] filmed: an A/V lane, which films as it records
	 */
	addLane(name, { filmed = false } = {}) {
		const track = freeTrack(this.lanes);
		if (!track || !name.trim()) return;
		const { song } = this.#arranger;
		song.video = withFilmedLane(song.video, track.id, filmed);
		this.#name(track.id, name);
		this.trackId = track.id;
	}

	/**
	 * @param {string} trackId
	 * @param {string} name a blank one is refused: an empty lane without a name would go
	 */
	renameLane(trackId, name) {
		if (name.trim()) this.#name(trackId, name);
	}

	/** @param {string} trackId an empty lane: one with takes stays while it has them */
	removeLane(trackId) {
		const { song } = this.#arranger;
		song.video = withFilmedLane(song.video, trackId, false);
		this.#name(trackId, '');
		this.#arranger.parts.forget(trackId);
	}

	/** @param {string} trackId */
	laneName(trackId) {
		return partName(trackId, this.#arranger.song.partNames, trackName(trackId));
	}

	/** @param {string} trackId @param {string} name */
	#name(trackId, name) {
		const { song } = this.#arranger;
		song.partNames = withPartName(song.partNames, trackId, name);
	}

	/**
	 * The arm button: Record records on this lane, and its input opens so you
	 * can set your level. Pressed on the lane already listening, the input closes.
	 * @param {string} trackId
	 */
	async arm(trackId) {
		if (this.isRecording) return;
		if (trackId === this.armedTrack && this.listening) return this.stopListening();
		this.trackId = trackId;
		this.listening = true;
		this.problem = '';
		try {
			await this.#inputFor(trackId);
		} catch (problem) {
			this.listening = false;
			this.problem = problem instanceof Error ? problem.message : String(problem);
		}
	}

	/** Close the input (one that's recording closes when the take is saved). */
	stopListening() {
		this.listening = false;
		if (!this.isRecording) this.#closeInput();
	}

	/** @param {number} gainDb */
	setInputGain(gainDb) {
		this.inputGainDb = gainDb;
		if (!this.input) return;
		this.input.level.setGainDb(gainDb);
		rememberThisDevicesInputGain(this.input.inputName, gainDb);
	}

	/**
	 * The input for this lane, opened if need be (again if the open one films and
	 * this lane doesn't, or the other way round). Null: it was closed while opening.
	 * @param {string} trackId
	 */
	async #inputFor(trackId) {
		const filming = isFilmed(this.#arranger.song.video, trackId);
		if (this.input?.filming === filming) return this.input;
		this.#closeInput();
		const Tone = await import('tone');
		const opening = openRecordInput(Tone, null, {
			filming,
			cameraId: settings.video.camera,
			gainFor: thisDevicesInputGain
		});
		this.#opening = opening;
		const input = await opening.finally(() => {
			if (this.#opening === opening) this.#opening = null;
		});
		if (this.#opening !== null || (!this.listening && !this.isRecording)) {
			input.close(); // closed (or another opened) while this one opened
			return null;
		}
		this.input = input;
		this.inputGainDb = thisDevicesInputGain(input.inputName);
		this.camera = input.camera;
		addEventListener('visibilitychange', this.#closeWhenHidden);
		return input;
	}

	#closeInput() {
		this.#opening = null;
		removeEventListener('visibilitychange', this.#closeWhenHidden);
		this.input?.close();
		this.input = null;
		this.camera = null;
	}

	/** After a take: the input stays open only if you armed the lane to listen. */
	#afterTake() {
		if (!this.listening) this.#closeInput();
	}

	// Switching apps on a phone: let go of the mic and camera (a take stops and saves itself)
	#closeWhenHidden = () => {
		if (document.visibilityState === 'hidden' && !this.isRecording) this.stopListening();
	};

	async record() {
		const { player, song, arrangement, loop } = this.#arranger;
		const trackId = this.armedTrack;
		if (this.isRecording || !trackId) return;
		await song.keepAsYourOwn(); // a take belongs to a song: a template becomes yours here
		const songId = /** @type {string} */ (song.savedId);
		this.problem = '';
		this.status = 'starting';

		/** @type {import('../takes/recordAlong.js').TakeCapture | null} */
		let capture = null;
		try {
			const input = await this.#inputFor(trackId);
			if (!input) throw new Error('The mic was closed before the take started.');
			capture = await captureTake(input);
			await capture.video?.start();
			const regionStart = arrangement.clock.secondsAt(loop.startInSong);
			/** @type {Recording} */
			const recording = {
				input,
				capture,
				songId,
				trackId,
				regionStart,
				bpm: arrangement.bpm,
				sounds: this.#tonicNow(),
				barOne: 0,
				started: false,
				filmStarted: input.audio.currentTime
			};

			await player.play({
				countIn: true,
				passes: 1,
				leaveOutTrack: trackId,
				onStop: () => this.#finish(recording)
			});
			const playback = player.playback;
			if (!playback) throw new Error(player.problem || 'The band couldn’t start.');
			recording.barOne = playback.barOne;
			capture.recorder.start(player.countInAt);
			recording.started = true;

			addEventListener('visibilitychange', this.#stopWhenHidden);
			this.status = 'recording';
		} catch (problem) {
			capture?.dispose();
			this.status = 'idle';
			this.#afterTake();
			this.problem = problem instanceof Error ? problem.message : String(problem);
		}
	}

	stop() {
		this.#arranger.player.stop();
	}

	// Switching apps on a phone: keep what's been recorded so far
	#stopWhenHidden = () => {
		if (document.visibilityState === 'hidden') this.stop();
	};

	/**
	 * The band has stopped: save the take.
	 * @param {Recording} recording
	 */
	async #finish({
		input,
		capture,
		songId,
		trackId,
		regionStart,
		bpm,
		sounds,
		barOne,
		started,
		filmStarted
	}) {
		removeEventListener('visibilitychange', this.#stopWhenHidden);
		if (!started) return; // stopped before it began: record() lets go of the take
		this.status = 'saving';
		try {
			const take = await capture.recorder.stop();
			const picture = input.camera?.getVideoTracks()[0]?.getSettings();
			const film = (await capture.video?.stop()) ?? null;
			const seconds = (take.channels[0]?.length ?? 0) / take.sampleRate;
			this.lastInput = {
				name: input.inputName,
				bluetooth: input.bluetooth,
				delayMs: Math.round(input.roundTrip * 1000)
			};
			if (seconds < SHORTEST_TAKE) return;
			await addTake(
				{
					songId,
					trackId,
					from: 'recording',
					fileName: '',
					bpm,
					sounds,
					sampleRate: take.sampleRate,
					seconds,
					// The mic hears you a round trip after the band played: move the take back by it
					startsAt: regionStart + (take.startTime - barOne) - input.roundTrip,
					nudgeMs: 0,
					latencyMs: Math.round(input.roundTrip * 1000),
					video: film
						? {
								type: film.type,
								offset: await filmOffset(film, take, filmStarted, input.audio),
								nudgeMs: 0,
								width: picture?.width ?? 0,
								height: picture?.height ?? 0
							}
						: null
				},
				take.channels,
				film
			);
			if (songId === this.#songId) {
				await this.#reload();
				this.#playWhole(trackId);
			}
		} catch (problem) {
			this.problem = `The take couldn’t be saved: ${problem instanceof Error ? problem.message : problem}`;
		} finally {
			capture.dispose();
			this.status = 'idle';
			this.#afterTake();
		}
	}

	/**
	 * Add a take from a file someone sent (a take file from this app starts
	 * one bar before bar 1, so it lines up).
	 * @param {File} file
	 * @param {string} trackId the audio lane it goes on
	 */
	async addFromFile(file, trackId) {
		const { song, arrangement } = this.#arranger;
		await song.keepAsYourOwn();
		this.problem = '';
		try {
			const Tone = await import('tone');
			const { channels, sampleRate } = await readAudioFile(file, Tone.getContext().rawContext);
			const bar = firstBar(arrangement.sections, arrangement.bpm);
			await addTake(
				{
					songId: song.savedId,
					trackId,
					from: 'file',
					fileName: file.name,
					bpm: arrangement.bpm,
					sounds: this.#tonicNow(),
					sampleRate,
					seconds: channels[0].length / sampleRate,
					startsAt: -bar.seconds,
					nudgeMs: 0,
					latencyMs: 0
				},
				channels
			);
			await this.#reload();
			this.#playWhole(trackId);
			this.#arranger.player.restartIfPlaying();
		} catch (problem) {
			this.problem = `That file couldn’t be read as audio: ${problem instanceof Error ? problem.message : problem}`;
		}
	}

	/** @param {TakeDocument} take */
	async download(take) {
		const channels = await readTakeAudio(take.id);
		if (!channels) return;
		const bar = firstBar(this.#arranger.arrangement.sections, take.bpm);
		const name = [this.#arranger.song.name, this.laneName(take.trackId), `${take.bpm}bpm`]
			.map(slugify)
			.join('-');
		downloadFile(takeAsWav(take, channels, bar.seconds), `${name}.wav`, 'audio/wav');
	}

	/**
	 * Move a take earlier (negative) or later by ear.
	 * @param {TakeDocument} take
	 * @param {number} changeMs
	 */
	async nudge(take, changeMs) {
		await updateTake({ ...take, nudgeMs: take.nudgeMs + changeMs });
		await this.#reload();
		this.#arranger.player.restartIfPlaying();
	}

	/**
	 * Move an A/V take's picture later (negative: earlier) by eye, for a camera's own delay.
	 * @param {TakeDocument} take
	 * @param {number} changeMs
	 */
	async nudgeFilm(take, changeMs) {
		if (!take.video) return;
		await updateTake({ ...take, video: { ...take.video, nudgeMs: take.video.nudgeMs + changeMs } });
		await this.#reload();
	}

	/** @param {TakeDocument} take make it the one its track plays, whole (Undo brings back the lane's edit) */
	async use(take) {
		await useTake(take);
		await this.#reload();
		this.#playWhole(take.trackId);
		this.#arranger.player.restartIfPlaying();
	}

	/**
	 * The lane plays its take in use, whole: its clips are forgotten (Undo brings them back).
	 * @param {string} trackId
	 */
	#playWhole(trackId) {
		const { song, history } = this.#arranger;
		if (!song.audioClips[trackId]) return;
		history.edit(() => {
			song.audioClips = Object.fromEntries(
				Object.entries(song.audioClips).filter(([id]) => id !== trackId)
			);
		});
	}

	/** @param {TakeDocument} take */
	async remove(take) {
		if (!confirm(`Delete this take from ${this.laneName(take.trackId)}? This can’t be undone.`))
			return;
		await deleteTake(take.id);
		this.#buffers.delete(take.id);
		const film = this.#films.get(take.id);
		if (film) URL.revokeObjectURL(film);
		this.#films.delete(take.id);
		await this.#reload();
		this.#arranger.player.restartIfPlaying();
	}

	async #reload() {
		this.takes = this.#songId ? await listTakes(this.#songId) : [];
	}

	/** The song's tonic as it sounds now (takes follow it). */
	#tonicNow() {
		const { arrangement } = this.#arranger;
		return soundingTonic(arrangement.key, arrangement.pitchShift);
	}

	/**
	 * Every audio lane's clips, as audio ready to play.
	 * @param {string | null} leaveOut a track to leave out (the one being recorded on)
	 * @returns {Promise<import('../takes/playTakes.js').PlayableClip[]>}
	 */
	async #playable(leaveOut) {
		const clips = this.lanes.filter((lane) => lane.id !== leaveOut).flatMap((lane) => lane.clips);
		const ready = [];
		for (const { clip, take, start, end, stretch } of clips) {
			const buffer = await this.audioOf(take);
			if (!buffer) continue;
			ready.push({
				trackId: take.trackId,
				takeId: take.id,
				buffer,
				start,
				from: clip.from,
				seconds: end - start,
				speed: 1 / stretch,
				semitones: semitonesToFollow(take, this.#tonicNow()),
				gain: clip.gain,
				fadeIn: clip.fadeIn * stretch,
				fadeOut: clip.fadeOut * stretch
			});
		}
		return ready;
	}

	/**
	 * An A/V take's film, as a URL for a <video> (null: sound only, or it's gone).
	 * @param {TakeDocument} take
	 * @returns {Promise<string | null>}
	 */
	async filmOf(take) {
		if (!take.video) return null;
		const kept = this.#films.get(take.id);
		if (kept) return kept;
		const film = await readTakeVideo(take.id);
		if (!film) return null;
		const url = URL.createObjectURL(film);
		this.#films.set(take.id, url);
		return url;
	}

	#letGoOfFilms() {
		for (const url of this.#films.values()) URL.revokeObjectURL(url);
		this.#films.clear();
	}

	/**
	 * A take's audio, ready to play (null: it's gone).
	 * @param {TakeDocument} take
	 * @returns {Promise<AudioBuffer | null>}
	 */
	async audioOf(take) {
		const kept = this.#buffers.get(take.id);
		if (kept) return kept;
		const channels = await readTakeAudio(take.id);
		if (!channels) return null;
		const Tone = await import('tone');
		const audio = Tone.getContext().rawContext;
		const buffer = audio.createBuffer(channels.length, channels[0].length, take.sampleRate);
		channels.forEach((channel, index) => buffer.copyToChannel(channel, index));
		this.#buffers.set(take.id, buffer);
		return buffer;
	}
}
