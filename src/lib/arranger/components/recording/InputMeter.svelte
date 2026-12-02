<script>
	/**
	 * How loud the input comes in, read like a recording console's input
	 * meter: a bar across that jumps up and falls back, a peak-hold mark and
	 * its number in dB, the part of the scale to aim your loudest playing at
	 * shaded, and a clip light that stays on until tapped.
	 */
	import { onMount } from 'svelte';
	import { peakLevel, toDecibels } from '$lib/audio/analysis/levels.js';
	import { createMeterBallistics } from '$lib/audio/analysis/meterBallistics.js';
	import { onEveryFrame } from '$lib/audio/analysis/frameLoop.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/* The scale, in dB: quieter than FLOOR shows as empty */
	const FLOOR_DB = -60;
	/** Where your loudest playing should peak: room above it for a surprise, plenty of signal below. */
	const AIM_DB = Object.freeze({ from: -18, to: -6 });
	const HOT_FROM_DB = -6;

	/** @type {{ read: () => Float32Array }} read: the latest samples from the input */
	let { read } = $props();

	const ballistics = createMeterBallistics(FLOOR_DB);
	/** @type {HTMLElement | undefined} */
	let bar = $state();
	let clipped = $state(false);
	let heldDb = $state(-Infinity);

	/** @param {number} db */
	const along = (db) => Math.min(1, Math.max(0, (db - FLOOR_DB) / -FLOOR_DB));

	const colourRamp = `linear-gradient(to right,
		var(--meter-safe) ${along(HOT_FROM_DB) * 100}%,
		var(--meter-hot) ${along(HOT_FROM_DB) * 100}%,
		var(--meter-hot) 99%,
		var(--meter-clip) 99%)`;

	onMount(() =>
		onEveryFrame((now, elapsed) => {
			const reading = ballistics.update(toDecibels(peakLevel(read())), now, elapsed);
			bar?.style.setProperty('--level', String(along(reading.shownDb)));
			bar?.style.setProperty('--hold', String(along(reading.holdDb)));
			const hold = Math.round(reading.holdDb);
			if (hold !== heldDb) heldDb = hold;
			if (reading.clipped) clipped = true;
		})
	);

	function clearClip() {
		ballistics.clearClip();
		clipped = false;
	}
</script>

<button
	type="button"
	class="input-meter"
	class:clipped
	aria-label={clipped ? 'Input clipped. Tap to clear.' : 'Input level'}
	onclick={clearClip}
	use:tooltip={TIPS.recording.inputMeter}
	style:--ramp={colourRamp}
	style:--aim-from={along(AIM_DB.from)}
	style:--aim-to={along(AIM_DB.to)}
>
	<span class="bar" bind:this={bar}>
		<span class="aim"></span>
		<span class="fill"></span>
		<span class="hold"></span>
	</span>
	<span class="number">{heldDb <= FLOOR_DB ? '–∞' : heldDb}</span>
</button>

<style>
	.input-meter {
		flex-basis: 100%;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		cursor: pointer;
		border-radius: var(--corner-small);
	}

	.bar {
		position: relative;
		flex: 1;
		height: 0.55rem;
		border-radius: 2px;
		background: var(--mixer-tray);
		box-shadow: var(--shadow-inset-small);
		overflow: hidden;
		--level: 0;
		--hold: 0;
	}

	/* Where to aim: the stretch of the scale your loudest playing should reach */
	.aim {
		position: absolute;
		top: 0;
		bottom: 0;
		left: calc(var(--aim-from) * 100%);
		right: calc((1 - var(--aim-to)) * 100%);
		background: color-mix(in oklch, var(--meter-safe) 30%, transparent);
	}

	.fill {
		position: absolute;
		inset: 0;
		background: var(--ramp);
		clip-path: inset(0 calc((1 - var(--level)) * 100%) 0 0);
	}

	.hold {
		position: absolute;
		top: 0;
		bottom: 0;
		left: calc(var(--hold) * 100% - 2px);
		width: 2px;
		background: var(--color-ink);
	}

	.number {
		min-width: 2.2em;
		text-align: right;
		font-size: 0.7rem;
		font-variant-numeric: tabular-nums;
		color: var(--color-ink-soft);
	}

	/* Clipped: the end of the bar stays red, and the number too, until tapped */
	.clipped .bar {
		border-right: 4px solid var(--meter-clip);
	}

	.clipped .number {
		color: var(--color-danger);
		font-weight: 700;
	}

	.input-meter:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}
</style>
