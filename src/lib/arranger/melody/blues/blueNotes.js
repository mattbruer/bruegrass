/**
 * Where a blue note (the key's ♭3 or ♭5, theory/chordScaleObject.js) may
 * go in a line: it's a passing note that leans, so it needs a neighbour
 * right after it ("blue notes need buddies": ♭3 on to the 3rd or down to
 * the 2nd), and the melody wins: never a half step (or major 7th, ♭9) from
 * the melody note sounding with it (docs/theory/applying-the-theory.md §10).
 */

/** The furthest a blue note's next note may be (semitones): a half or whole step. */
const BUDDY = 2;
const RUBS = [1, 11];

/**
 * @typedef {{ start: number, length: number, midi: number }} Note
 */

/**
 * @param {{ start: number, midi: number }[]} path a line's notes in order, and the note it arrives on
 * @param {number[]} blue the blue notes over its chord (pitch classes)
 * @param {Note[]} melody
 */
export function blueNotesFit(path, blue, melody) {
	return path.every((note, i) => {
		if (!blue.includes(note.midi % 12)) return true;
		const next = path[i + 1];
		const leans = next !== undefined && Math.abs(next.midi - note.midi) <= BUDDY;
		const heard = melody.find(
			(each) => each.start <= note.start && each.start + each.length > note.start
		);
		const rubs = heard !== undefined && RUBS.includes((((heard.midi - note.midi) % 12) + 12) % 12);
		return leans && !rubs;
	});
}

/**
 * The melody's notes while a span sounds, as pitch classes.
 * @param {Note[]} melody
 * @param {{ start: number, length: number }} span
 */
export function melodyDuring(melody, { start, length }) {
	const heard = melody.filter(
		(note) => note.start < start + length && note.start + note.length > start
	);
	return [...new Set(heard.map((note) => note.midi % 12))];
}
