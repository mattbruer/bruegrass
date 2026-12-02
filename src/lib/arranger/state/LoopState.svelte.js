/**
 * The loop: play the whole arrangement, one section, or a range of bars
 * within either. Bars are numbered from 1 within the chosen part.
 */
import { loopOffset, loopRegion, loopScope } from '../chart/loop.js';
import { settings } from '$lib/settings/settings.svelte.js';

/** The "section" value meaning the whole arrangement. */
export const WHOLE_ARRANGEMENT = -1;

export class LoopState {
	/** @type {import('./ArrangementState.svelte.js').ArrangementState} */
	#arrangement;

	/** Which section to loop (an index), or WHOLE_ARRANGEMENT. */
	section = $state(WHOLE_ARRANGEMENT);
	/** First bar of the loop, from 1. */
	from = $state(1);
	/** Last bar of the loop (Infinity = to the end). */
	to = $state(Infinity);

	/**
	 * Play goes round and round (else it plays once and stops). This device's
	 * habit, not the song's, so it stays as it is from song to song.
	 */
	get repeats() {
		return this.#playingThrough ? this.cycleBars !== null : settings.loopPlayback;
	}
	set repeats(on) {
		settings.loopPlayback = on;
	}

	/** @param {import('./ArrangementState.svelte.js').ArrangementState} arrangement */
	constructor(arrangement) {
		this.#arrangement = arrangement;
	}

	/**
	 * While a page plays the song through (Tracks): bars it cycles, round and
	 * round (null: none, it plays once). Numbered from 1 in the whole song.
	 * @type {{ from: number, to: number } | null}
	 */
	cycleBars = $state.raw(null);

	/**
	 * The stretch within those bars that really loops, quarters from the whole
	 * song's bar 1 (the start is negative in the pickup bar). Null: all of them.
	 * @type {{ from: number, to: number } | null}
	 */
	cycleWindow = $state.raw(null);

	#choice = $derived(
		this.#playingThrough && this.cycleBars
			? { section: WHOLE_ARRANGEMENT, ...this.cycleBars }
			: { section: this.section, from: this.from, to: this.to }
	);

	/** How many bars the chosen part has. */
	barCount = $derived(loopScope(this.#arrangement.sections, this.section).length);

	/** A page that plays the whole song once (Tracks) has set the loop aside. */
	#playingThrough = $state(false);

	/** Only part of the arrangement is chosen (so the loop bar is highlighted), or a cycle is on. */
	isPartial = $derived(
		this.#playingThrough
			? this.cycleBars !== null
			: this.barCount > 0 &&
					(this.section !== WHOLE_ARRANGEMENT ||
						(Number(this.from) || 1) > 1 ||
						Math.min(this.to, this.barCount) < this.barCount)
	);

	/** What actually plays (and scrolls past): the loop region, or everything. */
	sectionsToPlay = $derived(
		this.isPartial
			? loopRegion(this.#arrangement.sections, this.#choice)
			: this.#arrangement.sections
	);

	/** Where the loop starts in the whole song, in quarter notes (for the melody). */
	startInSong = $derived(this.isPartial ? loopOffset(this.#arrangement.sections, this.#choice) : 0);

	/**
	 * What plays runs to the song's last bar, so it leads back to the top and the
	 * melody's pickup comes round at its end (a cycle that stops sooner has no pickup to come round to).
	 */
	reachesSongEnd = $derived.by(() => {
		if (!this.isPartial) return true;
		const sections = this.#arrangement.sections;
		const played = loopScope(sections, this.#choice.section);
		const lastPlayed = played[Math.min(played.length, Math.max(1, this.#choice.to)) - 1];
		const lastOfSong = loopScope(sections, WHOLE_ARRANGEMENT).at(-1);
		return (
			lastPlayed?.section === lastOfSong?.section && lastPlayed?.measure === lastOfSong?.measure
		);
	});

	/** The stretch that loops, quarters from the top of what plays (null: all of it). */
	windowInPass = $derived.by(() => {
		const window = this.#playingThrough && this.cycleBars ? this.cycleWindow : null;
		return window
			? { from: window.from - this.startInSong, to: window.to - this.startInSong }
			: null;
	});

	/** After picking a section: loop all of its bars. */
	useAllBarsOfSection() {
		this.from = 1;
		this.to = this.barCount;
	}

	/**
	 * Play the whole song once, from wherever Play is, until the returned
	 * function is called: for a page like Tracks, which plays like a DAW.
	 * The loop you chose is kept for when you go back.
	 */
	playThroughWhile() {
		this.#playingThrough = true;
		return () => {
			this.#playingThrough = false;
			this.cycleBars = null;
			this.cycleWindow = null;
		};
	}

	/** Go back to looping the whole arrangement. */
	loopEverything() {
		this.section = WHOLE_ARRANGEMENT;
		this.from = 1;
		this.to = Infinity;
	}
}
