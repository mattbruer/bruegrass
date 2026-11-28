<script>
	/**
	 * What a channel plays on, wherever its controls are (a mixer strip, a
	 * Transcribe lane): the bass a dropdown of its few voices, a tune channel
	 * the button to every instrument. Other channels show nothing.
	 */
	import BassVoiceSelect from './BassVoiceSelect.svelte';
	import InstrumentButton from './InstrumentButton.svelte';
	import { BASS_VOICE } from '../../../bass/readBass.js';

	/** @type {{ channel: import('../../../mixer/mixer.svelte.js').ChannelSettings }} */
	let { channel } = $props();
</script>

{#if channel.id === BASS_VOICE}
	<BassVoiceSelect {channel} />
{:else if channel.instrument !== undefined}
	<InstrumentButton {channel} />
{/if}
