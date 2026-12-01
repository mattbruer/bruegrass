/**
 * How busy a counter-line is, as data: a new level is one entry. Each level
 * says which figures (figures.js) a unit may have in each place of the
 * phrase (its role, figures.js `roleOf`), the likeliest first; a variation
 * picks among them (variations.js). Level 2 is the rhythm the lines had
 * before levels (the Amazing Grace sketch); the user keeps those long notes
 * for arranging.
 *
 * eighths: 'melody' lets a figure have eighths only when the melody has
 * them; 'always' lets it have them anyway (bluegrass players play a lot of notes).
 * onClash: when a figure's decorations would clash with the melody, 'hold'
 * plays it plainly (its notes held), 'next' tries the level's next figure first.
 * hears: the melody the skeleton note keeps clear of: while the 'note' is
 * held, or through the whole 'bar' (busy lines move all through it).
 */

/** @typedef {'first' | 'plain' | 'held' | 'highHeld' | 'beforeEnd' | 'afterHigh' | 'beforeHigh' | 'phraseEnd' | 'last'} Role */

// prettier-ignore
export const BUSY_LEVELS = Object.freeze([
	{
		id: 1, name: 'Long', eighths: 'melody', onClash: 'hold', hears: 'note',
		figures: {
			first: ['enter', 'hold'], plain: ['hold'], held: ['hold'], highHeld: ['hold'], beforeEnd: ['hold'],
			afterHigh: ['hold'], beforeHigh: ['hold'], phraseEnd: ['breathe'], last: ['hold']
		}
	},
	{
		id: 2, name: 'Laid back', eighths: 'melody', onClash: 'hold', hears: 'note',
		figures: {
			first: ['enter', 'walk'], plain: ['walk'], held: ['run', 'walk'], highHeld: ['turn', 'run', 'walk'],
			beforeEnd: ['cadence', 'walk'], afterHigh: ['lean', 'walk'], beforeHigh: ['run', 'walk'],
			phraseEnd: ['breathe'], last: ['hold']
		}
	},
	{
		id: 3, name: 'Walking', eighths: 'melody', onClash: 'next', hears: 'bar',
		figures: {
			first: ['enterSteps', 'enter'], plain: ['steps', 'arch', 'neighbour', 'walk'],
			held: ['run', 'steps'], highHeld: ['turn', 'run', 'steps'], beforeEnd: ['cadence', 'steps'],
			afterHigh: ['lean', 'steps'], beforeHigh: ['run', 'steps'], phraseEnd: ['breatheSteps', 'breathe'],
			last: ['hold']
		}
	},
	{
		id: 4, name: 'Busy', eighths: 'always', onClash: 'next', hears: 'bar',
		figures: {
			first: ['enterSteps', 'enter'], plain: ['quarterRun', 'skipRun', 'steps', 'arch'],
			held: ['roll', 'turnRun', 'scaleRun'], highHeld: ['turn', 'roll'], beforeEnd: ['cadence', 'quarterRun'],
			afterHigh: ['lean', 'quarterRun'], beforeHigh: ['scaleRun', 'quarterRun'],
			phraseEnd: ['breatheSteps', 'breathe'], last: ['hold']
		}
	},
	{
		id: 5, name: 'Hot', eighths: 'always', onClash: 'next', hears: 'bar',
		figures: {
			first: ['enterRun', 'enterSteps'], plain: ['roll', 'turnRun', 'scaleRun', 'quarterRun'],
			held: ['roll', 'turnRun', 'scaleRun'], highHeld: ['turnRun', 'roll'], beforeEnd: ['cadence', 'scaleRun'],
			afterHigh: ['lean', 'roll'], beforeHigh: ['scaleRun', 'roll'], phraseEnd: ['breatheRun', 'breatheSteps'],
			last: ['hold']
		}
	}
]);

/** A new counter-line's level, until you pick another. */
export const DEFAULT_BUSY = 3;

/** @typedef {typeof BUSY_LEVELS[number]} BusyLevel */

/**
 * @param {number | undefined} id
 * @returns {BusyLevel}
 */
export function busyLevel(id) {
	return (
		BUSY_LEVELS.find((level) => level.id === id) ??
		/** @type {BusyLevel} */ (BUSY_LEVELS.find((level) => level.id === DEFAULT_BUSY))
	);
}
