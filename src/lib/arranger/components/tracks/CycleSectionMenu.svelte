<script>
	/**
	 * The ▾ beside the Cycle button: the cycle a bar at a time (for a
	 * finger), and the named sections to cycle (from a section's start to the
	 * next section, or End). Taps add a section next to the ones cycled, or
	 * take an end one away (`transcription/cycle.js`). `empty`: what to say
	 * while there are none; `children`: more the host offers for the cycled
	 * bars, at the bottom.
	 */
	import CycleNudge from './CycleNudge.svelte';
	import Popover from '$lib/components/Popover.svelte';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';
	import { regionOfRun, runAfterSectionTap, sectionRunIn } from '../../transcription/cycle.js';

	/** @typedef {import('../../transcription/cycle.js').Cycle} Cycle */

	/**
	 * @type {{
	 *   cycle: {
	 *     region: Cycle | null,
	 *     on: boolean,
	 *     sections: { number: number, label?: string, name: string, region: Cycle }[],
	 *     set: (region: Cycle) => void
	 *   },
	 *   ruler: import('../../tracks/ruler.js').RulerBar[],
	 *   empty?: string,
	 *   children?: import('svelte').Snippet
	 * }}
	 */
	let { cycle, ruler, empty = 'No sections yet.', children } = $props();

	/** The sections cycled now, as a run of indexes (null: none, or the cycle is off). */
	const run = $derived(cycle.on ? sectionRunIn(cycle.region, cycle.sections) : null);

	/** @param {number} index */
	function tapSection(index) {
		cycle.set(regionOfRun(runAfterSectionTap(run, index), cycle.sections));
	}
</script>

<Popover class="px-1 text-xs" tip={TIPS.cycle.sections}>
	{#snippet button()}<span aria-hidden="true">▾</span><span class="sr-only">Change the cycle</span
		>{/snippet}
	<CycleNudge {cycle} {ruler} />
	{#each cycle.sections as section, index (section.number)}
		<button
			type="button"
			class="ui-button ui-menu-item"
			class:ui-button-on={run !== null && index >= run.first && index <= run.last}
			onclick={() => tapSection(index)}
			use:tooltip={TIPS.cycle.section}
			>{section.name}
			<span class="text-ink-soft tabular-nums">bar {section.label ?? section.number}</span></button
		>
	{:else}
		<p class="max-w-56 text-sm text-ink-soft">{empty}</p>
	{/each}
	{@render children?.()}
</Popover>
