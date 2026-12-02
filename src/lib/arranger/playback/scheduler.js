/**
 * Looping note streams for the lookahead scheduler.
 *
 * A stream walks through a sorted list of notes that repeats every `period`
 * seconds, handing out each note exactly once, in order, with its absolute
 * time (`cycle × period + note.time`, so there's no drift however long it
 * loops). The player asks for a small slice at a time, which keeps the work
 * of queuing notes spread evenly instead of arriving in one big burst.
 */

/**
 * @template {{ time: number }} T
 * @param {T[]} notes sorted by time, seconds from the start of a cycle
 * @param {number} period cycle length in seconds
 */
export function createStream(notes, period) {
	let cycle = 0;
	let index = 0;

	/** Absolute time of the note under the cursor. */
	const nextTime = () => cycle * period + notes[index].time;

	function advance() {
		index++;
		if (index >= notes.length) {
			index = 0;
			cycle++;
		}
	}

	return {
		/**
		 * Every note due before `until`, each with its index and absolute time.
		 * @param {number} until seconds from the start of playback
		 * @returns {{ note: T, index: number, at: number }[]}
		 */
		take(until) {
			/** @type {{ note: T, index: number, at: number }[]} */
			const due = [];
			if (notes.length === 0 || period <= 0) return due;
			while (nextTime() < until) {
				due.push({ note: notes[index], index, at: nextTime() });
				advance();
			}
			return due;
		},

		/**
		 * Skip notes whose time has already passed (after a stall), so nothing
		 * is ever played late.
		 * @param {number} time seconds from the start of playback
		 */
		skipBefore(time) {
			if (notes.length === 0 || period <= 0) return;
			// Jump whole cycles first, then step through the rest
			const behind = Math.floor((time - nextTime()) / period);
			if (behind > 0) cycle += behind;
			while (nextTime() < time) advance();
		}
	};
}

/**
 * Like createStream, but looping only a stretch of the notes: those from
 * `from` up to `to` seconds into a pass, played round and round, each note
 * at `cycle × (to − from) + its time − from`. A stream that spans several
 * passes (the bass and guitar vary from pass to pass) plays the next pass's
 * version of the stretch each time round. Notes that start before `from`
 * aren't played, as in Logic's cycle without chase.
 * @template {{ time: number }} T
 * @param {T[]} notes sorted by time
 * @param {number} period the notes' own repeat, in seconds
 * @param {{ from: number, to: number, passLength: number }} stretch seconds
 */
export function createStretchStream(notes, period, { from, to, passLength }) {
	const EPSILON = 1e-6;
	const length = to - from;
	const versions = Math.max(1, Math.round(period / passLength));
	const inVersion = Array.from({ length: versions }, (_, version) => {
		const shift = version * passLength;
		return notes.flatMap((note, index) =>
			note.time >= from + shift - EPSILON && note.time < to + shift - EPSILON
				? [{ index, time: note.time - shift - from }]
				: []
		);
	});
	let cycle = 0;
	let position = 0;

	const version = () => inVersion[cycle % versions];
	/** Moves to the next note, passing over a version with none. */
	function settle() {
		for (let tries = 0; tries <= versions && position >= version().length; tries++) {
			position = 0;
			cycle++;
		}
	}
	const nextTime = () => cycle * length + version()[position].time;
	const hasNotes = () => inVersion.some((list) => list.length > 0);
	settle();

	return {
		/** @param {number} until seconds from the start of playback */
		take(until) {
			/** @type {{ note: T, index: number, at: number }[]} */
			const due = [];
			if (!hasNotes() || length <= 0) return due;
			while (nextTime() < until) {
				const { index } = version()[position];
				due.push({ note: notes[index], index, at: nextTime() });
				position++;
				settle();
			}
			return due;
		},

		/** @param {number} time seconds from the start of playback */
		skipBefore(time) {
			if (!hasNotes() || length <= 0) return;
			const behind = Math.floor((time - nextTime()) / length);
			if (behind > 0) {
				cycle += behind;
				position = 0;
				settle();
			}
			while (nextTime() < time) {
				position++;
				settle();
			}
		}
	};
}
