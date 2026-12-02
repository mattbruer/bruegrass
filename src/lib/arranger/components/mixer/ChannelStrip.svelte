<script>
	/**
	 * One instrument's channel strip, top to bottom: what it plays on (a
	 * tune channel, the bass), how much it sends to the reverb, pan, mute/solo, fader.
	 */
	import Strip from './Strip.svelte';
	import Slider from './Slider.svelte';
	import MuteSoloButtons from './MuteSoloButtons.svelte';
	import ChannelFader from './ChannelFader.svelte';
	import ChannelInstrument from './instruments/ChannelInstrument.svelte';
	import { PAN_SCALE, SEND_SCALE } from './controlScales.js';
	import { defaultChannel } from '../../mixer/mixer.svelte.js';
	import { audioTaps } from '../../mixer/mixerGraph.svelte.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/**
	 * @type {{
	 *   channel: import('../../mixer/mixer.svelte.js').ChannelSettings,
	 *   name?: string,
	 *   input?: import('../../../audio/analysis/taps.js').StereoTap | null
	 * }}
	 *   name: as the song calls the part; input: a mic to meter instead of the channel (an armed track's)
	 */
	let { channel, name: givenName, input = null } = $props();
	const name = $derived(givenName ?? channel.name);

	/** Where resetting each control puts it back to. */
	let defaults = $derived(defaultChannel(channel.id));
</script>

<Strip id={channel.id} {name}>
	<ChannelInstrument {channel} />

	<!-- How much goes to the reverb: none at the left, the most at the right -->
	<Slider
		name="Reverb"
		bind:value={channel.send}
		{...SEND_SCALE}
		showValue={false}
		reset={defaults.send}
		label="{name} reverb send"
		tip={TIPS.mixer.send}
	/>

	<Slider
		name="Pan"
		bind:value={channel.pan}
		{...PAN_SCALE}
		reset={defaults.pan}
		label="{name} pan"
		tip={TIPS.mixer.pan}
	/>

	<MuteSoloButtons settings={channel} {name} />
	<ChannelFader
		level={channel}
		reset={defaults.volume}
		label={name}
		meter={input ?? audioTaps.current?.channels.get(channel.id) ?? null}
		tip={TIPS.mixer.fader}
	/>
</Strip>
