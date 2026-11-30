/**
 * How a player plays grace notes, as plain data, and the tune's notes
 * played that way. abcjs gives each grace note real time taken from the
 * note after it; a player plays it as a quick ornament on the beat, with
 * one pick stroke: the grace note is picked, the note it leads into comes
 * in under the left hand (a hammer-on, pull-off or slide), not picked again.
 *
 * Sketch (dev/grace): lengths are guesses, to be set by ear.
 */

/**
 * @typedef {{ name: string, eachSeconds: number, graceLevelDb: number, mainLevelDb: number, mainSkip: number } | null} GraceReading
 *   eachSeconds: how long each grace note sounds; graceLevelDb, mainLevelDb:
 *   against a picked note; mainSkip: seconds of the main note's sample left
 *   out (its pick attack), so it isn't heard as picked again. null: as abcjs plays it
 * @typedef {{ time: number, length: number, pitch: number, isGrace: boolean }} WrittenNote
 *   time, length in quarters, as abcjs plays them
 * @typedef {{ time: number, length: number, pitch: number, levelDb: number, skip: number }} PlayedNote
 *   time, length in seconds
 */

/** @type {Record<string, GraceReading>} */
export const GRACE_READINGS = {
	asNow: null,
	celtic: {
		name: 'Celtic cut: a click, barely a pitch',
		eachSeconds: 0.025,
		graceLevelDb: -5,
		mainLevelDb: -2,
		mainSkip: 0.012
	},
	bluegrass: {
		name: 'Bluegrass hammer-on: heard, slidey',
		eachSeconds: 0.06,
		graceLevelDb: 0,
		mainLevelDb: -3,
		mainSkip: 0.012
	}
};

/**
 * The notes abcjs plays (setUpAudio), marked: a grace note is the only one with no place in the text.
 * @param {any[]} track one of setUpAudio's tracks
 * @returns {WrittenNote[]}
 */
export function writtenNotes(track) {
	return track
		.filter((item) => item.cmd === 'note')
		.map((item) => ({
			time: item.start * 4,
			length: item.duration * 4,
			pitch: item.pitch,
			isGrace: item.startChar === undefined
		}));
}

/**
 * @param {WrittenNote[]} notes
 * @param {GraceReading} reading
 * @param {number} secondsPerQuarter
 * @returns {PlayedNote[]}
 */
export function playedWithGraces(notes, reading, secondsPerQuarter) {
	if (!reading) return notes.map((note) => asWritten(note, secondsPerQuarter));
	return withGracesGrouped(notes).flatMap(({ graces, main }) =>
		ornamented(graces, main, reading, secondsPerQuarter)
	);
}

/**
 * @param {WrittenNote} note
 * @param {number} secondsPerQuarter
 * @returns {PlayedNote}
 */
function asWritten(note, secondsPerQuarter) {
	return {
		time: note.time * secondsPerQuarter,
		length: note.length * secondsPerQuarter,
		pitch: note.pitch,
		levelDb: 0,
		skip: 0
	};
}

/**
 * Each note with the grace notes written before it.
 * @param {WrittenNote[]} notes
 */
function withGracesGrouped(notes) {
	/** @type {{ graces: WrittenNote[], main: WrittenNote }[]} */
	const groups = [];
	/** @type {WrittenNote[]} */
	let graces = [];
	for (const note of notes) {
		if (note.isGrace) graces.push(note);
		else {
			groups.push({ graces, main: note });
			graces = [];
		}
	}
	return groups;
}

/**
 * Grace notes on the written beat, quick, then the main note to its written end.
 * @param {WrittenNote[]} graces
 * @param {WrittenNote} main
 * @param {NonNullable<GraceReading>} reading
 * @param {number} secondsPerQuarter
 * @returns {PlayedNote[]}
 */
function ornamented(graces, main, reading, secondsPerQuarter) {
	if (graces.length === 0) return [asWritten(main, secondsPerQuarter)];
	const beat = graces[0].time * secondsPerQuarter;
	const end = (main.time + main.length) * secondsPerQuarter;
	const mainStart = beat + graces.length * reading.eachSeconds;
	return [
		...graces.map((grace, i) => ({
			time: beat + i * reading.eachSeconds,
			length: reading.eachSeconds,
			pitch: grace.pitch,
			levelDb: reading.graceLevelDb,
			skip: i === 0 ? 0 : reading.mainSkip
		})),
		{
			time: mainStart,
			length: end - mainStart,
			pitch: main.pitch,
			levelDb: reading.mainLevelDb,
			skip: reading.mainSkip
		}
	];
}
