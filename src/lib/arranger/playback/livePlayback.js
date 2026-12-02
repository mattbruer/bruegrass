/**
 * Live playback: the band (instruments/band.js) playing the song on a loop
 * through the live mixer, until stopped.
 */
import { forPlayback } from '$lib/audio/audioSession.js';
import { keepAwake } from '$lib/audio/keepAwake.js';
import { nativeContextOf } from '$lib/audio/nativeContext.js';
import { preparePerformance } from '../instruments/performance.js';
import { createBand } from '../instruments/band.js';
import { bassVoiceIn } from '../instruments/bassVoices.js';
import { getChannel } from '../mixer/mixerGraph.svelte.js';
import { mixer } from '../mixer/mixer.svelte.js';
import { channelInstrument } from '../instruments/tuneInstruments.js';
import { createStream, createStretchStream } from './scheduler.js';
import { rhythm } from '../chart/timeline.js';
import { songClickGrid } from './metronome/clickGrid.js';
import { createTakePlayback } from '../takes/playTakes.js';
import { songStartOf } from './songStart.js';
import { firstBar } from '../takes/takeTiming.js';

/** Lead before the first note, so nothing is clipped (seconds). */
const START_DELAY = 0.1;
/** Queue notes this far ahead of the audio clock (seconds). */
const LOOKAHEAD = 2;
/** Seconds between scheduler runs; each queues only what's newly due. */
const TICK = 0.1;

/**
 * Play the arrangement on a loop until stopped. Resolves once the first pass
 * is scheduled; later passes are scheduled shortly before they start.
 * @param {import('../chart/timeline.js').Section[]} sections
 * @param {{
 *   capo?: number, transpose?: number, bpm?: number,
 *   melody?: import('../melody/melody.js').MelodyPart | null,
 *   bass?: import('../instruments/bassline.js').BassNote[] | null, offset?: number,
 *   chops?: import('../instruments/chopEdits.js').ChopEdits,
 *   guitar?: import('../instruments/guitarEdits.js').GuitarEdits,
 *   swing?: number,
 *   tempoCurve?: import('../chart/tempoCurve.js').TempoPoint[],
 *   takes?: import('../takes/playTakes.js').PlayableClip[],
 *   regionStart?: number, countIn?: number, passes?: number, from?: number,
 *   cycle?: { from: number, to: number } | null
 * }} options
 *   capo: the guitar's, for its shapes only; transpose: the Key, semitones for every instrument;
 *   melody: from melodyEvents() for these sections at this tempo, played on
 *   the guitar samples through the Melody channel, locked to the band;
 *   bass, offset: the song's edited bass line and where these sections start
 *   in it (quarters), see preparePerformance; chops: the mandolin chops you've changed; guitar: what you've changed about the guitar's chords;
 *   takes: recorded takes to play with it; regionStart: where these sections
 *   start in the song (seconds), for the takes;
 *   countIn: at least this long before bar 1 (seconds), e.g. a bar of clicks to record after;
 *   passes: play only this many passes (default: loop until stopped);
 *   from: start this far into the pass (quarters), to carry on where it stopped;
 *   cycle: loop only this stretch of the pass (quarters from the pass's bar 1, the start may be
 *   negative: in the pickup bar), anywhere in a bar, as in Logic
 * @returns {Promise<{
 *   stop: () => void,
 *   barOne: number,
 *   pickup: number,
 *   passLength: number,
 *   beats: () => { elapsed: number, length: number } | null,
 *   secondsLeft: () => number,
 *   clicks: { origin: number, from: number, clock: import('../chart/tempoCurve.js').TempoClock, grid: import('./metronome/clickGrid.js').ClickGrid },
 *   position: () => (import('../chart/timeline.js').SlotPosition & { beat: number, role: 'boom' | 'chuck', progress: number }) | null
 * }>}
 */
export async function playArrangement(sections, options = {}) {
	/*
	 * iPhone: the ring/silent switch mutes Web Audio unless the page says it
	 * plays music, as a music app does (Safari 16.4+'s Audio Session API).
	 * Set before anything is awaited, while we're still inside the tap.
	 */
	forPlayback();

	const performance = preparePerformance(sections, {
		...options,
		loop: true,
		bassVoice: bassVoiceIn(mixer.channels)
	});
	const { passLength: duration, quarter, clock } = performance;
	const { slots: positions, beats: grid } = rhythm(sections);

	const Tone = await import('tone');
	await Tone.start();
	const band = await createBand(Tone, performance, getChannel, {
		instrumentOf: (channelId) => channelInstrument(mixer.channels, channelId)
	});

	/*
	 * Timing. Every note is placed on the audio hardware's sample clock at an
	 * absolute time, start + pass × duration + offset, all from one fixed
	 * origin; nothing is timed relative to the previous note or pass, so error
	 * can't accumulate however long it loops. The timer below only decides
	 * *when to queue* upcoming passes. It runs on Tone's clock (a worker
	 * ticking against the audio clock, unaffected by background-tab timer
	 * throttling), queues everything due within the lookahead, catches up if
	 * it was ever late, and never plays a note after its time has passed.
	 */
	const context = Tone.getContext();
	// A pickup is a whole bar before bar 1 (songStart.js); the count-in comes before that
	// A cycle loops a stretch of the pass, which may start or end anywhere in a bar
	const cycle = options.cycle ?? null;
	const stretch = cycle && { from: clock.secondsAt(cycle.from), to: clock.secondsAt(cycle.to) };
	const loopSeconds = stretch ? stretch.to - stretch.from : duration;
	const from = cycle ? 0 : (options.from ?? 0);
	const hasPickup = from === 0 && !cycle && (performance.melody?.leadIn ?? 0) > 0;
	const pickupBar = -clock.secondsAt(
		songStartOf(hasPickup, firstBar(sections, 60 / quarter).quarters)
	);
	const lead = pickupBar + (options.countIn ?? 0);
	const takes = await createTakePlayback(
		Tone,
		options.takes ?? [],
		stretch
			? { regionStart: (options.regionStart ?? 0) + stretch.from, passLength: loopSeconds, lead: 0 }
			: { regionStart: options.regionStart ?? 0, passLength: duration, lead: pickupBar },
		getChannel
	);
	const letGo = keepAwake(nativeContextOf(Tone)); // let go in stop()
	// Carrying on part way through: bar 1 was in the past, and the notes before now are skipped
	// (A cycle's `start` is where its stretch begins, so the clock below counts from there)
	const start = stretch
		? Tone.now() + START_DELAY + lead
		: Tone.now() + START_DELAY + lead - clock.secondsAt(from);
	const end = options.passes ? options.passes * loopSeconds : Infinity;
	/** Where bar 1 of the pass falls, if the pass were played from its top (audio-clock seconds). */
	const barOneAt = start - (stretch?.from ?? 0);
	/** Seconds into the pass that the audio clock says it is, looping inside the cycle's stretch. */
	const inPassSeconds = (/** @type {number} */ elapsed) =>
		stretch ? stretch.from + (elapsed < 0 ? elapsed : elapsed % loopSeconds) : elapsed;
	/** @type {number | undefined} */
	let timer;
	let stopped = false;

	const streams = [
		...band.streams.map(({ notes, intro, period, play }) => ({
			stream: stretch
				? createStretchStream(
						intro ? [...intro, ...notes].sort((a, b) => a.time - b.time) : notes,
						period,
						{ ...stretch, passLength: duration }
					)
				: createStream(notes, period),
			play
		})),
		{ stream: createStream(takes.stream.notes, takes.stream.period), play: takes.stream.play }
	];
	if (from === 0 && !stretch) band.playIntro(start);

	/*
	 * Lookahead scheduler: every TICK, queue just the notes due within the
	 * lookahead. The work is spread evenly (a few notes per tick) instead of a
	 * whole pass at once, which would stall the main thread and make the
	 * scrolling chart stutter.
	 */
	function tick() {
		if (stopped) return;
		const now = Tone.now() - start;
		for (const { stream, play } of streams) {
			stream.skipBefore(now); // never play a note late
			for (const { note, index, at } of stream.take(Math.min(now + LOOKAHEAD, end))) {
				play(note, index, start + at);
			}
		}
		timer = context.setTimeout(tick, TICK);
	}

	tick();

	return {
		/** The audio-clock time of bar 1 of the first pass (seconds). */
		barOne: barOneAt,
		/** When the band comes in: bar 1, or where it carries on from (audio-clock seconds). */
		startsAt: start + (stretch ? 0 : clock.secondsAt(from)),
		/** Where the song starts: the pickup bar, else where the band comes in (audio-clock seconds). */
		songStartsAt: start + (stretch ? 0 : clock.secondsAt(from) - pickupBar),
		/** How long the melody's pickup is before bar 1 (seconds; 0 without one). */
		pickup: performance.melody?.leadIn ?? 0,
		/** One pass, in seconds (a cycle's stretch, when there is one). */
		passLength: loopSeconds,
		/** Seconds until the last pass ends (Infinity while it loops). */
		secondsLeft: () => start + end - Tone.now(),
		/**
		 * The audio clock in quarter notes: `elapsed` from bar 1 of the first
		 * pass (negative during the melody's pickup), `length` of one pass.
		 */
		beats() {
			if (stopped || Tone.immediate() - start >= end) return null; // done, only ringing
			return {
				elapsed: clock.quartersAt(inPassSeconds(Tone.immediate() - start)),
				length: clock.passQuarters
			};
		},
		/** Where playback is right now, by the audio clock. */
		position() {
			const elapsed = Tone.immediate() - start;
			if (stopped || elapsed < 0 || elapsed >= end) return null;
			const inPass = Math.max(0, clock.quartersAt(inPassSeconds(elapsed)) % clock.passQuarters);
			const q = Math.min(Math.floor(inPass), grid.length - 1);
			const slot = positions[grid[q].slot];
			return {
				...slot,
				beat: q - slot.start, // quarter note within this chord
				role: grid[q].role,
				// progress: 0–1 through the current pass, for smooth scrolling
				progress: inPass / clock.passQuarters
			};
		},
		/**
		 * The song's clicks, on this playback's clock (for a metronome that
		 * follows the bars), from when the band comes in: before that is the count-in's.
		 */
		clicks: {
			...(stretch && cycle
				? {
						origin: start,
						from: start,
						clock: shiftedClock(clock, cycle.from),
						grid: clicksBetween(
							songClickGrid(sections),
							cycle,
							firstBar(sections, 60 / quarter).quarters
						)
					}
				: {
						origin: start,
						from: start + clock.secondsAt(from),
						clock,
						grid: songClickGrid(sections)
					})
		},
		stop() {
			stopped = true;
			if (timer !== undefined) context.clearTimeout(timer);
			band.stop();
			takes.stop();
			letGo();
		}
	};
}

/**
 * The clock as counted from a point in the pass (quarters), for a click grid that starts there.
 * @param {import('../chart/tempoCurve.js').TempoClock} clock
 * @param {number} at
 * @returns {import('../chart/tempoCurve.js').TempoClock}
 */
function shiftedClock(clock, at) {
	const origin = clock.secondsAt(at);
	return {
		...clock,
		secondsAt: (quarters) => clock.secondsAt(quarters + at) - origin,
		quartersAt: (seconds) => clock.quartersAt(seconds + origin) - at
	};
}

/**
 * The clicks that fall inside a cycle, counted from its start. A cycle that
 * starts in the pickup bar gets that bar's clicks too (a bar like bar 1 before it).
 * @param {import('./metronome/clickGrid.js').ClickGrid} grid
 * @param {{ from: number, to: number }} cycle quarters
 * @param {number} barQuarters bar 1's length
 * @returns {import('./metronome/clickGrid.js').ClickGrid}
 */
function clicksBetween(grid, { from, to }, barQuarters) {
	const pickupClicks = Array.from({ length: Math.round(barQuarters) }, (_, i) => ({
		at: i - Math.round(barQuarters),
		accent: i === 0
	}));
	return {
		lengthQuarters: to - from,
		beats: [...pickupClicks, ...grid.beats]
			.filter(({ at }) => at >= from - 1e-6 && at < to - 1e-6)
			.map(({ at, accent }) => ({ at: at - from, accent }))
	};
}
