/**
 * Lets an audio context sleep while nothing plays. A running context keeps
 * the device's audio going even when silent (Safari shows a speaker in the
 * address bar, and it costs battery), so whatever makes sound holds the
 * context awake while it plays and lets go after. Once nothing holds it,
 * the context is suspended after a few seconds, so the last notes and the
 * reverb ring out; the next hold resumes it.
 *
 * While a context sleeps its clock stands still: anything that schedules on
 * the audio clock must hold it first.
 */

/** How long a context stays up after the last hold is let go (the reverb's tail fits). */
const SLEEP_AFTER_SECONDS = 5;

/**
 * @typedef {Pick<AudioContext, 'state' | 'resume' | 'suspend'>} SleepableContext
 * @typedef {{ holds: number, timer: ReturnType<typeof setTimeout> | undefined }} Watch
 */

/** @type {WeakMap<SleepableContext, Watch>} */
const watches = new WeakMap();

/**
 * Keep a context running until the returned function is called. Call it
 * before the first await of a tap, where you can: iPhone only starts audio
 * from a user gesture.
 * @param {SleepableContext} context
 * @returns {() => void} lets go (safe to call more than once)
 */
export function keepAwake(context) {
	const watch = watchOf(context);
	watch.holds++;
	clearTimeout(watch.timer);
	// Even when it says running: a suspend may still be on its way
	if (context.state !== 'closed') context.resume();

	let released = false;
	return () => {
		if (released) return;
		released = true;
		watch.holds--;
		if (watch.holds === 0)
			watch.timer = setTimeout(() => sleep(context), SLEEP_AFTER_SECONDS * 1000);
	};
}

/** @param {SleepableContext} context */
function sleep(context) {
	if (watchOf(context).holds === 0 && context.state === 'running') context.suspend();
}

/** @param {SleepableContext} context */
function watchOf(context) {
	let watch = watches.get(context);
	if (!watch) {
		watch = { holds: 0, timer: undefined };
		watches.set(context, watch);
	}
	return watch;
}
