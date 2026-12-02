<script>
	/**
	 * Bluesy, one switch for the song: every generated line prefers a bluesy
	 * reading (I7, IV7, V7, the key's blue notes, a ♯IV°7 on the way home)
	 * wherever the melody allows it (melody/blues/). Turning it rewrites them all.
	 */
	import { useArranger } from '../../state/context.js';
	import { isBluesy } from '../../melody/blues/bluesyTune.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	const { melody, parts } = useArranger();

	const on = $derived(isBluesy(melody.notation));
</script>

<button
	type="button"
	class="ui-button px-3 py-1.5"
	class:ui-button-on={on}
	aria-pressed={on}
	onclick={() => parts.setBluesy(!on)}
	use:tooltip={TIPS.melody.blues}>Bluesy</button
>
