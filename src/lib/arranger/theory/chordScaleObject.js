/**
 * A chord symbol's scale, worked out the way a musician does it (the user's
 * 13 rules, 2026-12-01; tuned on the /test page, dev only):
 *  1–3. the chord's own notes are already part of the scale: a triad gives
 *       three, a 7th chord four;
 *  3.   written tensions add more (E7(b9 13));
 *  4.   melody notes over the chord narrow it further;
 *  5.   a chord borrowed from a parallel mode (bVII, bVI, bIII, IVm…) names that mode;
 *  6.   a diminished chord is read from the chords around it (passing, auxiliary);
 *  7.   a dominant falling a fifth to a chord that isn't I is a secondary dominant,
 *       and its other notes come from the chord it resolves to;
 *  8.   a dominant falling a half step is a subV: Lydian b7;
 *  9.   a dominant going anywhere else may be a deceptive resolution (V → VI);
 * 10.   augmented: whole tone;
 * 11.   alt: the altered scale, the 7th mode of the melodic minor a half step up;
 * 12.   major with a b7 is a dominant, whose tensions are flexible;
 * 13.   minor: assume the b7, the 9 (not b9, except IIIm), the 11; the 6th varies.
 * Blues (context.blues): a dominant on the key's I, IV or V is colour, not a
 *       pull to resolve: Mixolydian (unless the melody rules it out, rule 4).
 *       The key's blue notes (♭3, ♭5) join the scale where
 *       each leans up a half step into the chord's 3rd or 5th (G7 in G gets
 *       B♭ and C♯; C7 already has B♭). They're passing notes: blueNotes lists them.
 * Without a key or neighbours it narrows to a few candidates; each piece of
 * context narrows further. `steps` says which rule did what.
 */
import { readChordName } from './chordTypes.js';
import { parseKeyName, notePc } from '../chart/key.js';
import { chordScaleFor } from './chordScaleFor.js';
import { readRomanNumeral } from './understanding/romanNumeralReading.js';

/**
 * @typedef {{ key?: string, before?: string, after?: string, melody?: string, blues?: boolean }} ChordContext
 *   key: "G", "Em"; before/after: the chords around it, as many as you know,
 *   in play order ("Bm7 E7"); melody: notes over it, "F# A"; blues: add the key's blue notes
 * @typedef {{ name: string, notes: string[] }} ScaleChoice
 */

/** Every scale the rules can reach, as degrees above the root */
const SCALES = {
	Ionian: '1 2 3 4 5 6 7',
	Lydian: '1 2 3 #4 5 6 7',
	Mixolydian: '1 2 3 4 5 6 b7',
	'Lydian b7': '1 2 3 #4 5 6 b7',
	'Mixolydian b13': '1 2 3 4 5 b6 b7',
	'Mixolydian b9 b13': '1 b2 3 4 5 b6 b7',
	Altered: '1 b2 b3 3 #4 b6 b7',
	'Whole-half diminished': '1 b2 b3 3 #4 5 6 b7',
	'Whole tone': '1 2 3 #4 #5 b7',
	'Lydian augmented': '1 2 3 #4 #5 6 7',
	Dorian: '1 2 b3 4 5 6 b7',
	Aeolian: '1 2 b3 4 5 b6 b7',
	Phrygian: '1 b2 b3 4 5 b6 b7',
	'Melodic minor': '1 2 b3 4 5 6 7',
	'Harmonic minor': '1 2 b3 4 5 b6 7',
	Locrian: '1 b2 b3 4 b5 b6 b7',
	'Locrian #2': '1 2 b3 4 b5 b6 b7',
	'Diminished (whole-half)': '1 2 b3 4 b5 b6 bb7 7'
};

/** The scales each kind of chord can take, likeliest first, before any context */
const CANDIDATES = {
	major: ['Ionian', 'Lydian', 'Mixolydian'],
	majorSeventh: ['Ionian', 'Lydian'],
	dominant: [
		'Mixolydian',
		'Lydian b7',
		'Mixolydian b13',
		'Mixolydian b9 b13',
		'Altered',
		'Whole-half diminished',
		'Whole tone'
	],
	altered: ['Altered'],
	augmented: ['Whole tone'],
	augmentedMajorSeventh: ['Lydian augmented'],
	minor: ['Dorian', 'Aeolian', 'Phrygian'],
	minorSixth: ['Dorian', 'Melodic minor'],
	minorMajorSeventh: ['Melodic minor', 'Harmonic minor'],
	halfDiminished: ['Locrian', 'Locrian #2'],
	diminished: ['Diminished (whole-half)'],
	suspended: ['Mixolydian'],
	noThird: ['Ionian', 'Mixolydian', 'Dorian', 'Aeolian']
};

/** A key's own chords: the mode each degree takes (Berklee: IV Lydian, V Mixolydian…) */
const KEY_MODES = {
	major: {
		0: 'Ionian',
		2: 'Dorian',
		4: 'Phrygian',
		5: 'Lydian',
		7: 'Mixolydian',
		9: 'Aeolian',
		11: 'Locrian'
	},
	minor: {
		0: 'Aeolian',
		2: 'Locrian',
		3: 'Ionian',
		5: 'Dorian',
		7: 'Mixolydian b9 b13',
		8: 'Lydian',
		10: 'Mixolydian'
	}
};

/** The parallel modes a borrowed chord can come from, first match named */
const PARALLEL_MODES = {
	Aeolian: '1 2 b3 4 5 b6 b7',
	Dorian: '1 2 b3 4 5 6 b7',
	Phrygian: '1 b2 b3 4 5 b6 b7',
	Mixolydian: '1 2 3 4 5 6 b7',
	Lydian: '1 2 3 #4 5 6 7',
	Locrian: '1 b2 b3 4 b5 b6 b7',
	Ionian: '1 2 3 4 5 6 7'
};

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11];
const DEGREE_PITCH = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
const FIFTH = 7;
const HALF_STEP = 1;

/**
 * @param {string} chordSymbol e.g. "E7", "Dm7", "G7alt", "Cmaj7(#11)"
 * @param {ChordContext} [context]
 */
export function createChordScaleObj(chordSymbol, context = {}) {
	const symbol = chordSymbol.trim();
	const chord = readChordName(symbol.split('/')[0]);
	if (!chord) return { symbol, error: `"${symbol}" isn't a chord the app can read` };
	const rootName = symbol.match(/^[A-G][#b]?/)?.[0] ?? '';
	const steps = [];
	const degrees = chord.type.tones.split(' ');
	const kind = kindOf(chord.type.suffix, degrees);
	const chordTones = degrees.filter((degree) => /^(b|#|bb)?[1357]$/.test(degree));
	const tensions = degrees.filter((degree) => !chordTones.includes(degree));
	steps.push(
		`Rules 1–3: ${kind} chord. Its notes give ${degrees.length} of the scale: ${degrees.join(' ')}.`
	);
	if (tensions.length)
		steps.push(`Rule 3: written tensions ${tensions.join(' ')} must be in the scale.`);

	let candidates = /** @type {string[]} */ ([...CANDIDATES[kind]]);
	/** @type {{ name: string, why: string }[]} */
	const ruledOut = [];
	const keep = (/** @type {(name: string) => boolean} */ test, /** @type {string} */ why) => {
		const kept = candidates.filter(test);
		candidates.filter((name) => !test(name)).forEach((name) => ruledOut.push({ name, why }));
		candidates = kept;
	};
	keep((name) => holds(name, degrees.map(semitonesOf)), 'leaves out a note the chord has');

	const key = context.key ? parseKeyName(context.key) : null;
	const tonic = key ? notePc(key.tonic) : null;
	const beforeNames = (context.before ?? '').split(/\s+/).filter(Boolean);
	const afterNames = (context.after ?? '').split(/\s+/).filter(Boolean);
	const after = afterNames[0] ? readChordName(afterNames[0].split('/')[0]) : null;
	const before = beforeNames.at(-1) ? readChordName(beforeNames.at(-1)?.split('/')[0] ?? '') : null;
	/** @type {string | null} */
	let does = null;
	/** @type {{ mode: string, notes: string[], asScale: string | null } | null} */
	let borrowedFrom = null;

	if (key && tonic !== null) {
		const fromTonic = (chord.root - tonic + 12) % 12;
		const modes = KEY_MODES[key.minor ? 'minor' : 'major'];
		const ownMode = modes[/** @type {keyof typeof modes} */ (fromTonic)];
		const keyNotes = (key.minor ? PARALLEL_MODES.Aeolian : PARALLEL_MODES.Ionian)
			.split(' ')
			.map(semitonesOf);
		const inKey = degrees.every((degree) =>
			keyNotes.includes((fromTonic + semitonesOf(degree)) % 12)
		);
		const resolved = after ? resolution(chord, after, key, tonic, kind, !inKey) : null;
		// G → C in G: G is the key's own chord, so I first; V/IV is the reading after it
		const keyChordFirst = resolved && inKey && kind === 'major' && resolved.scale !== ownMode;
		if (resolved && !keyChordFirst) {
			does = resolved.does;
			steps.push(resolved.step);
			candidates = [resolved.scale, ...candidates.filter((name) => name !== resolved.scale)];
		} else if (inKey && ownMode && candidates.includes(ownMode)) {
			does = `a chord of the key (on degree ${fromTonic} semitones above ${context.key})`;
			steps.push(`It belongs to the key: ${ownMode}, the key's own mode on this degree.`);
			const second = keyChordFirst ? [resolved.scale] : [];
			if (keyChordFirst)
				steps.push(
					`It also falls a fifth, so it could be heard as a ${resolved.does} (${resolved.scale}); without a 7th written, the key's own chord comes first.`
				);
			candidates = [
				ownMode,
				...second,
				...candidates.filter((name) => name !== ownMode && !second.includes(name))
			];
		} else if (!inKey) {
			const mode = parallelModeOf(degrees, fromTonic);
			const bookScale = ourName(chordScaleFor({ tonic, minor: key.minor }, chord, after).scale);
			if (mode) {
				const tonicName = (context.key ?? '').replace(/m$/, '');
				const modeNotes = PARALLEL_MODES[/** @type {keyof typeof PARALLEL_MODES} */ (mode)]
					.split(' ')
					.map((degree) => spell(tonicName, degree));
				const fromRoot = modeNotes.indexOf(rootName);
				const onThisRoot = [...modeNotes.slice(fromRoot), ...modeNotes.slice(0, fromRoot)];
				const semitones = onThisRoot.map(
					(note) => ((pitchOfName(note) ?? 0) - chord.root + 12) % 12
				);
				const sameScale = Object.entries(SCALES).find(
					([, text]) => text.split(' ').map(semitonesOf).join() === semitones.join()
				);
				borrowedFrom = {
					mode: `${tonicName} ${mode}`,
					notes: onThisRoot,
					asScale: sameScale ? `${rootName} ${sameScale[0]}` : null
				};
				steps.push(
					`Rule 5: not in the key, but its notes are in the parallel ${borrowedFrom.mode}, which on ${rootName} is ${borrowedFrom.asScale ?? 'a scale'} (${borrowedFrom.notes.join(' ')}): borrowed from it (modal interchange). The scale is not that mode: the book (p. 18) gives a borrowed chord its own scale${bookScale ? `: ${bookScale}` : ''}.`
				);
			}
			if (bookScale) candidates = [bookScale, ...candidates.filter((name) => name !== bookScale)];
			if (!after && kind === 'major' && !candidates.includes('Lydian b7')) {
				candidates.splice(1, 0, 'Lydian b7');
				steps.push(
					'Rule 8: with no chord after it, it could also be a subV (a dominant a half step above its target), written without its 7th: Lydian b7.'
				);
			}
		}
		if (!resolved && kind === 'dominant' && after) {
			const targetDegree = (after.root - tonic + 12) % 12;
			const deceptive = fromTonic === FIFTH && (targetDegree === 8 || targetDegree === 9);
			does = deceptive
				? 'V7 with a deceptive resolution (V → VI)'
				: 'a dominant that doesn’t fall a fifth or a half step';
			steps.push(
				deceptive
					? 'Rule 9: the V goes to VI instead of I: a deceptive resolution. It keeps the V’s scale.'
					: 'Rule 9: a dominant that doesn’t fall a fifth or a half step.'
			);
		}
	}
	if (kind === 'diminished' && after) {
		does = diminishedRole(chord, before, after);
		steps.push(`Rule 6: ${does}.`);
	}

	const onABluesDegree = tonic !== null && BLUES_DEGREES.includes((chord.root - tonic + 12) % 12);
	if (context.blues && kind === 'dominant' && onABluesDegree && candidates.includes('Mixolydian')) {
		candidates = ['Mixolydian', ...candidates.filter((name) => name !== 'Mixolydian')];
		steps.push(
			'Blues: a 7th on the key’s I, IV or V is colour, not a pull to resolve: Mixolydian.'
		);
	}

	const melody = (context.melody ?? '')
		.split(/[\s,]+/)
		.filter(Boolean)
		.map(pitchOfName)
		.filter((pc) => pc !== null);
	if (melody.length) {
		keep(
			(name) =>
				holds(
					name,
					melody.map((pc) => /** @type {number} */ (pc - chord.root + 12) % 12)
				),
			'leaves out a melody note'
		);
		steps.push(
			`Rule 4: the melody's notes narrow it to ${candidates.length} scale${candidates.length === 1 ? '' : 's'}.`
		);
	}

	const blueNotes =
		context.blues && key && candidates[0]
			? blueNotesOver(chord.root, degrees, candidates[0], (context.key ?? '').replace(/m$/, ''))
			: [];
	if (blueNotes.length)
		steps.push(
			`Blues: the key's blue notes ${blueNotes.join(' and ')} join the scale, each leaning up a half step into a chord tone.`
		);

	const book =
		key && tonic !== null ? chordScaleFor({ tonic, minor: key.minor }, chord, after) : null;
	return {
		symbol,
		root: rootName,
		kind,
		roman: readRomanNumeral(
			[...beforeNames, symbol, ...afterNames],
			beforeNames.length,
			key && tonic !== null ? { tonic, minor: key.minor } : null
		),
		chordTones: chordTones.map((degree) => spell(rootName, degree)),
		writtenTensions: tensions.map((degree) => spell(rootName, degree)),
		...tensionsOver(rootName, candidates[0], degrees, kind),
		does,
		borrowedFrom,
		blueNotes,
		scale: candidates[0] ? choice(rootName, candidates[0]) : null,
		otherCandidates: candidates.slice(1).map((name) => choice(rootName, name)),
		ruledOut,
		book: book ? { scale: book.scale, does: book.does, page: book.page } : null,
		steps
	};
}

/** The key's blue notes, as degrees of the key: the ♭3 and the ♭5 (spelled ♯4: it leans up into the 5th) */
const BLUE_NOTES = ['b3', '#4'];
/** The key's own I, IV and V (semitones above the tonic): a blues hears their 7ths as colour */
const BLUES_DEGREES = [0, 5, 7];

/**
 * The key's blue notes that fit over a chord: not in the scale already, and
 * a half step below the chord's 3rd or 5th, where a blue note leans
 * (♭3 up to 3, ♭5 up to 5).
 * @param {number} root the chord's (pitch class)
 * @param {string[]} degrees the chord's own
 * @param {string} scaleName its scale's (SCALES)
 * @param {string} tonicName the key's, e.g. "G"
 * @returns {string[]} spelled from the key ("Bb", "C#")
 */
function blueNotesOver(root, degrees, scaleName, tonicName) {
	const scale = SCALES[/** @type {keyof typeof SCALES} */ (scaleName)].split(' ').map(semitonesOf);
	const leansInto = degrees
		.filter((degree) => /^(b|#)?[35]$/.test(degree))
		.map((degree) => semitonesOf(degree));
	return BLUE_NOTES.map((degree) => spell(tonicName, degree)).filter((name) => {
		const above = ((pitchOfName(name) ?? 0) - root + 12) % 12;
		return !scale.includes(above) && leansInto.includes((above + 1) % 12);
	});
}

/** Semitones above the root a scale note may be called a tension at, by what the chord has */
const TENSION_NAMES = { 1: 'b9', 2: '9', 5: '11', 6: '#11', 8: 'b13', 9: '13' };

/**
 * The tensions a scale offers over its chord, beyond the chord's own notes and
 * the ones written in the symbol: those a half step above a chord tone are
 * avoid notes, except on a dominant.
 * @param {string} rootName
 * @param {string | undefined} scaleName
 * @param {string[]} degrees the chord's own, written tensions included
 * @param {string} kind
 */
function tensionsOver(rootName, scaleName, degrees, kind) {
	if (!scaleName) return { availableTensions: [], avoidNotes: [] };
	const own = degrees.map(semitonesOf);
	const major = own.includes(4);
	const label = (/** @type {number} */ above) =>
		above === 3 && major ? '#9' : TENSION_NAMES[above];
	const available = [];
	const avoid = [];
	for (const degree of SCALES[/** @type {keyof typeof SCALES} */ (scaleName)].split(' ')) {
		const above = semitonesOf(degree);
		if (own.includes(above) || !label(above)) continue;
		const entry = { degree: label(above), note: spell(rootName, label(above)) };
		const halfAboveATone = own.includes((above + 11) % 12);
		(halfAboveATone && kind !== 'dominant' ? avoid : available).push(entry);
	}
	return { availableTensions: available, avoidNotes: avoid };
}

/**
 * What kind of chord a symbol is, for picking its first candidates.
 * @param {string} suffix
 * @param {string[]} degrees
 * @returns {keyof typeof CANDIDATES}
 */
function kindOf(suffix, degrees) {
	const has = (/** @type {string} */ degree) => degrees.includes(degree);
	if (suffix.includes('alt')) return 'altered';
	if (has('b3') && has('b5') && has('bb7')) return 'diminished';
	if (has('b3') && has('b5') && has('b7')) return 'halfDiminished';
	if (has('b3') && has('b5')) return 'diminished';
	if (has('b3') && has('7')) return 'minorMajorSeventh';
	if (has('b3') && has('6') && !has('b7')) return 'minorSixth';
	if (has('b3')) return 'minor';
	if (has('3') && has('#5') && has('7')) return 'augmentedMajorSeventh';
	if (has('3') && has('#5')) return 'augmented';
	if (has('3') && has('b7')) return 'dominant';
	if (has('3') && has('7')) return 'majorSeventh';
	if (has('3')) return 'major';
	if (has('4')) return 'suspended';
	return 'noThird';
}

/**
 * A dominant's resolution: the key's V, a secondary dominant (rule 7) or a subV (rule 8).
 * @param {{ root: number }} chord
 * @param {{ root: number, type: { tones: string } }} after
 * @param {{ minor: boolean }} key
 * @param {number} tonic
 * @param {string} kind
 * @param {boolean} offKey the chord isn't one of the key's
 */
function resolution(chord, after, key, tonic, kind, offKey) {
	if (kind !== 'dominant' && kind !== 'major') return null;
	const down = (chord.root - after.root + 12) % 12;
	const targetDegree = (after.root - tonic + 12) % 12;
	if (down === FIFTH && targetDegree === 0)
		return {
			does: 'V7, the key’s own dominant',
			step: 'It falls a fifth to I: the primary dominant.',
			scale: key.minor ? 'Mixolydian b9 b13' : 'Mixolydian'
		};
	if (down === FIFTH && isDominantTones(after.type.tones))
		return {
			does: 'extended dominant (V7 of the dominant after it)',
			step: 'It falls a fifth to another dominant: a chain of dominants (extended dominants), each Mixolydian.',
			scale: 'Mixolydian'
		};
	if (down === FIFTH)
		return {
			does: 'secondary dominant',
			step: 'Rule 7: it falls a fifth to a chord that isn’t I: a secondary dominant. Its other notes come from the chord it resolves to.',
			scale: scaleFromTarget(chord.root, after, key, tonic)
		};
	if (down === HALF_STEP && (kind === 'dominant' || (kind === 'major' && offKey)))
		return {
			does: 'subV (tritone substitute)',
			step: 'Rule 8: it falls a half step: a subV, which takes Lydian b7.',
			scale: 'Lydian b7'
		};
	return null;
}

/** @param {string} tones e.g. "1 3 5 b7" */
function isDominantTones(tones) {
	const degrees = tones.split(' ');
	return degrees.includes('3') && degrees.includes('b7');
}

/**
 * Rule 6: what a diminished chord does between its neighbours.
 * @param {{ root: number }} chord
 * @param {{ root: number } | null} before
 * @param {{ root: number }} after
 */
function diminishedRole(chord, before, after) {
	const toAfter = (after.root - chord.root + 12) % 12;
	const fromBefore = before ? (chord.root - before.root + 12) % 12 : null;
	if (toAfter === 0) return 'auxiliary diminished (same root as the chord after)';
	if (toAfter === HALF_STEP)
		return 'passing diminished, rising (a half step below the chord after)';
	if (toAfter === 12 - HALF_STEP && fromBefore === 12 - HALF_STEP)
		return 'passing diminished, falling (a half step between the chords around it)';
	return 'diminished, not passing';
}

/**
 * Rule 7: a secondary dominant's 2nd, 4th and 6th are the target chord's scale notes.
 * @param {number} root
 * @param {{ root: number, type: { tones: string } }} target
 * @param {{ minor: boolean }} key
 * @param {number} tonic
 */
function scaleFromTarget(root, target, key, tonic) {
	const targetDegree = (target.root - tonic + 12) % 12;
	const modes = KEY_MODES[key.minor ? 'minor' : 'major'];
	const targetMinor = target.type.tones.split(' ').includes('b3');
	const targetMode =
		modes[/** @type {keyof typeof modes} */ (targetDegree)] ?? (targetMinor ? 'Aeolian' : 'Ionian');
	const targetNotes = SCALES[/** @type {keyof typeof SCALES} */ (targetMode)]
		.split(' ')
		.map((degree) => (target.root + semitonesOf(degree)) % 12);
	const fromRoot = targetNotes.map((pc) => (pc - root + 12) % 12);
	const pick = (/** @type {number[]} */ options) =>
		options.find((above) => fromRoot.includes(above)) ?? options[0];
	const scale = [0, pick([2, 1, 3]), 4, pick([5, 6]), 7, pick([9, 8]), 10].sort((a, b) => a - b);
	const named = Object.entries(SCALES).find(
		([, text]) =>
			text
				.split(' ')
				.map(semitonesOf)
				.sort((a, b) => a - b)
				.join() === scale.join()
	);
	return named ? named[0] : 'Mixolydian';
}

/**
 * The book's scale name (chordScaleFor.js) as this file names it, or null.
 * @param {string} bookName e.g. "Lydian ♭7", "major (Ionian)", "melodic minor"
 */
function ourName(bookName) {
	const plain = bookName
		.replaceAll('♭', 'b')
		.replaceAll('♯', '#')
		.replace(/^major \(Ionian\)$/, 'Ionian')
		.replace(/^minor \(Aeolian\)$/, 'Aeolian');
	return Object.keys(SCALES).find((name) => name.toLowerCase() === plain.toLowerCase()) ?? null;
}

/**
 * The first parallel mode that holds every note of a chord on this degree.
 * @param {string[]} degrees the chord's
 * @param {number} fromTonic semitones from the key's tonic to the chord's root
 */
function parallelModeOf(degrees, fromTonic) {
	for (const [name, text] of Object.entries(PARALLEL_MODES)) {
		const notes = text.split(' ').map(semitonesOf);
		if (degrees.every((degree) => notes.includes((fromTonic + semitonesOf(degree)) % 12)))
			return name;
	}
	return null;
}

/**
 * @param {string} name a scale in SCALES
 * @param {number[]} needed semitones above the root
 */
function holds(name, needed) {
	const notes = SCALES[/** @type {keyof typeof SCALES} */ (name)].split(' ').map(semitonesOf);
	return needed.every((above) => notes.includes(above % 12));
}

/**
 * @param {string} rootName
 * @param {string} name
 * @returns {ScaleChoice}
 */
function choice(rootName, name) {
	const degrees = SCALES[/** @type {keyof typeof SCALES} */ (name)].split(' ');
	return { name: `${rootName} ${name}`, notes: degrees.map((degree) => spell(rootName, degree)) };
}

/** @param {string} degree e.g. "b7", "#11", "13", "bb7" */
function semitonesOf(degree) {
	const number = Number(degree.replace(/[#b]/g, ''));
	const shift = (degree.match(/#/g)?.length ?? 0) - (degree.match(/b/g)?.length ?? 0);
	return (
		(DEGREE_PITCH[/** @type {keyof typeof DEGREE_PITCH} */ (((number - 1) % 7) + 1)] + shift + 12) %
		12
	);
}

/**
 * A degree above a root, spelled on the right letter (the b3 of E is G, not F##).
 * @param {string} rootName e.g. "Eb"
 * @param {string} degree e.g. "b3", "#11"
 */
function spell(rootName, degree) {
	const rootLetter = LETTERS.indexOf(rootName[0]);
	const rootPitch =
		(LETTER_PITCH[rootLetter] + (rootName[1] === '#' ? 1 : rootName[1] === 'b' ? -1 : 0) + 12) % 12;
	const number = Number(degree.replace(/[#b]/g, ''));
	const letter = (rootLetter + number - 1) % 7;
	const pitch = (rootPitch + semitonesOf(degree)) % 12;
	const offset = ((pitch - LETTER_PITCH[letter] + 18) % 12) - 6;
	const accidental = offset > 0 ? '#'.repeat(offset) : 'b'.repeat(-offset);
	return LETTERS[letter] + accidental;
}

/** @param {string} name e.g. "F#", "Bb" */
export function pitchOfName(name) {
	const letter = LETTERS.indexOf(name[0]?.toUpperCase());
	if (letter < 0) return null;
	const shift = (name.match(/#/g)?.length ?? 0) - (name.slice(1).match(/b/g)?.length ?? 0);
	return (LETTER_PITCH[letter] + shift + 12) % 12;
}
