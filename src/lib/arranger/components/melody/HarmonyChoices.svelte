<script>
	/**
	 * Lines generated from one lane (the lead: the melody, or a part you
	 * wrote), each a lane of its own that follows the lead and the chords
	 * (piano roll, ABC box, chart): harmony lines (a layout in one tap, or
	 * each line on its own), counter-lines, pads (layouts: how many voices;
	 * then one style and one rhythm for the whole pad), and single lines made
	 * from the chords (guide tones, approach notes, a pedal point: each on or
	 * off, with its own style), and Bluesy, the song's one switch for how lines are written. A layout replaces the harmony, counter and
	 * pad lines but keeps the single lines. The host places it (the ⋯ menu's
	 * dialog, the Melody tab).
	 */
	import { useArranger } from '../../state/context.js';
	import { HARMONY_LAYOUTS, HARMONY_PARTS } from '../../melody/harmony/harmonyParts.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';
	import { COUNTER_LAYOUTS } from '../../melody/counterpoint/counterParts.js';
	import HearOnlyTheseLines from './HearOnlyTheseLines.svelte';
	import BluesySwitch from './BluesySwitch.svelte';
	import { PAD_LAYOUTS, PAD_STYLES, padPart } from '../../melody/pad/padParts.js';
	import { PAD_RHYTHMS } from '../../melody/pad/padRhythms.js';
	import { DEVICE_PARTS, devicePart } from '../../melody/devices/deviceParts.js';

	/**
	 * @type {{ lead: string, heading?: string }}
	 *   lead: the lane the lines are written from; heading: shown above the choices
	 */
	let { lead, heading = 'Harmony lines' } = $props();

	const { arrangement, melody, parts } = useArranger();

	/** The layouts below the line-by-line buttons, by heading. */
	const MORE_LAYOUTS = [
		{ heading: 'Counter-lines', layouts: COUNTER_LAYOUTS, tips: TIPS.melody.counter.layouts },
		{ heading: 'Pads', layouts: PAD_LAYOUTS, tips: TIPS.melody.pad.layouts }
	];

	const generated = $derived(melody.generated.filter((part) => part.lead === lead));
	const padLines = $derived(generated.filter((part) => padPart(part.sings)));
	const lines = $derived(parts.harmonyOf(lead));
	/** The lines a layout replaces: all but the single lines. */
	const layoutLines = $derived(lines.filter((id) => !devicePart(id)));
	const DEVICE_GROUPS = [
		{ heading: 'Single lines from the chords', devices: DEVICE_PARTS.filter((d) => d.fromChords) },
		{ heading: 'Embellish the melody', devices: DEVICE_PARTS.filter((d) => !d.fromChords) }
	];
	const problem = $derived(parts.harmonyProblem.lead === lead ? parts.harmonyProblem.problem : '');

	/** @param {{ style?: string, busy?: number }} way for every voice of the pad */
	function usePadWay(way) {
		parts.restyle(
			padLines.map((part) => part.id),
			way
		);
	}

	/**
	 * @param {string} id a single line
	 * @param {string} style
	 */
	function useDeviceStyle(id, style) {
		parts.restyle(
			generated.filter((part) => part.sings === id).map((part) => part.id),
			{ style }
		);
	}

	/** @param {readonly string[]} layout */
	function isLayout(layout) {
		return layoutLines.length === layout.length && layout.every((id) => layoutLines.includes(id));
	}

	/**
	 * One tap: these lines exactly (the single lines stay), on the layout's instruments; tapped again, none.
	 * @param {{ id: string, parts: readonly string[] }} layout
	 */
	function useLayout(layout) {
		const singles = lines.filter((id) => devicePart(id));
		parts.harmonise(lead, isLayout(layout.parts) ? singles : [...layout.parts, ...singles]);
	}

	/** @param {string} id */
	function toggle(id) {
		parts.harmonise(
			lead,
			lines.includes(id) ? lines.filter((each) => each !== id) : [...lines, id]
		);
	}
</script>

{#snippet choiceRow(
	/** @type {string} */ label,
	/** @type {readonly { id: string | number, name: string }[]} */ choices,
	/** @type {string | number | undefined} */ current,
	/** @type {(id: any) => void} */ pick,
	/** @type {Record<string | number, string>} */ tips
)}
	<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
		<span class="label">{label}</span>
		{#each choices as choice (choice.id)}
			<button
				type="button"
				class="ui-button px-2.5 py-1"
				class:ui-button-on={current === choice.id}
				aria-pressed={current === choice.id}
				onclick={() => pick(choice.id)}
				use:tooltip={tips[choice.id]}>{choice.name}</button
			>
		{/each}
	</div>
{/snippet}

{#if melody.tune && arrangement.isPlayable}
	<div class="grid gap-5 text-sm sm:grid-cols-2">
		<section class="flex flex-col gap-2">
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
		</section>
		{#each MORE_LAYOUTS as group (group.heading)}
			<section class="flex flex-col gap-2">
				<span class="heading">{group.heading}</span>
				<div class="flex flex-wrap gap-1.5" role="group" aria-label={group.heading}>
					{#each group.layouts as layout (layout.id)}
						<button
							type="button"
							class="ui-button px-2.5 py-1"
							class:ui-button-on={isLayout(layout.parts)}
							aria-pressed={isLayout(layout.parts)}
							onclick={() => useLayout(layout)}
							use:tooltip={group.tips[/** @type {keyof typeof group.tips} */ (layout.id)]}
							>{layout.name}</button
						>
					{/each}
				</div>
				{#if group.heading === 'Pads' && padLines.length > 0}
					{@render choiceRow(
						'Voicing',
						PAD_STYLES,
						padLines[0].style,
						(style) => usePadWay({ style }),
						TIPS.melody.pad.styles
					)}
					{@render choiceRow(
						'Rhythm',
						PAD_RHYTHMS,
						padLines[0].busy ?? PAD_RHYTHMS[0].id,
						(busy) => usePadWay({ busy }),
						TIPS.melody.pad.rhythms
					)}
				{/if}
			</section>
		{/each}
		{#each DEVICE_GROUPS as group (group.heading)}
			<section class="flex flex-col gap-2">
				<span class="heading">{group.heading}</span>
				<div class="flex flex-wrap gap-1.5" role="group" aria-label={group.heading}>
					{#each group.devices as device (device.id)}
						<button
							type="button"
							class="ui-button px-2.5 py-1"
							class:ui-button-on={lines.includes(device.id)}
							aria-pressed={lines.includes(device.id)}
							onclick={() => toggle(device.id)}
							use:tooltip={TIPS.melody.devices[
								/** @type {keyof typeof TIPS.melody.devices} */ (device.id)
							]}>{device.name}</button
						>
					{/each}
				</div>
				{#each group.devices as device (device.id)}
					{#if lines.includes(device.id) && device.styles.length > 1}
						{@render choiceRow(
							device.fromChords ? device.name : 'How',
							device.styles,
							generated.find((part) => part.sings === device.id)?.style,
							(style) => useDeviceStyle(device.id, style),
							TIPS.melody.devices.styles
						)}
					{/if}
				{/each}
			</section>
		{/each}
		<div class="flex flex-wrap gap-1.5 sm:col-span-2">
			<BluesySwitch />
			{#if lines.length > 0}<HearOnlyTheseLines {lead} />{/if}
		</div>
		{#if problem}
			<p class="text-accent sm:col-span-2">{problem}</p>
		{/if}
	</div>
{/if}

<style>
	.label {
		font-size: 0.75rem;
		color: var(--color-ink-soft);
		min-width: 4.5rem;
	}

	.heading {
		font-size: 0.65rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-ink-soft);
	}
</style>
