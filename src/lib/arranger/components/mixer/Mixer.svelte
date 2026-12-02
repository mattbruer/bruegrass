<script>
	/**
	 * The mixer: a tray of channel strips in one row (swipe sideways on a
	 * narrow screen). An instrument strip each (and one per harmony part the
	 * song has, and one per record track with a take or armed with its mic
	 * open, which then meters the mic), then the reverb aux, the
	 * master, and a small visualiser of what reaches the speakers.
	 */
	import { mixer } from '../../mixer/mixer.svelte.js';
	import ChannelStrip from './ChannelStrip.svelte';
	import ReverbStrip from './ReverbStrip.svelte';
	import MasterStrip from './MasterStrip.svelte';
	import MasterScope from './scope/MasterScope.svelte';
	import EqWindow from './eq/EqWindow.svelte';
	import ListeningSetupsDialog from './listening/ListeningSetupsDialog.svelte';
	import { useArranger } from '../../state/context.js';
	import {
		channelsInUse,
		isTuneChannel,
		voiceChannels
	} from '../../melody/harmony/partChannels.js';
	import { isRecordTrack } from '../../takes/recordTracks.js';

	const { melody, recording, parts } = useArranger();
	const tuneChannels = $derived(
		new Set([...channelsInUse(melody.line), ...(melody.tune ? voiceChannels(melody.tune) : [])])
	);
	/** The record track whose mic is open: its strip meters the mic, as a console's does while armed. */
	const listeningOn = $derived(recording.inputTap ? recording.armedTrack : null);
	/** Melody always; a part's strip only while the song has that part, a track's while it has a take or is listening. */
	const shown = $derived(
		mixer.channels.filter((channel) => {
			if (isRecordTrack(channel.id))
				return recording.tracksInUse.has(channel.id) || channel.id === listeningOn;
			return channel.id === 'melody' || !isTuneChannel(channel.id) || tuneChannels.has(channel.id);
		})
	);
</script>

<section aria-label="Mixer">
	<div class="console">
		{#each shown as channel (channel.id)}
			<ChannelStrip
				{channel}
				name={parts.name(channel.id, channel.name)}
				input={channel.id === listeningOn ? recording.inputTap : null}
			/>
		{/each}
		<ReverbStrip />
		<MasterStrip />
		<MasterScope />
	</div>

	<!-- (hidden on a phone on its side, to make room) -->
	<p class="hint mt-2 text-xs text-ink-soft">
		Drag a control by its cap. Tap a value, or double-click a cap, to reset it.
	</p>
</section>

<!-- One EQ window for whichever strip's EQ is open -->
<EqWindow />
<!-- What the melody or a harmony part plays on -->
<!-- Listening setups: every strip's EQ, tuned for a speaker or headphones -->
<ListeningSetupsDialog />

<style>
	/* The tray, sunk into the page, with the strips standing in it */
	.console {
		display: flex;
		align-items: stretch;
		gap: 0.75rem;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		/* Inside the mixer, up/down is for the faders: only sideways swipes scroll */
		touch-action: pan-x;
		border-radius: var(--corner-panel);
		background: var(--mixer-tray);
		padding: 0.85rem;
		box-shadow: var(--shadow-inset);
		color: var(--color-ink);
	}

	/* Short screens (a phone on its side): shorter faders, so the mixer fits */
	@media (max-height: 600px) {
		.console {
			--fader-length: 7rem;
			padding: 0.5rem;
		}

		.hint {
			display: none;
		}
	}
</style>
