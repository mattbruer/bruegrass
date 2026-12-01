<script>
	/**
	 * Copy a line of the tune (the melody, a part you wrote, a generated
	 * line) to a lane of its own, to change by hand with the first kept. The
	 * host places it; `onCopied` hears the new lane's id, to open it.
	 */
	import { useArranger } from '../../state/context.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/**
	 * @type {{ part: string, class?: string, onCopied?: (id: string) => void }}
	 *   part: the line's id (a mixer channel: 'melody' or an extra part)
	 */
	let { part, class: className = '', onCopied } = $props();

	const { parts } = useArranger();

	function copy() {
		const id = parts.copy(part);
		if (id) onCopied?.(id);
	}
</script>

<button
	type="button"
	class="ui-button {className}"
	disabled={!parts.canAdd}
	onclick={copy}
	use:tooltip={parts.canAdd ? TIPS.tracks.copyPart : TIPS.tracks.copyPartFull}
	>Copy to a new lane</button
>
