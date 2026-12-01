<script>
	/**
	 * How busy the counter-lines from one lead are (busyLevels.js): long notes
	 * (Pad) or moving (Moving). One tap rewrites them all, the bars you've locked kept.
	 */
	import { useArranger } from '../../state/context.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';
	import { counterLinesOf } from '../../melody/counterpoint/counterParts.js';
	import { BUSY_LEVELS, DEFAULT_BUSY } from '../../melody/counterpoint/busyLevels.js';

	/** @type {{ lead: string }} lead: the lane the lines are written from */
	let { lead } = $props();

	const { melody, parts } = useArranger();

	const lines = $derived(counterLinesOf(melody.generated, lead));
	/** The level the lines share (0 when they differ). */
	const current = $derived.by(() => {
		const levels = new Set(lines.map((part) => part.busy ?? DEFAULT_BUSY));
		return levels.size === 1 ? [...levels][0] : 0;
	});
</script>

{#if lines.length > 0}
	<div class="busy" role="group" aria-label="How busy the counter-lines are">
		{#each BUSY_LEVELS as level (level.id)}
			<button
				type="button"
				class="ui-button"
				class:ui-button-on={current === level.id}
				aria-pressed={current === level.id}
				onclick={() =>
					parts.restyle(
						lines.map((part) => part.id),
						{ busy: level.id }
					)}
				use:tooltip={TIPS.melody.counter.busy[level.id]}>{level.name}</button
			>
		{/each}
	</div>
{/if}

<style>
	.busy {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 0.25rem;
	}
	.busy button {
		padding: 0.25rem 0.1rem;
		white-space: nowrap;
		font-size: 0.8rem;
	}
</style>
