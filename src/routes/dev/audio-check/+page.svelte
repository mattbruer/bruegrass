<script>
	/**
	 * Dev check: which part of our audio crackles in this browser? A sine
	 * tone played through more and more of the arranger's chain (plain Web
	 * Audio, Tone, the output stage's worklets, the reverb, the whole mixer),
	 * with the context's numbers and, each second, how far the audio clock
	 * kept up with the wall clock and the page's longest stall. Made for the
	 * iPad, whose console isn't reachable from here. Worklets need https.
	 */
	import { onDestroy } from 'svelte';
	import { createOutputStage } from '$lib/audio/output/createOutputStage.js';
	import { createReverb } from '$lib/audio/reverb/createReverb.js';
	import { REVERB_DEFAULTS } from '$lib/audio/reverb/reverbSettings.js';
	import { buildMixerGraph } from '$lib/audio/mixer/buildMixerGraph.js';
	import { mixSnapshot } from '$lib/arranger/mixer/mixer.svelte.js';
	import { createWorkletNode } from '$lib/audio/worklets/worklets.js';
	import {
		CEILING_DBTP,
		LIMITER_LOOKAHEAD_SECONDS,
		LIMITER_RELEASE_SECONDS
	} from '$lib/audio/output/outputSettings.js';

	const STEREO = /** @type {const} */ ({ channelCount: 2, channelCountMode: 'explicit' });
	const TONE_HZ = 220;
	const TONE_DB = -20;

	/**
	 * Each way of playing the tone: given Tone and the tone, connect it on
	 * to the speakers.
	 * @type {{ name: string, route: null | ((Tone: typeof import('tone'), tone: import('tone').Oscillator) => Promise<void>) }[]}
	 */
	const CHAINS = [
		{ name: 'Plain Web Audio (no Tone)', route: null },
		{ name: 'Tone, straight out', route: async (_Tone, tone) => void tone.toDestination() },
		{
			name: 'Tone → output stage (limiter + meter worklets)',
			route: async (Tone, tone) => {
				const stage = await createOutputStage(Tone, { gainDb: 0 });
				Tone.connect(tone, stage.input);
				Tone.connect(stage.output, Tone.getDestination());
			}
		},
		{
			name: 'Tone → limiter worklet only',
			route: async (Tone, tone) => {
				const limiter = await createWorkletNode(Tone, 'true-peak-limiter', {
					outputChannelCount: [2],
					...STEREO,
					processorOptions: {
						ceilingDb: CEILING_DBTP,
						lookaheadSeconds: LIMITER_LOOKAHEAD_SECONDS,
						releaseSeconds: LIMITER_RELEASE_SECONDS
					}
				});
				Tone.connect(tone, limiter);
				Tone.connect(limiter, Tone.getDestination());
			}
		},
		{
			name: 'Tone → meter worklet only (tone also straight out)',
			route: async (Tone, tone) => {
				const meter = await createWorkletNode(Tone, 'loudness-meter', {
					outputChannelCount: [2],
					...STEREO
				});
				tone.toDestination();
				Tone.connect(tone, meter);
				Tone.connect(meter, Tone.getDestination());
			}
		},
		{
			name: 'Tone → reverb',
			route: async (Tone, tone) => {
				const reverb = createReverb(Tone, { ...REVERB_DEFAULTS, dry: 100 });
				tone.connect(reverb.input);
				reverb.output.toDestination();
			}
		},
		{
			name: 'Tone → the whole mixer (as the arranger)',
			route: async (Tone, tone) => {
				const settings = mixSnapshot();
				const graph = await buildMixerGraph(Tone, settings);
				Tone.connect(graph.output.output, Tone.getDestination());
				tone.connect(graph.channelInput(settings.channels[0].id));
			}
		}
	];

	let chainIndex = $state(0);
	let biggerBuffer = $state(false);
	let lines = $state(/** @type {string[]} */ ([]));
	/** @type {(() => void) | null} */
	let stopRunning = null;

	/** @param {string} line */
	function say(line) {
		lines = [line, ...lines].slice(0, 40);
	}

	async function start() {
		stop();
		const chain = CHAINS[chainIndex];
		const latencyHint = biggerBuffer ? 'playback' : 'interactive';
		say(`— ${chain.name}, latency hint ${latencyHint}`);
		try {
			const { audio, close } = chain.route
				? await startWithTone(chain.route, latencyHint)
				: await startPlain(latencyHint);
			say(
				`context: ${audio.sampleRate} Hz, base latency ${ms(audio.baseLatency)}, output latency ${ms(audio.outputLatency)}, ${audio.state}`
			);
			const stopWatching = watch(audio);
			stopRunning = () => {
				stopWatching();
				close();
			};
		} catch (error) {
			say(`error: ${error instanceof Error ? error.message : error}`);
		}
	}

	/** @param {AudioContextLatencyCategory} latencyHint */
	async function startPlain(latencyHint) {
		const audio = new AudioContext({ latencyHint });
		const tone = audio.createOscillator();
		const level = audio.createGain();
		tone.frequency.value = TONE_HZ;
		level.gain.value = 10 ** (TONE_DB / 20);
		tone.connect(level).connect(audio.destination);
		tone.start();
		await audio.resume();
		return { audio, close: () => audio.close() };
	}

	/**
	 * @param {NonNullable<(typeof CHAINS)[number]['route']>} route
	 * @param {AudioContextLatencyCategory} latencyHint
	 */
	async function startWithTone(route, latencyHint) {
		const Tone = await import('tone');
		const context = new Tone.Context({ latencyHint });
		Tone.setContext(context);
		await Tone.start();
		const tone = new Tone.Oscillator({ frequency: TONE_HZ, volume: TONE_DB });
		await route(Tone, tone);
		tone.start();
		const audio = /** @type {AudioContext} */ (/** @type {unknown} */ (context.rawContext));
		return { audio, close: () => context.dispose() };
	}

	function stop() {
		stopRunning?.();
		stopRunning = null;
	}

	/**
	 * Each second: audio seconds played per wall-clock second (1.000 is
	 * keeping up; less means it's dropping audio) and the longest gap
	 * between frames (the page stalling).
	 * @param {AudioContext} audio
	 */
	function watch(audio) {
		let lastWall = performance.now();
		let lastAudio = audio.currentTime;
		let lastFrame = lastWall;
		let worstGap = 0;
		let frame = requestAnimationFrame(function onFrame(now) {
			worstGap = Math.max(worstGap, now - lastFrame);
			lastFrame = now;
			frame = requestAnimationFrame(onFrame);
		});
		const timer = setInterval(() => {
			const wall = performance.now();
			const ratio = (audio.currentTime - lastAudio) / ((wall - lastWall) / 1000);
			say(`audio clock ${ratio.toFixed(3)} × real time, longest stall ${Math.round(worstGap)} ms`);
			lastWall = wall;
			lastAudio = audio.currentTime;
			worstGap = 0;
		}, 1000);
		return () => {
			clearInterval(timer);
			cancelAnimationFrame(frame);
		};
	}

	/** @param {number | undefined} seconds */
	function ms(seconds) {
		return seconds === undefined ? 'n/a' : `${Math.round(seconds * 1000)} ms`;
	}

	onDestroy(stop);
</script>

<h1>Audio check</h1>
<p>A tone through more and more of our audio. Tap each step and listen for crackle.</p>
<button class="step" onclick={() => (biggerBuffer = !biggerBuffer)}>
	Bigger buffer: {biggerBuffer ? 'ON' : 'off'}
</button>
{#each CHAINS as chain, index (chain.name)}
	<button
		class="step"
		onclick={() => {
			chainIndex = index;
			start();
		}}
	>
		{index + 1}. Play: {chain.name}
	</button>
{/each}
<button class="step" onclick={stop}>Stop</button>
<pre>{lines.join('\n')}</pre>

<style>
	.step {
		display: block;
		margin: 6px 0;
		padding: 10px 14px;
		border: 1px solid currentColor;
		border-radius: 8px;
	}
</style>
