/**
 * A Svelte action for the tracks' playhead: every frame, put it where the
 * band is, or where Play will start from when stopped. While playing, it's
 * kept in view by scrolling the tracks when it runs off the visible part;
 * stopped, the lanes stay where you scrolled them.
 */
import { onEveryFrame } from '../../audio/analysis/frameLoop.js';

/** Where the playhead lands after a scroll, as a share of the visible width. */
const LAND_AT = 1 / 3;

/**
 * @typedef {{ timeNow: () => number, startsAt: () => number, toX: (quarters: number) => number, scroller: HTMLElement | undefined, headerWidth: number }} PlayheadParams
 *   timeNow: quarter notes from bar 1, NaN when stopped; startsAt: where Play starts from, when stopped; toX: pixels into the lanes
 * @param {HTMLElement} node the playhead line
 * @param {PlayheadParams} params
 */
export function followPlayhead(node, params) {
	let current = params;

	const stop = onEveryFrame(() => {
		const time = current.timeNow();
		const playing = Number.isFinite(time);
		const x = current.toX(playing ? time : current.startsAt());
		node.style.transform = `translateX(${x}px)`;
		if (playing) keepInView(x);
	});

	/** @param {number} x */
	function keepInView(x) {
		const scroller = current.scroller;
		if (!scroller) return;
		const visible = scroller.clientWidth - current.headerWidth;
		if (x >= scroller.scrollLeft && x < scroller.scrollLeft + visible) return;
		scroller.scrollLeft = x - visible * LAND_AT;
	}

	return {
		/** @param {PlayheadParams} next */
		update(next) {
			current = next;
		},
		destroy: stop
	};
}
