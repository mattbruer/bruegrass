<script>
	/**
	 * The part as a tin whistle fingering chart: under each note's name, the
	 * six holes, top (nearest the mouth) first, filled when covered, half
	 * filled when half covered; a + under them means blow harder (the upper
	 * octave). A stack shows its top note. Tap a note to hear it.
	 */
	import { tabX } from '../../tab/tabLayout.js';
	import { whistleFingering } from '../../winds/whistles.js';
	import { noteName } from '../../melody/roll/pitchRows.js';

	const HOLES = 6;
	const NAME_ROW = 22;
	const HOLE_ROW = 16;
	/** The space between the top hand's three holes and the bottom hand's. */
	const HAND_GAP = 8;
	const BLOW_ROW = 18;
	const HEIGHT = NAME_ROW + HOLES * HOLE_ROW + HAND_GAP + BLOW_ROW;

	/**
	 * @type {{
	 *   notes: import('../../melody/roll/editNotes.js').DrawnNote[],
	 *   whistle: import('../../winds/whistles.js').Whistle,
	 *   shift: number,
	 *   spelling: import('../../theory/musicInKey.js').Key,
	 *   bars: import('../../melody/roll/readScore.js').ScoreBar[],
	 *   tickWidth: number,
	 *   width: number,
	 *   labelWidth: number,
	 *   onSelect: (note: import('../../melody/roll/editNotes.js').DrawnNote) => void
	 * }} shift: semitones from the note as written to as the whistle plays it (the Key setting and the octaves it moves)
	 */
	let { notes, whistle, shift, spelling, bars, tickWidth, width, labelWidth, onSelect } = $props();

	const topNotes = $derived(
		[...Map.groupBy(notes, (note) => note.start).values()].map((stack) =>
			stack.reduce((top, note) => (note.midi > top.midi ? note : top))
		)
	);
	const fingered = $derived(
		topNotes.map((note) => {
			const played = note.midi + shift;
			const name = noteName(spelling, played).replace(/-?\d+$/, '');
			return { note, name, fingering: whistleFingering(played, whistle) };
		})
	);
	const barLines = $derived(
		bars.length ? [...bars.map((bar) => bar.start), bars.at(-1).start + bars.at(-1).length] : []
	);

	/** @param {number} hole 0 = top */
	function holeY(hole) {
		return NAME_ROW + (hole + 0.5) * HOLE_ROW + (hole >= HOLES / 2 ? HAND_GAP : 0);
	}

	/** @param {import('../../winds/whistles.js').WhistleFingering | null} fingering */
	function described(fingering) {
		if (!fingering) return 'off the whistle';
		const words = { x: 'covered', o: 'open', h: 'half' };
		const holes = fingering.holes.map((hole) => words[hole]).join(', ');
		return fingering.overblow ? `${holes}, blow harder` : holes;
	}
</script>

<div
	class="labels sticky left-0 z-10 shrink-0"
	style:width="{labelWidth}px"
	style:height="{HEIGHT}px"
>
	{#each { length: HOLES }, hole (hole)}
		<span class="label" style:top="{holeY(hole)}px">{hole + 1}</span>
	{/each}
</div>
<div
	class="strip relative"
	style:width="{width}px"
	style:height="{HEIGHT}px"
	aria-label="{whistle.name} whistle fingering"
>
	{#each barLines as start (start)}
		<span class="barline" style:left="{start * tickWidth}px"></span>
	{/each}
	{#each fingered as { note, name, fingering } (note.start)}
		<button
			type="button"
			class="note"
			style:left="{tabX(note.start, bars, tickWidth)}px"
			style:height="{HEIGHT}px"
			aria-label="{name}: {described(fingering)}"
			onclick={() => onSelect(note)}
		>
			<span class="name" style:height="{NAME_ROW}px">{name}</span>
			{#if fingering}
				{#each fingering.holes as hole, index (index)}
					<span class="hole {hole}" style:top="{holeY(index)}px"></span>
				{/each}
				{#if fingering.overblow}
					<span class="blow" style:top="{HEIGHT - BLOW_ROW / 2}px">+</span>
				{/if}
			{:else}
				<span class="off" style:top="{holeY(2)}px">—</span>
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
		width: 1.5rem;
		transform: translateX(-50%);
		cursor: pointer;
	}
	.name {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.75rem;
		font-weight: 700;
		white-space: nowrap;
		color: var(--color-ink);
	}
	.hole,
	.blow,
	.off {
		position: absolute;
		left: 50%;
		transform: translate(-50%, -50%);
	}
	.hole {
		width: 11px;
		height: 11px;
		border-radius: 50%;
		border: 1.5px solid var(--color-ink);
	}
	.hole.x {
		background: var(--color-ink);
	}
	.hole.h {
		background: linear-gradient(to right, var(--color-ink) 50%, transparent 50%);
	}
	.blow {
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--color-accent);
	}
	.off {
		color: var(--color-ink-soft);
	}
	@media (hover: hover) {
		.note:hover .name {
			color: var(--color-accent);
		}
	}
</style>
