<script>
	/**
	 * Dev sketch: the same bars with their grace notes played three ways
	 * (melody/graceNotes.js), on the Melody channel's instrument, to choose by ear.
	 */
	import { onDestroy } from 'svelte';
	import { forPlayback } from '$lib/audio/audioSession.js';
	import { getChannel } from '$lib/arranger/mixer/mixerGraph.svelte.js';
	import { mixer } from '$lib/arranger/mixer/mixer.svelte.js';
	import { MELODY_CHANNEL } from '$lib/arranger/melody/harmony/partChannels.js';
	import { channelInstrument } from '$lib/arranger/instruments/tuneInstruments.js';
	import { createTuneVoice } from '$lib/arranger/instruments/tuneVoice.js';
	import {
		GRACE_READINGS,
		playedWithGraces,
		writtenNotes
	} from '$lib/arranger/melody/graceNotes.js';

	const EXAMPLE = `X:1
T:Grace note test
M:4/4
L:1/8
K:D
|:"D"{g}f2 df {e}d2 AF|{BcB}A2 FA {c}d2 fe|"G"{a}g2 bg {f}e2 ge|"A"{BcB}A2 ce {g}a2 ge:|
`;
	const LEAD_IN_SECONDS = 0.3;
	const LET_GO_AFTER = 1;

	let abc = $state(EXAMPLE);
	let bpm = $state(110);
	let bars = $state(4);
	let problem = $state('');

	/** @type {{ stop: () => void } | null} */
	let voice = null;
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let letGo;

	function stop() {
		clearTimeout(letGo);
		voice?.stop();
		voice = null;
	}
	onDestroy(stop);

	/** @param {string} id a key of GRACE_READINGS */
	async function play(id) {
		stop();
		problem = '';
		forPlayback();
		const [{ default: abcjs }, Tone] = await Promise.all([import('abcjs'), import('tone')]);
		await Tone.start();
		const tune = abcjs.parseOnly(abc)[0];
		const track = tune?.setUpAudio({ chordsOff: true }).tracks[0];
		if (!track) return (problem = 'No tune read.');

		const meter = tune.getMeterFraction();
		const barQuarters = meter.den ? (meter.num * 4) / meter.den : 4;
		const notes = writtenNotes(track).filter((note) => note.time < bars * barQuarters - 1e-9);
		const played = playedWithGraces(notes, GRACE_READINGS[id], 60 / bpm);

		const instrument = channelInstrument(mixer.channels, MELODY_CHANNEL);
		const playing = createTuneVoice(Tone, instrument, await getChannel(MELODY_CHANNEL));
		voice = playing;
		await playing.ready;
		const start = Tone.now() + LEAD_IN_SECONDS;
		for (const note of played)
			playing.play(note.pitch, note.length, start + note.time, note.levelDb, note.skip);
		const end = Math.max(0, ...played.map((note) => note.time + note.length));
		letGo = setTimeout(stop, (LEAD_IN_SECONDS + end + LET_GO_AFTER) * 1000);
	}
</script>

<h1>Grace notes, three ways</h1>
<p>Paste ABC. Each button plays its first bars on the Melody instrument.</p>

<textarea bind:value={abc} rows="10" cols="90"></textarea>

<p>
	<label>Tempo <input type="number" bind:value={bpm} min="40" max="240" /></label>
	<label>Bars <input type="number" bind:value={bars} min="1" max="64" /></label>
</p>

<p>
	<button type="button" onclick={() => play('asNow')}>As now (abcjs)</button>
	{#each Object.entries(GRACE_READINGS) as [id, reading] (id)}
		{#if reading}
			<button type="button" onclick={() => play(id)}>{reading.name}</button>
		{/if}
	{/each}
	<button type="button" onclick={stop}>Stop</button>
</p>
<p>{problem}</p>
