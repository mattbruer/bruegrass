/**
 * How the pick meets a string. A single note is plucked: the pick grabs
 * the string. A strum grazes: the pick brushes across, so every strummed
 * note is quieter, darker and softer at the start than a plucked one.
 *
 * With one set of plucked samples a graze is faked from them: quieter,
 * darker (a low-pass filter), the pick's click skipped (the sample starts
 * a little in) and a short fade-in. When graze samples are recorded, a
 * graze picks those instead, and this stays the one place that says so.
 *
 * @typedef {{ levelDb: number, brightness: number, skip: number, attack: number }} Articulation
 *   levelDb: against a pluck; brightness: low-pass cutoff in Hz; skip:
 *   seconds of the sample's start left out; attack: seconds of fade-in
 * @typedef {'pluck' | 'hammer' | 'graze' | 'chop'} ArticulationId
 */

/**
 * How long a grace note sounds, in quarter notes: a 1/64 note, a Celtic cut
 * (the user's pick by ear, 2026-11-30, over a longer bluegrass hammer-on and
 * abcjs's half of the note after). The tune's grace notes and the guitar's
 * slurs played as grace notes both take it.
 */
export const CUT_QUARTERS = 1 / 16;

/**
 * A chop keeps the pick's attack (no skip, no fade-in) and a brighter tone:
 * its percussive "chk" is the point of it. Its sound is shaped in chopSound.js.
 * @type {Record<ArticulationId, Articulation>}
 */
export const ARTICULATIONS = {
	pluck: { levelDb: 0, brightness: 16000, skip: 0, attack: 0 },
	/**
	 * A note a slur leads into, not started afresh: a hammer-on or pull-off on a
	 * fretted instrument, one bow on a fiddle, one breath on a whistle. The sample's
	 * attack is left out (faded in, so it doesn't click) and it's a little softer.
	 */
	hammer: { levelDb: -2, brightness: 16000, skip: 0.02, attack: 0.005 },
	graze: { levelDb: -4, brightness: 5000, skip: 0.006, attack: 0.004 },
	chop: { levelDb: -4, brightness: 9000, skip: 0, attack: 0 }
};
