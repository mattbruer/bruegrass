/**
 * The chords in a bar's text, which are separated by commas: "G, D7". A
 * comma inside a chord's brackets lists its tensions, so it doesn't split:
 * "E7(b9,13), Am" is two chords.
 * @param {string} text
 * @returns {string[]} trimmed, empty ones left out
 */
export function splitChords(text) {
	return text
		.split(/,(?![^(]*\))/)
		.map((chord) => chord.trim())
		.filter(Boolean);
}
