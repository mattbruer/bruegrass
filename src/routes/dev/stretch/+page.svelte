<script>
	/**
	 * Dev check: does the stretch-source worklet (takes following the tempo
	 * and key) put out sound in this browser? Plays a 440 Hz tone through it
	 * at a few speeds and shifts and shows how loud each comes out, and any
	 * error. Made for Safari, whose console isn't reachable from here.
	 */
	import { loadNativeWorklet } from '$lib/audio/worklets/worklets.js';
	import { prepareStretchSources, startStretchSource } from '$lib/audio/stretch/stretchSource.js';
	import { keptOpen, nativeContextOf, nativeNodeOf } from '$lib/audio/nativeContext.js';

	const CASES = [
		{ speed: 1, semitones: 2 },
		{ speed: 0.5, semitones: 0 },
		{ speed: 0.8, semitones: -5 }
	];
	const SECONDS = 1;

	let lines = $state(/** @type {string[]} */ ([]));

	/** @param {string} line */
	function say(line) {
		lines = [...lines, line];
	}

	async function run() {
		lines = [];
		try {
			const audio = new AudioContext();
			await audio.resume();
			say(`context: ${audio.sampleRate} Hz, ${audio.state}`);
			await loadNativeWorklet(audio, 'stretch-source');
			say('worklet loaded');
			const buffer = tone(audio);
			for (const [index, { speed, semitones }] of CASES.entries()) {
				const meter = audio.createAnalyser();
				const quiet = audio.createGain();
				quiet.gain.value = 0.05;
				meter.connect(quiet).connect(audio.destination);
				const at = audio.currentTime + 0.2;
				const source = startStretchSource(audio, {
					key: `test-${Date.now()}-${index}`,
					buffer,
					from: 0.5,
					speed,
					semitones,
					at,
					duration: SECONDS
				});
				source.node.onprocessorerror = () => say('processor error');
				source.node.connect(meter);
				await wait((SECONDS / 2 + 0.2) * 1000);
				say(`speed ${speed}, ${semitones} semitones: level ${level(meter).toFixed(3)}`);
				await wait((SECONDS / 2) * 1000);
				meter.disconnect();
			}
			await audio.close();
			say('done');
		} catch (error) {
			say(`error: ${error instanceof Error ? error.message : String(error)}`);
		}
	}

	/** The same, wired as the takes are (playTakes.js): in Tone's context, into a gain made there. */
	/** @param {boolean} keepOpen with the fix (keptOpen) */
	async function runInTone(keepOpen) {
		lines = [];
		try {
			const Tone = await import('tone');
			await Tone.start();
			const raw = /** @type {any} */ (Tone.getContext().rawContext);
			const native = nativeContextOf(Tone);
			say(
				`Tone's context: ${raw.constructor.name}, native ${native.constructor.name}, same: ${raw === native}`
			);
			await prepareStretchSources(native);
			say('worklet loaded');
			const buffer = tone(native);
			for (const [index, { speed, semitones }] of CASES.entries()) {
				const gain = raw.createGain();
				const meter = raw.createAnalyser();
				gain.connect(meter);
				Tone.connect(gain, Tone.getDestination());
				Tone.getDestination().volume.value = -26;
				const at = raw.currentTime + 0.2;
				const source = startStretchSource(native, {
					key: `tone-${Date.now()}-${index}`,
					buffer,
					from: 0.5,
					speed,
					semitones,
					at,
					duration: SECONDS
				});
				source.node.onprocessorerror = () => say('processor error');
				const into = nativeNodeOf(gain);
				say(
					`level: ${gain.constructor.name} → native ${into.constructor.name}, context same: ${into.context === native}`
				);
				source.node.connect(into);
				if (keepOpen) keptOpen(gain, at, at + SECONDS);
				const direct = native.createAnalyser();
				source.node.connect(direct);
				say(
					`state ${raw.state}/${native.state}, time ${raw.currentTime.toFixed(3)}/${native.currentTime.toFixed(3)}`
				);
				await wait((SECONDS / 2 + 0.2) * 1000);
				say(
					`speed ${speed}, ${semitones} semitones: worklet ${level(direct).toFixed(3)}, after the gain ${level(meter).toFixed(3)}`
				);
				await wait((SECONDS / 2) * 1000);
				gain.disconnect();
			}
			say('done');
		} catch (error) {
			say(`error: ${error instanceof Error ? error.message : String(error)}`);
		}
	}

	/** @param {BaseAudioContext} audio a 440 Hz tone, 4 s, mono */
	function tone(audio) {
		const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
		const data = buffer.getChannelData(0);
		for (let i = 0; i < data.length; i++)
			data[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / audio.sampleRate);
		return buffer;
	}

	/** @param {AnalyserNode} meter */
	function level(meter) {
		const samples = new Float32Array(meter.fftSize);
		meter.getFloatTimeDomainData(samples);
		return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
	}

	/** @param {number} ms */
	function wait(ms) {
		return new Promise((done) => setTimeout(done, ms));
	}
</script>

<main class="p-6">
	<h1>Stretch source check</h1>
	<button type="button" class="ui-button px-4 py-2" onclick={run}>Run</button>
	<button type="button" class="ui-button px-4 py-2" onclick={() => runInTone(false)}
		>Run in Tone</button
	>
	<button type="button" class="ui-button px-4 py-2" onclick={() => runInTone(true)}
		>Run in Tone, kept open</button
	>
	<pre id="results">{lines.join('\n')}</pre>
</main>
