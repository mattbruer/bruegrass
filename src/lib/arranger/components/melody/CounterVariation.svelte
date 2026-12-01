<script>
	/**
	 * Which variation the counter-lines from one lead are (variations.js):
	 * another way at the same busyness, the same every time for the same number.
	 */
	import { useArranger } from '../../state/context.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';
	import { counterLinesOf } from '../../melody/counterpoint/counterParts.js';

	/** @type {{ lead: string }} lead: the lane the lines are written from */
	let { lead } = $props();

	const { melody, parts } = useArranger();

	const lines = $derived(counterLinesOf(melody.generated, lead));
	const current = $derived(lines[0]?.variation ?? 1);

	/** @param {number} variation */
	function use(variation) {
		parts.restyle(
			lines.map((part) => part.id),
			{ variation }
		);
	}
</script>

{#if lines.length > 0}
	<div class="variation" role="group" aria-label="Counter-line variation">
		<button
			type="button"
			class="ui-button"
			disabled={current <= 1}
			aria-label="Previous variation"
			onclick={() => use(current - 1)}
			use:tooltip={TIPS.melody.counter.variationBack}>‹</button
		>
		<span class="number">Variation {current}</span>
		<button
			type="button"
			class="ui-button"
			aria-label="Next variation"
			onclick={() => use(current + 1)}
			use:tooltip={TIPS.melody.counter.variationNext}>›</button
		>
	</div>
{/if}

<style>
	.variation {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.variation button {
		min-width: 2.25rem;
		padding: 0.25rem 0.5rem;
	}
	.number {
		min-width: 6.5rem;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
</style>
