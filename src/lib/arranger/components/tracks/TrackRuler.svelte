<script>
	/**
	 * Bar numbers and section names across the top of the tracks, from where the song starts,
	 * with a tick on every beat (quarter notes), and on every eighth when there's room.
	 * Zoomed far out, only every 2nd, 4th… bar is numbered, and the ticks go.
	 */
	import { everyNth } from '../../tracks/thinOut.js';

	/**
	 * @type {{
	 *   bars: import('../../tracks/ruler.js').RulerBar[],
	 *   scale: ReturnType<typeof import('../../tracks/trackScale.js').trackScale>
	 * }}
	 */
	let { bars, scale } = $props();

	/** px between bar numbers, at least. */
	const MIN_NUMBER_GAP = 32;
	/** px between ticks, at least: closer than this and they're left out. */
	const MIN_TICK_GAP = { beat: 6, eighth: 12 };

	const quarterWidth = $derived(scale.toX(1) - scale.toX(0));
	const showBeats = $derived(quarterWidth >= MIN_TICK_GAP.beat);
	const showEighths = $derived(quarterWidth / 2 >= MIN_TICK_GAP.eighth);

	const barWidth = $derived(scale.toX(bars[1]?.beats ?? 4) - scale.toX(0));
	const numberEvery = $derived(everyNth(barWidth, MIN_NUMBER_GAP));

	/** @param {import('../../tracks/ruler.js').RulerBar} bar */
	const numbered = (bar) =>
		numberEvery === 1 || bar.number <= 1 || (bar.number - 1) % numberEvery === 0;
</script>

<div
	class="ruler"
	class:beats={showBeats}
	class:eighths={showEighths}
	style:--quarter="{quarterWidth}px"
>
	{#each bars as bar (bar.number)}
		<div
			class="bar"
			class:pickup={bar.number === 0}
			class:spare={bar.spare}
			class:thinned={numberEvery > 1}
			class:unnumbered={!numbered(bar)}
			style:left="{scale.toX(bar.start)}px"
			style:width="{scale.toX(bar.start + bar.beats) - scale.toX(bar.start)}px"
		>
			{#if numbered(bar)}
				<span class="number" data-bar={bar.number}
					>{bar.label ?? (bar.number === 0 ? 'Pickup' : bar.number)}</span
				>
			{/if}
			{#if bar.sectionName}
				<span class="section" data-bar={bar.number}>{bar.sectionName}</span>
			{/if}
		</div>
	{/each}
</div>

<style>
	.ruler {
		position: relative;
		height: 2.5rem;
		border-bottom: 1px solid var(--color-line);
		background: var(--color-surface);
	}

	.bar {
		position: absolute;
		top: 0;
		bottom: 0;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 0.15rem 0.3rem;
		border-left: 1px solid var(--color-line);
		overflow: hidden;
		white-space: nowrap;
		font-size: 0.7rem;
		line-height: 1.2;
	}

	/* Ticks along the bottom of each bar: a tile per beat (or eighth) with a line at its left */
	.beats .bar {
		background-image: linear-gradient(to right, var(--color-ink-faint) 1px, transparent 1px);
		background-size: var(--quarter) 0.45rem;
		background-position: left bottom;
		background-repeat: repeat-x;
	}

	.eighths .bar {
		background-image:
			linear-gradient(to right, var(--color-ink-faint) 1px, transparent 1px),
			linear-gradient(to right, var(--color-line) 1px, transparent 1px);
		background-size:
			var(--quarter) 0.45rem,
			calc(var(--quarter) / 2) 0.25rem;
		background-position:
			left bottom,
			left bottom;
		background-repeat: repeat-x;
	}

	/* zoomed far out: a numbered bar's number runs on over the unnumbered ones after it */
	.bar.thinned:not(.pickup) {
		overflow: visible;
	}

	.bar.unnumbered {
		border-left-color: transparent;
	}

	.number {
		align-self: flex-start;
		color: var(--color-ink-soft);
		font-variant-numeric: tabular-nums;
	}

	.pickup .number,
	.spare .number {
		color: var(--color-ink-faint);
	}

	.spare {
		background: var(--color-surface-deep);
	}

	.spare.thinned {
		overflow: hidden;
	}

	.section {
		align-self: flex-start;
		font-weight: 700;
	}
</style>
