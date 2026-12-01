/**
 * The ABC typed in the melody panel, with its chord symbols kept in the
 * chart: after a pause in typing, bars whose chords the typing changed are
 * written into the chart (melody/chartFollowsTune.js), and the tune's
 * symbols then follow the chart (state/tuneFollowsChart.svelte.js). The
 * pause keeps a half-typed `"Am` from reaching the chart. The tune's K:
 * names the song's key (melody/tuneKey.js). The generated
 * lines follow their leads then too, as after a piano-roll edit.
 */
import { chartWithTuneChords } from '../melody/chartFollowsTune.js';
import { chartInTuneKey } from '../melody/tuneKey.js';

/** How long the typing must stop before the chart follows. */
const PAUSE_MS = 700;

export class ChartFollowsTuneState {
	/** Bars the chart couldn't take from the tune, and why. @type {string[]} */
	problems = $state.raw([]);
	#arranger;
	/** The tune as abcjs read it before this run of typing. @type {any[][] | null} */
	#before = null;
	/** The ABC before this run of typing. */
	#abcBefore = '';
	#song = 0;
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	#timer;

	/** @param {import('./Arranger.svelte.js').Arranger} arranger */
	constructor(arranger) {
		this.#arranger = arranger;
	}

	/**
	 * The ABC as typed, in the melody panel's view of it.
	 * @param {string} text
	 */
	typed(text) {
		const { melody, songsLoaded } = this.#arranger;
		if (!this.#before || this.#song !== songsLoaded) {
			this.#before = melody.sequence;
			this.#abcBefore = melody.notation;
		}
		this.#song = songsLoaded;
		melody.abcView = text;
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.#follow(), PAUSE_MS);
	}

	#follow() {
		const before = this.#before;
		this.#before = null;
		const { melody, arrangement, songsLoaded } = this.#arranger;
		const after = melody.sequence;
		if (this.#song !== songsLoaded || !before || !after) return;
		if (arrangement.readError || arrangement.sections.length === 0) return;
		this.#arranger.linesFollowTyping(this.#abcBefore);
		const { text, problems } = chartWithTuneChords(
			arrangement.text,
			arrangement.sections,
			before,
			after
		);
		this.problems = problems;
		const keyed = chartInTuneKey(text, arrangement.key, melody.tune);
		if (keyed !== arrangement.text) arrangement.text = keyed;
	}
}
