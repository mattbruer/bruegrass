/**
 * An ABC text under another key signature, with nothing else about it
 * changed: what the user typed stays, spacing and all. The K: line names
 * the new key (its clef and other settings kept), and a note gets an
 * accidental only where the new signature would otherwise change its pitch
 * (a C under K:Em is C♮; under K:Edor it needs =C). Accidentals carry the
 * way abcjs plays them: through the rest of the bar at that pitch (not
 * other octaves, grace notes and chord notes included). A note keeps the
 * pitch it was written at, a tied one too (abcjs holds a tie at its first
 * note's pitch either way).
 */
import { modeOfWord } from '../chart/key.js';
import { tuneKeyName } from './tuneKey.js';

const LETTERS = 'CDEFGAB';
const ACCIDENTAL_VALUE = /** @type {Record<string, number>} */ ({
	'^^': 2,
	'^': 1,
	'=': 0,
	_: -1,
	__: -2
});
const ACCIDENTAL_TEXT = /** @type {Record<number, string>} */ ({
	2: '^^',
	1: '^',
	0: '=',
	[-1]: '_',
	[-2]: '__'
});
const SIGNATURE_VALUE = /** @type {Record<string, number>} */ ({
	sharp: 1,
	flat: -1,
	natural: 0,
	dblsharp: 2,
	dblflat: -2
});
const NOTE = /(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)/y;

/**
 * @typedef {Map<string, number>} Signature the accidental each letter takes (C to B), from the key
 * @typedef {{ old: Signature, new: Signature }} Keys the key in force before and after the change
 * @typedef {(abc: string) => any} Parse abcjs's reader (melody/abcjs.js tuneReader)
 */

/**
 * @param {string} abc
 * @param {string} keyText the new key, as the K: field writes it ("Edor")
 * @param {Parse} parse
 * @returns {string | null} null when it can't be done without changing a
 *   pitch (notation this doesn't follow): the caller leaves the text as it is
 */
export function withKeyRenamed(abc, keyText, parse) {
	const header = /^K:(.*)$/m.exec(abc);
	const before = header ? parse(abc) : null;
	if (!header || !before) return null;
	const readKey = keyReader(parse);
	// From the K: line itself: the tune's first notes may already be under a [K:] of their own
	const oldKey = readKey(header[1]);
	const songKey = { old: oldKey?.signature ?? null, new: readKey(keyText)?.signature ?? null };
	if (!songKey.old || !songKey.new) return null;
	const oldName = oldKey?.name;

	const start = header.index;
	const end = start + header[0].length;
	const body = withAccidentalsKept(
		abc.slice(end),
		/** @type {Keys} */ (songKey),
		(content) => {
			const key = readKey(content);
			if (!key) return null;
			return key.name === oldName ? { song: true } : { signature: key.signature };
		},
		keyText
	);
	if (body === null) return null;
	const text = abc.slice(0, start) + `K:${withKeyWords(header[1], keyText)}` + body;
	const after = parse(text);
	return after && samePitches(before, after) ? text : null;
}

/**
 * The music after the K: line with an accidental put in wherever the new key
 * would change a note's pitch.
 * @param {string} body
 * @param {Keys} songKey
 * @param {(content: string) => { song: true } | { signature: Signature } | null} keyField
 *   what a key field in the music names: the song's key again, or another
 * @param {string} keyText the new song key's name, for fields naming the song's key
 * @returns {string | null}
 */
function withAccidentalsKept(body, songKey, keyField, keyText) {
	/** @type {Map<string, Keys>} the key each voice was in when the music left it */
	const voiceKeys = new Map();
	let voice = '';
	let current = songKey;
	let bar = freshBar();
	let out = '';
	let i = 0;

	/**
	 * A key field's text, renamed when it names the song's key, and the key it puts in force.
	 * @param {string} content what follows "K:"
	 */
	const changeKey = (content) => {
		const named = keyField(content);
		if (!named) return null;
		current = 'song' in named ? songKey : { old: named.signature, new: named.signature };
		bar = freshBar();
		return 'song' in named ? withKeyWords(content, keyText) : content;
	};

	/** @param {string} content what follows "V:" */
	const changeVoice = (content) => {
		voiceKeys.set(voice, current);
		voice = content.trim().split(/\s/)[0];
		current = voiceKeys.get(voice) ?? songKey;
		bar = freshBar();
	};

	while (i < body.length) {
		const char = body[i];
		const lineStart = i === 0 || body[i - 1] === '\n';
		if (lineStart && /^[A-Za-z]:/.test(body.slice(i, i + 2))) {
			const end = lineEnd(body, i);
			const line = body.slice(i, end);
			if (line.startsWith('V:')) changeVoice(line.slice(2));
			if (line.startsWith('K:')) {
				const content = changeKey(line.slice(2));
				if (content === null) return null;
				out += `K:${content}`;
			} else out += line;
			i = end;
			continue;
		}
		if (char === '%') {
			const end = lineEnd(body, i);
			out += body.slice(i, end);
			i = end;
			continue;
		}
		if (char === '"' || char === '!') {
			const end = body.indexOf(char, i + 1);
			if (end < 0) return null;
			out += body.slice(i, end + 1);
			i = end + 1;
			continue;
		}
		if (char === '[' && /^\[[A-Za-z]:/.test(body.slice(i, i + 3))) {
			const end = body.indexOf(']', i);
			if (end < 0) return null;
			const field = body.slice(i + 1, end);
			if (field.startsWith('K:')) {
				const content = changeKey(field.slice(2));
				if (content === null) return null;
				out += `[K:${content}]`;
			} else {
				if (field.startsWith('V:')) changeVoice(field.slice(2));
				out += `[${field}]`;
			}
			i = end + 1;
			continue;
		}
		if (char === '|' || (char === ':' && body[i + 1] === ':')) bar = freshBar();

		NOTE.lastIndex = i;
		const note = NOTE.exec(body);
		if (!note) {
			out += char;
			i++;
			continue;
		}
		const [text, accidental, letter, marks] = note;
		const position = positionOf(letter, marks);
		if (accidental) {
			const value = ACCIDENTAL_VALUE[accidental];
			bar.old.set(position, value);
			bar.new.set(position, value);
			out += text;
		} else {
			const sounds = bar.old.get(position) ?? current.old.get(letter.toUpperCase()) ?? 0;
			const wouldSound = bar.new.get(position) ?? current.new.get(letter.toUpperCase()) ?? 0;
			if (sounds !== wouldSound) {
				out += ACCIDENTAL_TEXT[sounds];
				bar.new.set(position, sounds);
			}
			out += text;
		}
		i += text.length;
	}
	return out;
}

/**
 * The K: field's content naming another key, its other settings (clef=bass…) kept.
 * @param {string} content what follows "K:"
 * @param {string} keyText
 */
export function withKeyWords(content, keyText) {
	const length = keyWordsLength(content);
	const rest = content.slice(length);
	return keyText + (rest && !/^\s/.test(rest) ? ` ${rest}` : rest);
}

/**
 * How much of a K: field's content names the key: tonic, mode, and any
 * accidentals added to its signature (`K:D exp ^g`).
 * @param {string} content
 */
function keyWordsLength(content) {
	const tonic = /^[ \t]*(none|HP|Hp|[A-G][#b]?)/.exec(content);
	if (!tonic) return 0;
	let at = tonic[0].length;
	const mode = /^[ \t]*([A-Za-z]+)/.exec(content.slice(at));
	if (mode && modeOfWord(mode[1])) at += mode[0].length;
	const added = /^(?:[ \t]+exp\b)?(?:[ \t]+[\^_=]{1,2}[a-gA-G])*/.exec(content.slice(at));
	return at + (added?.[0].length ?? 0);
}

/**
 * @param {Parse} parse
 * @returns {(content: string) => { name: string | null, signature: Signature } | null}
 */
function keyReader(parse) {
	return (content) => {
		// abcjs only reports a key signature once there's music under it
		const tune = parse(`X:1\nK:${content}\nC|\n`);
		const signature = tune && signatureOf(tune);
		return signature ? { name: tuneKeyName(tune.getKeySignature()), signature } : null;
	};
}

/**
 * The accidental each letter takes in a tune's key (null: one this can't follow, a quarter tone).
 * @param {any} tune
 * @returns {Signature | null}
 */
function signatureOf(tune) {
	/** @type {Signature} */
	const signature = new Map();
	for (const { acc, note } of tune.getKeySignature().accidentals ?? []) {
		const value = SIGNATURE_VALUE[acc];
		if (value === undefined) return null;
		signature.set(note.toUpperCase(), value);
	}
	return signature;
}

/** @returns {Keys} */
function freshBar() {
	return { old: new Map(), new: new Map() };
}

/**
 * A note's place on the staff, as abcjs counts it (C = 0, c = 7, c' = 14).
 * @param {string} letter
 * @param {string} marks octave marks
 */
function positionOf(letter, marks) {
	const lower = letter === letter.toLowerCase();
	let position = LETTERS.indexOf(letter.toUpperCase()) + (lower ? 7 : 0);
	for (const mark of marks) position += mark === "'" ? 7 : -7;
	return position;
}

/**
 * @param {string} text
 * @param {number} from
 */
function lineEnd(text, from) {
	const end = text.indexOf('\n', from);
	return end < 0 ? text.length : end;
}

/**
 * Do the two tunes play the same pitches, note for note?
 * @param {any} before
 * @param {any} after
 */
function samePitches(before, after) {
	const pitches = (/** @type {any} */ tune) =>
		JSON.stringify(
			tune
				.setUpAudio({ chordsOff: true })
				.tracks.map((/** @type {any[]} */ track) =>
					track.filter((item) => item.cmd === 'note').map((item) => [item.pitch, item.start])
				)
		);
	return pitches(before) === pitches(after);
}
