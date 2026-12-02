<script>
	/**
	 * Hear only a lane and the lines generated from it (solos them in the
	 * mixer); tapped again, the whole band.
	 */
	import { useArranger } from '../../state/context.js';
	import { mixer } from '../../mixer/mixer.svelte.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/** @type {{ lead: string }} lead: the lane the lines are written from */
	let { lead } = $props();

	const { melody } = useArranger();

	const group = $derived([
		lead,
		...melody.generated.filter((each) => each.lead === lead).map((each) => each.id)
	]);
	const only = $derived(
		mixer.channels.every((channel) => channel.solo === group.includes(channel.id))
	);

	function toggle() {
		const on = !only;
		for (const channel of mixer.channels) channel.solo = on && group.includes(channel.id);
	}
</script>

<button
	type="button"
	class="ui-button px-3 py-1.5"
	class:ui-button-on={only}
	aria-pressed={only}
	onclick={toggle}
	use:tooltip={TIPS.melody.harmonyOptions.singers}>Just the lead and its lines</button
>
