<script>
	/**
	 * Harmony lines generated from one lane (the lead: the melody, or a part
	 * you wrote): a layout in one tap (2 parts, 3 parts, lead on top:
	 * HARMONY_LAYOUTS), or each line on its own, each a lane of its own that
	 * follows the lead and the chords (piano roll, ABC box, chart); the others
	 * stay as they are. The host places it
	 * (a lane's ⋯ menu, the Melody tab). In dev only, counter-lines too
	 * (counterpoint/counterParts.js), laid out the same way.
	 */
	import { useArranger } from '../../state/context.js';
	import { HARMONY_LAYOUTS, HARMONY_PARTS } from '../../melody/harmony/harmonyParts.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';
	import { COUNTER_LAYOUTS, counterLinesOf } from '../../melody/counterpoint/counterParts.js';
	import { COUNTER_STYLES } from '../../melody/counterpoint/counterStyles.js';
	import CounterBusy from './CounterBusy.svelte';
	import CounterVariation from './CounterVariation.svelte';
	import { page } from '$app/state';
	import { isLocalDev } from '$lib/devOnly.js';

	/**
	 * @type {{ lead: string, heading?: string }}
	 *   lead: the lane the lines are written from; heading: shown above the choices
	 */
	let { lead, heading = 'Harmony lines' } = $props();

	const { arrangement, melody, parts } = useArranger();

	const lines = $derived(parts.harmonyOf(lead));
	const problem = $derived(parts.harmonyProblem.lead === lead ? parts.harmonyProblem.problem : '');
	const counterLines = $derived(counterLinesOf(melody.generated, lead));
	/** The style the counter-lines share ('' when they differ). */
	const counterStyle = $derived(
		new Set(counterLines.map((part) => part.style)).size === 1 ? counterLines[0].style : ''
	);

	/** @param {readonly string[]} layout */
	function isLayout(layout) {
		return lines.length === layout.length && layout.every((id) => lines.includes(id));
	}

	/**
	 * One tap: these lines exactly, on the layout's instruments; tapped again, none.
	 * @param {{ id: string, parts: readonly string[] }} layout
	 */
	function useLayout(layout) {
		if (isLayout(layout.parts)) parts.harmonise(lead, []);
		else parts.harmonise(lead, [...layout.parts]);
	}

	/** @param {string} id */
	function toggle(id) {
		parts.harmonise(
			lead,
			lines.includes(id) ? lines.filter((each) => each !== id) : [...lines, id]
		);
	}
</script>

{#if melody.tune && arrangement.isPlayable}
	<div class="flex flex-col gap-2 text-sm">
		<span class="heading">{heading}</span>
		<div class="flex flex-wrap gap-1.5" role="group" aria-label="{heading}: layouts">
			{#each HARMONY_LAYOUTS as layout (layout.id)}
				<button
					type="button"
					class="ui-button px-2.5 py-1"
					class:ui-button-on={isLayout(layout.parts)}
					aria-pressed={isLayout(layout.parts)}
					onclick={() => useLayout(layout)}
					use:tooltip={TIPS.melody.harmony.layouts[layout.id]}>{layout.name}</button
				>
			{/each}
		</div>
		<div class="flex flex-wrap gap-1.5" role="group" aria-label="{heading}: line by line">
			{#each HARMONY_PARTS as part (part.id)}
				<button
					type="button"
					class="ui-button px-2.5 py-1"
					class:ui-button-on={lines.includes(part.id)}
					aria-pressed={lines.includes(part.id)}
					onclick={() => toggle(part.id)}
					use:tooltip={TIPS.melody.harmony[part.id]}>{part.name}</button
				>
			{/each}
		</div>
		{#if isLocalDev(page.url)}
			<span class="heading">Counter-lines (dev)</span>
			<div class="flex flex-wrap gap-1.5" role="group" aria-label="Counter-lines">
				{#each COUNTER_LAYOUTS as layout (layout.id)}
					<button
						type="button"
						class="ui-button px-2.5 py-1"
						class:ui-button-on={isLayout(layout.parts)}
						aria-pressed={isLayout(layout.parts)}
						onclick={() => useLayout(layout)}>{layout.name}</button
					>
				{/each}
			</div>
			{#if counterLines.length > 0}
				<div class="flex flex-wrap gap-1.5" role="group" aria-label="Counter-line style">
					{#each COUNTER_STYLES as style (style.id)}
						<button
							type="button"
							class="ui-button px-2.5 py-1"
							class:ui-button-on={counterStyle === style.id}
							aria-pressed={counterStyle === style.id}
							onclick={() =>
								parts.restyle(
									counterLines.map((part) => part.id),
									{ style: style.id }
								)}>{style.name}</button
						>
					{/each}
				</div>
				<CounterBusy {lead} />
				<CounterVariation {lead} />
			{/if}
		{/if}
		{#if problem}
			<p class="text-accent">{problem}</p>
		{/if}
	</div>
{/if}

<style>
	.heading {
		font-size: 0.65rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-ink-soft);
	}
</style>
