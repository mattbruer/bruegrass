<script>
	/**
	 * The picked part under a track grid, like Logic's bottom pane: its piano
	 * roll, or the same part as sheet music (the tune with all its voices, or
	 * the bass line), or as TAB. The host says which part, what the roll
	 * follows (`clock`) and where the view choice is kept; `onClose` given,
	 * a × closes the pane.
	 */
	import MelodyDrawing from '../pianoRoll/MelodyDrawing.svelte';
	import SheetMusic from '../melody/SheetMusic.svelte';
	import TabSwitch from '$lib/components/TabSwitch.svelte';
	import { useArranger } from '../../state/context.js';
	import { FIRST_PART_VIEW, partViewsFor } from '../../tracks/partViews.js';
	import { dev } from '$app/environment';
	import { BASS_VOICE } from '../../bass/readBass.js';
	import { bassAbcInUse } from '../../bass/bassInUse.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/**
	 * @type {{
	 *   voice: string,
	 *   name: string,
	 *   clock: { playing: boolean, quarters: () => number, seek?: (quarters: number) => void },
	 *   view: string,
	 *   bassStartsEmpty?: boolean,
	 *   pickupBar?: boolean,
	 *   onClose?: () => void,
	 *   onPick?: (voice: string) => void
	 * }}
	 *   voice: the part (a lane id); view: an id in tracks/partViews.js;
	 *   bassStartsEmpty: an unwritten bass starts empty, to write by ear;
	 *   pickupBar: the first bar is a pickup, so the next is numbered 1;
	 *   onPick: show another part (one just copied from this one)
	 */
	let {
		voice,
		name,
		clock,
		view = $bindable(),
		bassStartsEmpty = false,
		pickupBar = false,
		onClose,
		onPick
	} = $props();

	const arranger = useArranger();
	const { melody } = arranger;

	const sheetNotation = $derived(
		voice === BASS_VOICE ? bassAbcInUse(arranger, { startsEmpty: bassStartsEmpty }) : undefined
	);
	const views = $derived(partViewsFor(arranger.arrangement.style, dev));
	/** The view chosen, or the first when it isn't offered for this song (a Celtic view on a bluegrass song). */
	const shown = $derived(views.some((each) => each.id === view) ? view : FIRST_PART_VIEW);
	const nothingWritten = $derived((sheetNotation ?? melody.notation).trim() === '');
</script>

<section class="flex flex-col gap-2 ui-card p-3 sm:p-4" aria-label="The picked part">
	<div class="flex flex-wrap items-center gap-3">
		<TabSwitch
			bind:value={() => shown, (picked) => (view = picked)}
			tabs={views}
			tips={TIPS.partPane.views}
			label="Show the part as"
		/>
		<h2 class="text-sm font-bold">{name}</h2>
		{#if onClose}
			<button
				type="button"
				class="ml-auto ui-button px-3 py-1 text-sm"
				aria-label="Close {name}"
				onclick={onClose}
				use:tooltip={TIPS.partPane.close}>✕</button
			>
		{/if}
	</div>
	{#if shown === 'sheet'}
		{#if nothingWritten}
			<p class="text-sm text-ink-soft">Nothing written yet. Draw it in the piano roll.</p>
		{:else}
			<SheetMusic notation={sheetNotation} {clock} />
		{/if}
	{:else}
		<MelodyDrawing {voice} {clock} {bassStartsEmpty} {pickupBar} {onPick} view={shown} />
	{/if}
</section>
