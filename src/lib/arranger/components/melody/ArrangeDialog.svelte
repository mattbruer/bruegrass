<script>
	/**
	 * Everything that can be written from one lane (HarmonyChoices), in a
	 * roomy dialog in the middle of the screen: there are too many choices
	 * for a lane's small menu.
	 */
	import Dialog from '$lib/components/Dialog.svelte';
	import HarmonyChoices from './HarmonyChoices.svelte';

	/** @type {{ open: boolean, lead: string, name: string }} name: the lane's, for the title */
	let { open = $bindable(false), lead, name } = $props();
</script>

<Dialog bind:open title="Write lines from {name}" wide>
	<div class="p-6">
		<HarmonyChoices {lead} />
	</div>
</Dialog>
