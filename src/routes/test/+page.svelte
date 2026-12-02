<script>
	/**
	 * Dev only: try createChordScaleObj (theory/chordScaleObject.js) on a
	 * chord symbol and see the object it returns. The context fields are
	 * optional. Delete this page once the function is tuned.
	 */
	import { createChordScaleObj } from '$lib/arranger/theory/chordScaleObject.js';

	let symbol = $state('E7');
	let key = $state('');
	let before = $state('');
	let after = $state('');
	let melody = $state('');
	let result = $state(/** @type {object | null} */ (null));

	function calculate() {
		result = createChordScaleObj(symbol, { key, before, after, melody });
	}

	/** The object as JSON, with each list of notes on one line (the steps stay one per line) */
	function shown(/** @type {object} */ value) {
		return JSON.stringify(value, null, 2).replace(/\[\s+("[^"\n]{0,4}",?\s*)+\]/g, (list) =>
			list.replace(/\s+/g, ' ')
		);
	}
</script>

<main style="padding: 1rem; font-family: system-ui; max-width: 60rem;">
	<h1>createChordScaleObj</h1>
	<form
		onsubmit={(event) => {
			event.preventDefault();
			calculate();
		}}
		style="display: grid; grid-template-columns: max-content 24rem; gap: 0.5rem; align-items: center;"
	>
		<label for="symbol">Chord symbol</label>
		<input id="symbol" bind:value={symbol} placeholder="E7, Dm7, G7alt, Cmaj7(#11)" />
		<label for="key">Key (optional)</label>
		<input id="key" bind:value={key} placeholder="G, Em" />
		<label for="before">Chords before (optional)</label>
		<input id="before" bind:value={before} placeholder="Bm7 E7 (in order, as many as you know)" />
		<label for="after">Chords after (optional)</label>
		<input id="after" bind:value={after} placeholder="Am7 D7 G (in order)" />
		<label for="melody">Melody notes (optional)</label>
		<input id="melody" bind:value={melody} placeholder="F# A" />
		<span></span>
		<button type="submit">Calculate</button>
	</form>
	{#if result}
		<pre style="margin-top: 1rem; white-space: pre-wrap;">{shown(result)}</pre>
	{/if}
</main>
