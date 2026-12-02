<script>
	/**
	 * The open input's gain, for a mic with no knob of its own (an iPad's, a
	 * laptop's): a slider across, in dB, remembered on this device for that mic.
	 */
	import Slider from '../mixer/Slider.svelte';
	import { INPUT_GAIN_RANGE } from '$lib/audio/recording/inputLevel.js';
	import { useArranger } from '../../state/context.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	const { recording } = useArranger();

	const { min, max } = INPUT_GAIN_RANGE;
	/** Half-dB steps: finer than an ear can tell, coarse enough to land on 0. */
	const STEP_DB = 0.5;

	/** @param {number} db */
	const toPosition = (db) => (db - min) / (max - min);
	/** @param {number} position */
	const fromPosition = (position) => Math.round((min + position * (max - min)) / STEP_DB) * STEP_DB;
	/** @param {number} db */
	const format = (db) => `${db > 0 ? '+' : ''}${db} dB`;
</script>

<div class="input-gain">
	<Slider
		name="Input gain"
		bind:value={() => recording.inputGainDb, (db) => recording.setInputGain(db)}
		{toPosition}
		{fromPosition}
		{format}
		reset={0}
		label="Input gain"
		tip={TIPS.recording.inputGain}
	/>
</div>

<style>
	.input-gain {
		flex-basis: 100%;
		--slider-length: calc(var(--header-width) - 2 * var(--header-padding) - 0.4rem);
	}
</style>
