/**
 * Notes a slur leads into: on a fretted instrument, played by the left
 * hand (a hammer-on, pull-off or slide), not picked again. The first note
 * under a slur is picked; every later one is hammered.
 */

/**
 * @param {import('abcjs').TuneObject} tune parsed by abcjs
 * @returns {Set<number>} where each hammered note starts in the ABC (its startChar)
 */
export function slurredInto(tune) {
	/** @type {Set<number>} */
	const hammered = new Set();
	/** @type {Map<string, number>} slurs open in each staff's voice */
	const open = new Map();
	for (const line of tune.lines) {
		(line.staff ?? []).forEach((staff, s) =>
			staff.voices?.forEach((voice, v) => {
				const key = `${s} ${v}`;
				for (const element of voice) {
					if (element.el_type !== 'note' || !element.pitches) continue;
					const slurs = /** @type {any} */ (element.pitches[0]);
					const before = open.get(key) ?? 0;
					if (before > 0) hammered.add(element.startChar);
					const opened = slurs.startSlur?.length ?? 0;
					const closed = slurs.endSlur?.length ?? 0;
					open.set(key, Math.max(0, before + opened - closed));
				}
			})
		);
	}
	return hammered;
}
