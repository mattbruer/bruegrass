<script>
	/** Which tin whistle the song's whistle view is for: the one its key suggests until you pick one. */
	import { useArranger } from '../../state/context.js';
	import { WHISTLES } from '../../winds/whistles.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/** @type {{ whistle: string, suggested: string }} whistle: the one shown */
	let { whistle, suggested } = $props();

	const { song } = useArranger();
</script>

<label class="flex items-center gap-1.5 text-sm">
	<span class="text-ink-soft">Whistle in</span>
	<select
		class="ui-field px-2 py-1"
		value={whistle}
		onchange={(event) => (song.whistle = event.currentTarget.value)}
		use:tooltip={TIPS.melody.whistleKey}
	>
		{#each WHISTLES as each (each.id)}
			<option value={each.id}>{each.name}{each.id === suggested ? ' (suits the key)' : ''}</option>
		{/each}
	</select>
</label>
