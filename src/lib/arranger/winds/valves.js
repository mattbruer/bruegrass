/**
 * Which valves to press for a note on a three-valve horn. You give the
 * note as the band hears it (concert pitch); the horn's own transposition
 * turns that into the note a player of it would read, and the fingering
 * comes from that.
 */

/**
 * @typedef {{
 *   name: string,
 *   soundsBelowWritten: number,
 *   openNotes: number[],
 *   lowestWritten: number,
 *   highestWritten: number
 * }} Horn
 *   soundsBelowWritten: semitones (a B♭ horn sounds a tone below what it reads);
 *   openNotes: the written notes it plays with no valves, low to high
 */

/** A B♭ cornet (the same fingerings as a B♭ trumpet). */
export const CORNET = Object.freeze({
	name: 'Cornet',
	soundsBelowWritten: 2,
	// Written C4 G4 C5 E5 G5 C6 (the open B♭5 is too flat to use, so it's left out)
	openNotes: [60, 67, 72, 76, 79, 84],
	lowestWritten: 54, // F♯3, all three valves down
	highestWritten: 84
});

/** The valves that lower an open note by this many semitones (the usual choice for each). */
const VALVES_FOR_STEPS_DOWN = [[], [2], [1], [1, 2], [2, 3], [1, 3], [1, 2, 3]];

/**
 * @param {number} concertMidi the note as the band plays it
 * @param {Horn} [horn]
 * @returns {{ written: number, valves: number[] } | null} null: out of the horn's range
 */
export function valvesFor(concertMidi, horn = CORNET) {
	const written = concertMidi + horn.soundsBelowWritten;
	if (written < horn.lowestWritten || written > horn.highestWritten) return null;
	const open = horn.openNotes.find((note) => note >= written);
	const stepsDown = open === undefined ? -1 : open - written;
	const valves = VALVES_FOR_STEPS_DOWN[stepsDown];
	return valves ? { written, valves } : null;
}
