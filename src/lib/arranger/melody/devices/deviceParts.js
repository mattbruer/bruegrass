/**
 * Single lines made from the chords under the lead (guide tones, a pedal
 * point, approach notes), and the lead itself embellished. Each is a generated part like a harmony line or a
 * pad voice (generatedParts.js keeps it in the tune's V: line,
 * `sings=guide-tone`). A new device is one entry here and one function in
 * writeDevice.js.
 *
 * id: kept in the V: line, so it must stay the same once songs use it;
 * styles: the ways it can be written, the first is the default (more than one
 * shows a choice beside it); instrument: what it starts on (tuneInstruments.js;
 * null: the lead's own); fromChords: a line of the chords, not the lead embellished.
 */
/** The lead embellished: the line the lead's other generated lines are written from. */
export const EMBELLISHED = 'embellish';

export const DEVICE_PARTS = Object.freeze([
	{
		id: 'guide-tone',
		name: 'Guide tones',
		instrument: 'string-ensemble-1',
		fromChords: true,
		styles: [{ id: 'smooth', name: 'Smooth' }]
	},
	{
		id: 'approach',
		name: 'Approach notes',
		instrument: 'electric-piano-1',
		fromChords: true,
		styles: [{ id: 'chromatic', name: 'Chromatic' }]
	},
	{
		id: 'pedal',
		name: 'Pedal point',
		instrument: 'cello',
		fromChords: true,
		styles: [
			{ id: 'tonic', name: 'On the key note' },
			{ id: 'dominant', name: 'On the 5th' }
		]
	},
	{
		id: EMBELLISHED,
		name: 'Embellished',
		instrument: null,
		fromChords: false,
		styles: [
			{ id: 'mixed', name: 'A bit of everything' },
			{ id: 'passing', name: 'Passing notes' },
			{ id: 'approach', name: 'Approach notes' },
			{ id: 'enclosure', name: 'Enclosures' },
			{ id: 'neighbour', name: 'Neighbour notes' }
		]
	}
]);

/** @typedef {(typeof DEVICE_PARTS)[number]} DevicePart */

/**
 * @param {string} sings a generated line's part id
 * @returns {DevicePart | null}
 */
export function devicePart(sings) {
	return DEVICE_PARTS.find((part) => part.id === sings) ?? null;
}
