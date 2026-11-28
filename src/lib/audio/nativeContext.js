/**
 * The browser's own AudioContext under Tone's. Tone wraps its context in
 * standardized-audio-context, whose worklet loader rewrites the code it
 * fetches and can't load a processor with `import` lines (the stretch
 * player, as Vite serves it in development). A native node in the native
 * context runs on the same audio clock as Tone's nodes, which is the point.
 *
 * `_nativeAudioContext` and `_nativeAudioNode` are that library's own
 * fields, not a public API: this is the one place that reaches for them.
 *
 * @param {typeof import('tone')} Tone
 * @returns {AudioContext}
 */
export function nativeContextOf(Tone) {
	const raw = /** @type {any} */ (Tone.getContext().rawContext);
	const native = raw._nativeAudioContext ?? raw;
	if (!(native instanceof AudioContext)) {
		throw new Error('The audio context underneath Tone could not be found.');
	}
	return native;
}

/**
 * The browser's own node under one of Tone's context's nodes, so a native
 * node (a worklet with imports) can play into Tone's graph: the mixer.
 * @param {AudioNode} node made in Tone's context
 * @returns {AudioNode}
 */
export function nativeNodeOf(node) {
	const native = /** @type {any} */ (node)._nativeAudioNode ?? node;
	if (!(native instanceof AudioNode)) {
		throw new Error('The audio node underneath Tone could not be found.');
	}
	return native;
}

/**
 * Keep one of Tone's nodes passing sound on while a native node plays into
 * it. Tone's context only connects a node onward while something it knows
 * of is playing into it (standardized-audio-context's "passive" nodes), and
 * it can't see a native node, so without this the native sound stops there,
 * silently, in every browser. A silent source of its own (a constant of 0,
 * adding nothing) plays into the node for that long.
 * @param {AudioNode} node one of Tone's context's nodes
 * @param {number} from audio-clock time
 * @param {number} until
 * @returns {() => void} lets go early (playback stopped)
 */
export function keptOpen(node, from, until) {
	const silence = node.context.createConstantSource();
	silence.offset.value = 0;
	silence.connect(node);
	silence.start(from);
	silence.stop(until);
	silence.onended = () => silence.disconnect();
	return () => {
		try {
			silence.stop();
		} catch {
			// already stopped
		}
	};
}
