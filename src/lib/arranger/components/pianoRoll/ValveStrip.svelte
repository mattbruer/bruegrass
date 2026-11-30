<script>
	/**
	 * The part as a horn's fingering chart: under each note's name (as the
	 * band hears it), its three valves, filled when pressed. A stack shows
	 * its top note (a horn plays one). Tap a note to hear it.
	 */
	import { tabX } from '../../tab/tabLayout.js';
	import { valvesFor } from '../../winds/valves.js';
	import { noteName } from '../../melody/roll/pitchRows.js';

	const VALVES = [1, 2, 3];
	const NAME_ROW = 22;
	const VALVE_ROW = 20;
	const HEIGHT = NAME_ROW + VALVES.length * VALVE_ROW + 8;

	/**
	 * @type {{
	 *   notes: import('../../melody/roll/editNotes.js').DrawnNote[],
	 *   horn: import('../../winds/valves.js').Horn,
	 *   shift: number,
	 *   spelling: import('../../theory/musicInKey.js').Key,
	 *   bars: import('../../melody/roll/readScore.js').ScoreBar[],
	 *   tickWidth: number,
	 *   width: number,
	 *   labelWidth: number,
	 *   onSelect: (note: import('../../melody/roll/editNotes.js').DrawnNote) => void
	 * }} shift: semitones the band plays the part up (the Key setting)
	 */
	let { notes, horn, shift, spelling, bars, tickWidth, width, labelWidth, onSelect } = $props();

	const topNotes = $derived(
		[...Map.groupBy(notes, (note) => note.start).values()].map((stack) =>
			stack.reduce((top, note) => (note.midi > top.midi ? note : top))
		)
	);
	const fingered = $derived(
		topNotes.map((note) => {
			const heard = note.midi + shift;
			return { note, name: noteName(spelling, heard), fingering: valvesFor(heard, horn) };
		})
	);
	const barLines = $derived(
		bars.length ? [...bars.map((bar) => bar.start), bars.at(-1).start + bars.at(-1).length] : []
	);

	/** @param {number[] | undefined} valves */
	function described(valves) {
		if (!valves) return 'out of range';
		return valves.length ? `valves ${valves.join(' ')}` : 'open';
	}
</script>

<div
	class="labels sticky left-0 z-10 shrink-0"
	style:width="{labelWidth}px"
	style:height="{HEIGHT}px"
>
	{#each VALVES as valve, index (valve)}
		<span class="label" style:top="{NAME_ROW + (index + 0.5) * VALVE_ROW}px">{valve}</span>
	{/each}
</div>
<div
	class="strip relative"
	style:width="{width}px"
	style:height="{HEIGHT}px"
	aria-label="{horn.name} fingering"
>
	{#each barLines as start (start)}
		<span class="barline" style:left="{start * tickWidth}px"></span>
	{/each}
	{#each fingered as { note, name, fingering } (note.start)}
		<button
			type="button"
			class="note"
			style:left="{tabX(note.start, bars, tickWidth)}px"
			aria-label="{name}: {described(fingering?.valves)}"
			onclick={() => onSelect(note)}
		>
			<span class="name" style:height="{NAME_ROW}px">{name}</span>
			{#if fingering}
				{#each VALVES as valve (valve)}
					<span class="valve-row" style:height="{VALVE_ROW}px">
						<span class="valve" class:down={fingering.valves.includes(valve)}></span>
					</span>
				{/each}
			{:else}
				<span class="out">—</span>
			{/if}
		</button>
	{/each}
</div>

<style>
	.labels,
	.strip {
		position: relative;
		background: var(--color-surface-deep);
	}
	.label {
		position: absolute;
		right: 0.5rem;
		transform: translateY(-50%);
		font-size: 0.7rem;
		color: var(--color-ink-soft);
	}
	.barline {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 1px;
		background: var(--color-ink-faint);
	}
	.note {
		position: absolute;
		top: 0;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		cursor: pointer;
	}
	.name {
		display: flex;
		align-items: center;
		font-size: 0.75rem;
		font-weight: 700;
		white-space: nowrap;
		color: var(--color-ink);
	}
	.valve-row {
		display: flex;
		align-items: center;
	}
	.valve {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		border: 1.5px solid var(--color-ink);
	}
	.valve.down {
		background: var(--color-ink);
	}
	.out {
		color: var(--color-ink-soft);
	}
	@media (hover: hover) {
		.note:hover .name {
			color: var(--color-accent);
		}
	}
</style>
