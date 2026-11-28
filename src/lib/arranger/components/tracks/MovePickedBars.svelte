<script>
	/**
	 * The picked bars on a part's lane, to drag along it: they snap to bar
	 * lines (one bar before the song's start too, for a pickup) and move
	 * there when let go (`onMove`, in quarters). A tap lets go of them. A
	 * finger drags them too, since they're picked (a swipe elsewhere scrolls).
	 * The host is the positioned lane.
	 */
	import { dragSideways } from '../../tracks/dragSideways.js';
	import { tooltip } from '$lib/tooltips/tooltip.js';
	import { TIPS } from '$lib/tooltips/tips.js';

	/**
	 * @type {{
	 *   span: { from: number, to: number },
	 *   barStarts: number[],
	 *   scale: ReturnType<typeof import('../../tracks/trackScale.js').trackScale>,
	 *   onMove: (quarters: number) => void,
	 *   onTap: () => void
	 * }}
	 *   span: the picked bars, quarters from bar 1; barStarts: where the song's bars start, in order
	 */
	let { span, barStarts, scale, onMove, onTap } = $props();

	/** How far it's dragged so far, snapped (quarters). */
	let shift = $state(0);

	/** Bar lines it can land on: the song's, and one bar before its start. */
	const places = $derived.by(() => {
		const [first, second] = barStarts;
		const before = first === undefined ? [] : [first - ((second ?? first + 4) - first)];
		return [...before, ...barStarts];
	});

	/** @param {number} dx pixels dragged */
	function snapped(dx) {
		const wanted = span.from + (scale.toQuarters(dx) - scale.toQuarters(0));
		const nearest = places.reduce(
			(best, place) => (Math.abs(place - wanted) < Math.abs(best - wanted) ? place : best),
			span.from
		);
		return nearest - span.from;
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events (Esc and Done let go by keyboard) -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="drag"
	class:dragging={shift !== 0}
	style:left="{scale.toX(span.from + shift)}px"
	style:width="{scale.toX(span.to) - scale.toX(span.from)}px"
	onclick={(event) => event.stopPropagation()}
	use:dragSideways={{
		onMove: (dx) => (shift = snapped(dx)),
		onEnd: (dx) => {
			const quarters = snapped(dx);
			shift = 0;
			if (quarters !== 0) onMove(quarters);
		},
		onTap
	}}
	use:tooltip={TIPS.tracks.virtuals.drag}
></div>

<style>
	.drag {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 2;
		cursor: grab;
	}

	.dragging {
		cursor: grabbing;
		border-radius: 3px;
		background: color-mix(in oklch, var(--color-accent) 22%, transparent);
		box-shadow: inset 0 0 0 2px var(--color-accent);
	}
</style>
