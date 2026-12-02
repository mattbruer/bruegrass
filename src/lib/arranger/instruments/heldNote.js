/**
 * A note held longer than its sample (a pad's strings, an organ): played as
 * pieces, the first from the start, each next one from the sample's middle
 * (past the attack, before its end), crossfading into the one before, as a
 * sampler's loop does. Seconds as they sound (the sample's length at its playback rate).
 */

/** Where the looped middle starts, after the attack. */
const MIDDLE_FROM = 1;
/** Left off the sample's end (the recording may tail off or stop short). */
const END_LEFT_OFF = 0.3;
/** How long each piece fades into the next. */
export const CROSSFADE = 0.25;

/**
 * @typedef {{ at: number, offset: number, length: number }} Piece
 *   at: when it starts, from the note's start; offset: where in the sample; length: how long it plays
 */

/**
 * @param {number} duration the note's
 * @param {number} sampleSeconds the sample's
 * @returns {Piece[]}
 */
export function heldPieces(duration, sampleSeconds) {
	const usable = sampleSeconds - END_LEFT_OFF;
	const middle = usable - MIDDLE_FROM;
	if (duration <= usable || middle < 2 * CROSSFADE) return [{ at: 0, offset: 0, length: duration }];
	/** @type {Piece[]} */
	const pieces = [{ at: 0, offset: 0, length: usable }];
	let at = usable - CROSSFADE;
	while (at + CROSSFADE < duration) {
		const length = Math.min(middle, duration - at);
		pieces.push({ at, offset: MIDDLE_FROM, length });
		at += middle - CROSSFADE;
	}
	return pieces;
}
