<script>
	/**
	 * What the bass plays on (bassVoices.js), on its strip: a dropdown. The
	 * native select sits invisibly over the label, so a phone gets its own
	 * picker and a computer its menu. While stopped, a choice plays a note.
	 */
	import { BASS_VOICES, bassVoiceOf } from '../../../instruments/bassVoices.js';
	import { auditionBassNote } from '../../../playback/auditionNote.js';
	import { mixer } from '../../../mixer/mixer.svelte.js';
	import { useArranger } from '../../../state/context.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/** The note a choice is heard on: a G low on the bass (written, as the bass line's ABC writes it). */
	const PREVIEW_NOTE = 55;

	/** @type {{ channel: import('../../../mixer/mixer.svelte.js').ChannelSettings }} */
	let { channel } = $props();

	const { player, arrangement } = useArranger();
	let voice = $derived(bassVoiceOf(channel.instrument));

	/** @param {Event & { currentTarget: HTMLSelectElement }} event */
	function choose(event) {
		const bass = mixer.channels.find((each) => each.id === channel.id);
		if (bass) bass.instrument = event.currentTarget.value;
		if (!player.isPlaying)
			auditionBassNote(PREVIEW_NOTE, arrangement.transpose).catch(console.error);
	}
</script>

<label class="instrument ui-button" use:tooltip={TIPS.mixer.bassVoice}>
	<span class="name">{voice.short}</span>
	<svg class="chevron" viewBox="0 0 12 12" aria-hidden="true"
		><path
			d="M2.5 4.5 6 8l3.5-3.5"
			fill="none"
			stroke="currentColor"
			stroke-width="1.8"
			stroke-linecap="round"
			stroke-linejoin="round"
		/></svg
	>
	<select aria-label="{channel.name} plays on" value={voice.id} onchange={choose}>
		{#each BASS_VOICES as each (each.id)}
			<option value={each.id}>{each.name}</option>
		{/each}
	</select>
</label>

<style>
	.instrument {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.15rem;
		width: 100%;
		/* The name never widens the strip: it fits the strip, cut short if long */
		contain: inline-size;
		padding: 0.3rem 0.4rem;
		/* A touch smaller than a tune strip's button, so "Pizz cello" fits */
		font-size: 0.68rem;
		font-weight: 700;
		line-height: 1.15;
		cursor: pointer;
	}

	.instrument:has(select:focus-visible) {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.chevron {
		flex-shrink: 0;
		width: 0.75rem;
		height: 0.75rem;
		color: var(--color-ink-soft);
	}

	/* Invisible but tappable over the whole label; 16px so iPhone Safari doesn't zoom in */
	select {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		font-size: 16px;
		cursor: pointer;
	}
</style>
