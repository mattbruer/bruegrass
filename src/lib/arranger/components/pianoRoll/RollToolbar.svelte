<script>
	/**
	 * Above the piano roll: how finely notes snap, moving
	 * the part an octave, deleting the picked note, and the roll's zoom.
	 */
	import { GRIDS } from '../../melody/roll/ticks.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';
	import ZoomControl from '$lib/components/zoom/ZoomControl.svelte';
	import { settings } from '$lib/settings/settings.svelte.js';

	/** @type {{ drawing: import('../../melody/roll/MelodyDrawing.svelte.js').MelodyDrawing }} */
	let { drawing } = $props();

	function deleteSelected() {
		const index = drawing.selected;
		drawing.selected = -1;
		drawing.commit(drawing.notes.filter((_, i) => i !== index));
	}
</script>

<div class="mb-2 flex flex-wrap items-center gap-2 text-sm">
	<div class="flex gap-1" role="group" aria-label="Note lengths">
		{#each GRIDS as grid (grid.id)}
			<button
				type="button"
				class="ui-button px-3 py-1.5"
				class:ui-button-on={drawing.grid === grid.id}
				aria-pressed={drawing.grid === grid.id}
				onclick={() => drawing.setGrid(grid.id)}
				use:tooltip={TIPS.melody.roll.grids[grid.id]}>{grid.name}</button
			>
		{/each}
	</div>

	<div class="flex gap-1" role="group" aria-label="Octave">
		<button
			type="button"
			class="ui-button px-3 py-1.5"
			disabled={!drawing.canMoveOctave(-1)}
			onclick={() => drawing.moveOctave(-1)}
			use:tooltip={TIPS.melody.roll.octaveDown}>Octave down</button
		>
		<button
			type="button"
			class="ui-button px-3 py-1.5"
			disabled={!drawing.canMoveOctave(1)}
			onclick={() => drawing.moveOctave(1)}
			use:tooltip={TIPS.melody.roll.octaveUp}>Octave up</button
		>
	</div>

	<button
		type="button"
		class="ui-button px-3 py-1.5"
		disabled={drawing.selected < 0 || drawing.readOnly}
		onclick={deleteSelected}
		use:tooltip={TIPS.melody.roll.delete}>Delete note</button
	>

	<ZoomControl zoom={settings.pianoRoll.zoom} />
</div>
