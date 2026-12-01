/**
 * Everything the arranger page knows, in one object, built from small
 * pieces. The page creates one and shares it with its components through
 * context (see context.js), so any component can reach what it needs
 * without passing props down through layers.
 *
 *   arranger.arrangement   the chord chart, tempo, capo, key
 *   arranger.loop          which bars play
 *   arranger.melody        the ABC melody
 *   arranger.bass          the bass line, once it's been edited
 *   arranger.player        play/stop, and problems to show
 *   arranger.layout        mixer drawer and phone keypad (what covers the screen)
 *   arranger.song          which song is open; New, Open, Rename; it saves itself
 *   arranger.recording     recording along with the band, and the song's takes
 *   arranger.audioEdits    editing the audio lanes' clips (trim, split, comp, level, fades)
 *   arranger.songBars      bars taken out of the whole song or empty ones put in, everything moving together
 *   arranger.virtuals      editing the virtuals (piano-roll parts) bars at a time: repeat, copy, paste, clear, take out, insert
 *   arranger.mandolin      the mandolin's chop for each chord, and changing one
 *   arranger.guitar        the guitar's shape, booms and chucks for each chord, and changing them
 *   arranger.history       Undo and Redo for the Tracks page's edits
 *   arranger.receive       a song someone sent (a share link or song file), waiting to be opened
 *   arranger.transcription the Transcribe page's work on a recording (kept while you visit the other pages)
 *   arranger.conversionReport  what the last conversion between chart and melody (chords, words) wants you to know
 */
import { ArrangementState } from './ArrangementState.svelte.js';
import { LoopState } from './LoopState.svelte.js';
import { MelodyState } from './MelodyState.svelte.js';
import { BassState } from './BassState.svelte.js';
import { PlayerState } from './PlayerState.svelte.js';
import { PageLayoutState } from './PageLayoutState.svelte.js';
import { SongState } from './SongState.svelte.js';
import { RecordingState } from './RecordingState.svelte.js';
import { ReceiveState } from './ReceiveState.svelte.js';
import { PartsState } from './PartsState.svelte.js';
import { TranscriptionState } from '../transcription/TranscriptionState.svelte.js';
import { AudioEditsState } from './AudioEditsState.svelte.js';
import { VirtualEditsState } from './VirtualEditsState.svelte.js';
import { SongBarsState } from './SongBarsState.svelte.js';
import { MandolinState } from './MandolinState.svelte.js';
import { GuitarState } from './GuitarState.svelte.js';
import { EditHistory } from './EditHistory.svelte.js';
import { ChartFollowsTuneState } from './ChartFollowsTuneState.svelte.js';
import { abcjsIfLoaded, abcjsReady } from './abcjsLoaded.svelte.js';
import { abcWithChords, arrangementFromAbc, hasChords } from '../melody/abcChords.js';
import { tuneFollowingChart } from '../melody/chordsFollowChart.js';
import { chartInTuneKey } from '../melody/tuneKey.js';
import { respellBass } from '../bass/respellBass.js';
import { abcWithWords } from '../melody/words/abcWithWords.js';
import { readLyrics } from '../chart/sectionLyrics.js';
import { withHarmonyFollowingChords } from '../melody/harmonyFollowsChords.js';
import { withLinesFollowingTyping } from '../melody/roll/freshHarmonyBars.js';
import { concertChordAt } from '../chart/concertChords.js';
import { withKeyField } from '../chart/keyField.js';
import { respellDrawnMelody } from '../melody/roll/drawnMelody.js';
import { melodyKey } from '../melody/roll/melodyKey.js';
import { bassVoiceIn } from '../instruments/bassVoices.js';
import { mixer } from '../mixer/mixer.svelte.js';
import { blankScoreForSong } from '../melody/roll/scoreFromChart.js';
import { newAbc } from '../melody/roll/scoreToAbc.js';
import { barPlayingAt, barsInPlayOrder } from '../chart/chartBars.js';
import { sectionInstances } from '../melody/sections/tuneBySection.js';
import { sectionRests } from '../melody/sections/sectionRests.js';
import { hasRepeats, splitTune, unitOfHeader } from '../melody/sections/splitTune.js';
import { splitPlayedOut } from '../melody/sections/playedOut.js';
import { readTuneText, MELODY_VOICE } from '../melody/sections/tuneBySection.js';
import { renamedParts } from '../melody/sections/renamedParts.js';
import { partsFollowingBars, sectionBarKeys } from '../melody/sections/barsFollowChart.js';
import { generatedBassAbc, isAsPlayed } from '../bass/bassAbc.js';
import { bassSongOf } from '../bass/bassSong.js';
import { withWordsFromChart } from '../melody/sections/wordsFromChart.js';
import { tuneReader } from '../melody/abcjs.js';
import { writeBar } from '../melody/roll/writeBar.js';
import { TICKS_PER_QUARTER } from '../melody/roll/ticks.js';

/**
 * @typedef {{ instances: import('../melody/sections/tuneBySection.js').SectionInstance[], sections: import('../chart/timeline.js').Section[] }} ChartLayout
 *   the chart's sections as read, and which section each plays (`as`), in the same order
 */

export class Arranger {
	arrangement = new ArrangementState();
	loop = new LoopState(this.arrangement);
	melody = new MelodyState((tune) => this.#tuneLayout(unitOfHeader(tune.header)));
	bass = new BassState(() => this.#bassLayout());
	player = new PlayerState(this.arrangement, this.loop, this.melody, this.bass, () => ({
		chops: this.song.chops,
		guitar: this.song.guitarChords
	}));
	/** How many songs have been put on the page: a new one's chart isn't an edit of the last. */
	songsLoaded = $state(0);
	layout = new PageLayoutState();
	/** Undo and Redo for the parts' notes, the audio lanes' clips, the mandolin's chops, the guitar's chords and the tempo lane. */
	history = new EditHistory(
		{
			chart: {
				read: () => this.arrangement.text,
				write: (text) => (this.arrangement.text = /** @type {string} */ (text)),
				label: 'Change the chart'
			},
			tune: keptTextField(this.melody, 'Change the tune'),
			bassLine: keptTextField(this.bass, 'Change the bass line'),
			audioClips: {
				read: () => this.song.audioClips,
				write: (clips) => (this.song.audioClips = /** @type {any} */ (clips)),
				label: 'Edit a clip'
			},
			chops: {
				read: () => this.song.chops,
				write: (chops) => (this.song.chops = /** @type {any} */ (chops)),
				label: 'Change a mandolin chop'
			},
			guitarChords: {
				read: () => this.song.guitarChords,
				write: (chords) => (this.song.guitarChords = /** @type {any} */ (chords)),
				label: 'Change a guitar chord'
			},
			tempoCurve: {
				read: () => this.arrangement.tempoCurve,
				write: (points) => (this.arrangement.tempoCurve = /** @type {any} */ (points)),
				label: 'Change the tempo lane'
			}
		},
		() => this.player.restartIfPlaying()
	);
	chartFollowsTune = new ChartFollowsTuneState(this);
	/** Which song is open, and saving it (created last: it reads all of the above). */
	song = new SongState(this);
	/** Recording along with the band, and the song's takes. */
	recording = new RecordingState(this);
	parts = new PartsState(this);
	/** Editing the audio lanes' clips. */
	audioEdits = new AudioEditsState(this);
	/** Editing the virtuals (the parts written with the piano roll) bars at a time on their lanes. */
	virtuals = new VirtualEditsState(this);
	/** Bars taken out of the whole song, or empty ones put in (the chart, every lane, the takes). */
	songBars = new SongBarsState(this);
	/** The mandolin's chops, and changing one. */
	mandolin = new MandolinState(this);
	/** What the guitar plays on each chord, and changing it. */
	guitar = new GuitarState(this);
	/** A song someone sent, waiting to be opened. */
	receive = new ReceiveState(this);
	/** Transcribing a recording: kept while you visit the other pages, so coming back carries on. */
	transcription = new TranscriptionState(this);

	/** The chart's bars in play order, with when each plays. */
	chartBars = $derived(barsInPlayOrder(this.arrangement.sections));

	/** Whether the chart is being heard: Transcribe's recording on its page, else the band. */
	get chartIsPlaying() {
		return this.transcription.onPage ? this.transcription.player.playing : this.player.isPlaying;
	}

	/**
	 * The chart bar at the playhead, for the chart editor to point at: where
	 * it's playing, or where it's paused (the band: where the next Play
	 * carries on, so none with Loop on). While playing it follows the audio
	 * clock, so read it every frame while chartIsPlaying.
	 * @returns {{ section: number, measure: number } | null}
	 */
	chartBarNow() {
		if (this.transcription.onPage) return this.transcription.chartBarAtPlayhead;
		const bar = this.chartBars[barPlayingAt(this.chartBars, this.#bandPlayhead())];
		return bar ? { section: bar.section, measure: bar.measure } : null;
	}

	/** Where the band is (quarters from bar 1): playing, or where the next Play carries on (NaN: from the top). */
	#bandPlayhead() {
		if (this.player.isPlaying) return this.player.melodyTimeNow();
		return this.player.resumeInPass() > 0 ? this.player.resumeAt : NaN;
	}

	/** @type {{ title: string, notes: string[] } | null} */
	conversionReport = $state(null);

	/** A name for the work: the tune's title, the song's name, else the first section's name. */
	title = $derived(
		this.melody.title ||
			this.song.name ||
			this.song.exampleName ||
			this.arrangement.sections[0]?.name ||
			''
	);

	/**
	 * Replace the arrangement with one written from the melody's chord
	 * symbols (sections from its repeats, a capo that suits the guitar).
	 * Asks first if there's an arrangement to lose.
	 */
	writeArrangementFromMelodyChords() {
		const sequence = this.melody.sequence;
		const written = sequence ? arrangementFromAbc(sequence) : null;
		if (!written) return;

		const hasArrangement = this.arrangement.text.trim() !== '';
		if (hasArrangement && !confirm('Replace the arrangement with the chords from the melody?'))
			return;

		this.player.stop();
		const asPlayed = this.melody.notation;
		this.arrangement.text = chartInTuneKey(`\n${written.text}\n`, null, this.melody.tune);
		this.arrangement.capo = written.capo;
		this.arrangement.transpose = 0;
		this.loop.loopEverything();
		// The new chart is made from this tune, so the tune is cut at its sections
		// now (cut by the watcher, it would be cut at the old chart's sections)
		this.melody.load(asPlayed, null);
		this.#cutTuneIntoSections();

		const withCapo = written.capo ? `, with capo ${written.capo}` : '';
		this.conversionReport = {
			title: `Arrangement written from the melody's chords${withCapo}.`,
			notes: written.notes
		};
	}

	/**
	 * The chart's sections in play order, for a tune kept by section, and
	 * the rests (with the chart's chords) a section with no tune yet plays.
	 * @param {number} unit ticks in the tune's unit note length
	 */
	#tuneLayout(unit) {
		const { arrangement } = this;
		const bars = arrangement.readError ? [] : barsInPlayOrder(arrangement.sections);
		const song = {
			songKey: arrangement.key,
			spelling: this.melodyKey.spelling,
			unit
		};
		const abcjs = abcjsIfLoaded();
		const instances = sectionInstances(arrangement.text);
		const meter = bars[0]?.meter?.split('/').map(Number) ?? [4, 4];
		return {
			instances,
			pickupRests: (/** @type {number} */ quarters) => {
				const length = quarters * TICKS_PER_QUARTER;
				const bar = {
					start: 0,
					length,
					meter: { num: meter[0], den: meter[1] },
					from: null,
					to: null
				};
				const rest = [{ start: 0, length, midis: [], tie: false, chord: null }];
				return `${writeBar(bar, rest, { key: song.spelling, unit, pickup: true })} |`;
			},
			reading: abcjs
				? {
						parse: tuneReader(abcjs),
						barCounts: instances.map(
							(_, index) => bars.filter((bar) => bar.section === index).length
						)
					}
				: null,
			restsFor: (/** @type {number} */ index) =>
				sectionRests(
					bars.filter((bar) => bar.section === index),
					song
				),
			withWords: (/** @type {string} */ abc) =>
				withWordsFromChart(
					abc,
					abcjsIfLoaded(),
					arrangement.readError ? [] : arrangement.sections,
					readLyrics(arrangement.text)
				)
		};
	}

	/**
	 * The band's own bass line, read by section: what a section of a bass
	 * line kept by section plays while nobody has edited it.
	 */
	#bassLayout() {
		const { arrangement } = this;
		const instances = sectionInstances(arrangement.text);
		const own = this.#bandsOwnBass();
		const bodies = (own?.sections ?? [])
			.filter((section) => section.voice === MELODY_VOICE)
			.map((section) => section.body);
		return { instances, restsFor: (/** @type {number} */ index) => bodies[index] ?? '' };
	}

	/** The band's own bass line, read as voices and sections (null: the chart can't be played). */
	#bandsOwnBass() {
		if (!this.arrangement.isPlayable) return null;
		return readTuneText(generatedBassAbc(bassSongOf(this)));
	}

	/**
	 * Keep the tune by section: cut the whole tune at the chart's sections,
	 * so each section owns its bars from now on.
	 * @param {ChartLayout} [layout] the chart the tune was written for (the chart as it is now)
	 * @returns {Promise<string>} why it couldn't be ('' when it was)
	 */
	async splitTuneIntoSections(layout) {
		await abcjsReady();
		return this.#cutTuneIntoSections(layout);
	}

	/**
	 * splitTuneIntoSections, once abcjs has loaded.
	 * @param {ChartLayout} [layout]
	 */
	#cutTuneIntoSections(layout) {
		const { melody, arrangement } = this;
		// A transcription's tune follows the recording bar for bar: arranging it is a new song
		if (melody.bySection || this.song.reference) return '';
		if (!layout && !arrangement.isPlayable) return 'Fix the chart first.';
		if (!melody.tune) return 'There is no tune to split yet.';
		const { instances, sections } = layout ?? this.chartLayout();
		const barCounts = sections.map((section) => section.measures.length);
		const { tune, problem } = hasRepeats(melody.notation)
			? this.#splitPlayedOut(instances, sections)
			: splitTune(melody.notation, melody.tune, instances, barCounts);
		if (!tune) return `The tune can't be split: ${problem}`;
		melody.bySection = tune;
		this.splitBassIntoSections();
		return '';
	}

	/** @returns {ChartLayout} the chart's sections as read now, and which section each plays */
	chartLayout() {
		return {
			instances: sectionInstances(this.arrangement.text),
			sections: this.arrangement.sections
		};
	}

	/**
	 * The tune's repeats and endings played out, then cut into sections.
	 * @param {import('../melody/sections/tuneBySection.js').SectionInstance[]} instances
	 * @param {import('../chart/timeline.js').Section[]} sections
	 */
	#splitPlayedOut(instances, sections) {
		const { melody, arrangement } = this;
		if (!melody.line) return { tune: null, problem: 'It has no notes to play.' };
		if (!melody.sequence) return { tune: null, problem: 'It can’t be played.' };
		return splitPlayedOut(
			melody.notation,
			{ tune: melody.tune, sequence: melody.sequence },
			instances,
			barsInPlayOrder(sections),
			{ songKey: arrangement.key }
		);
	}

	/**
	 * A section's pickup made at least this long, for notes moved in front
	 * of it: its notes stay at its end, a rest before them; a voice with
	 * none rests.
	 * @param {string} source the section
	 * @param {number} quarters
	 */
	lengthenPickup(source, quarters) {
		const line = this.melody.bySection;
		const pickup = line?.pickups[source];
		const had = pickup?.quarters ?? 0;
		if (!line || quarters <= had) return;
		const rest = this.#tuneLayout(unitOfHeader(line.header))
			.pickupRests(quarters - had)
			.replace(/\|\s*$/, '')
			.trim();
		const voices = Object.fromEntries(
			Object.entries(pickup?.voices ?? {}).map(([id, bar]) => [id, `${rest} ${bar.trim()}`])
		);
		this.melody.bySection = {
			...line,
			pickups: { ...line.pickups, [source]: { quarters, voices } }
		};
	}

	/** The bass line by section too, unless it was written by ear from nothing. */
	splitBassIntoSections() {
		const own = this.#bandsOwnBass();
		if (!own || this.bass.bySection || isAsPlayed(this.bass.notation)) return;
		this.bass.split(own.header);
	}

	/**
	 * A section renamed in the chart keeps its tune and bass line.
	 * @param {import('../melody/sections/tuneBySection.js').SectionInstance[]} before the chart's sections before the edit
	 */
	followRenames(before) {
		const after = sectionInstances(this.arrangement.text);
		for (const kept of [this.melody, this.bass]) {
			const line = kept.bySection;
			const parts = line && renamedParts(before, after, line.parts);
			const pickups = line && renamedParts(before, after, line.pickups);
			if (line && (parts || pickups))
				kept.bySection = { ...line, parts: parts ?? line.parts, pickups: pickups ?? line.pickups };
		}
	}

	/**
	 * Bars added to or removed from a section in the chart: its tune and bass
	 * line (kept by section) gain or lose the same bars.
	 * @param {Record<string, string[]>} before each section's bars before the edit (sectionBarKeys)
	 */
	followBars(before) {
		if (this.arrangement.readError) return;
		const after = sectionBarKeys(
			this.arrangement.sections,
			sectionInstances(this.arrangement.text)
		);
		for (const kept of [this.melody, this.bass]) {
			const line = kept.bySection;
			const parts =
				line && partsFollowingBars(line.parts, before, after, (name) => kept.emptyBars(name));
			if (line && parts) kept.bySection = { ...line, parts };
		}
	}

	/**
	 * The tune's chord symbols written fresh from the chart, every one. A
	 * tune with no chord symbols is left without.
	 */
	followChords() {
		const sequence = this.melody.sequence;
		const abcjs = abcjsIfLoaded();
		const { sections, readError, text } = this.arrangement;
		if (!abcjs || !sequence || !hasChords(sequence) || readError || sections.length === 0) return;
		const abc = this.melody.notation;
		const song = { sections, lyrics: readLyrics(text) };
		const followed = tuneFollowingChart(abc, sequence, abcjs, song);
		if (followed !== abc) this.melody.notation = followed;
	}

	/**
	 * The generated lines written again in the bars whose chords changed (a
	 * chord taken away leaves its bars as they are).
	 * @param {import('../melody/harmony/writeHarmonies.js').ChordAt} chordBefore the chords before the edit
	 */
	harmonyFollowsChords(chordBefore) {
		const abcjs = abcjsIfLoaded();
		if (!abcjs || !this.arrangement.isPlayable) return;
		const abc = this.melody.notation;
		const chordNow = concertChordAt(this.arrangement.sections);
		const followed = withHarmonyFollowingChords(abc, tuneReader(abcjs), chordBefore, chordNow);
		if (followed !== abc) this.melody.notation = followed;
	}

	/**
	 * The generated lines written again where their lead was typed in the ABC box (bars you've locked stay).
	 * @param {string} before the ABC before the typing
	 */
	linesFollowTyping(before) {
		const abcjs = abcjsIfLoaded();
		if (!abcjs || !this.arrangement.isPlayable) return;
		const abc = this.melody.notation;
		const chordAt = concertChordAt(this.arrangement.sections);
		const followed = withLinesFollowingTyping(before, abc, tuneReader(abcjs), chordAt);
		if (followed !== abc) this.melody.notation = followed;
	}

	/** What the melody's words and harmony parts are written from. */
	songForMelody() {
		return {
			sections: this.arrangement.isPlayable ? this.arrangement.sections : [],
			lyrics: readLyrics(this.arrangement.text)
		};
	}

	/** The melody's key: the song's own (the Key setting moves it at playback). */
	melodyKey = $derived(melodyKey(this.arrangement.key));
	/** Where the bass's voice plays (the Bass strip's choice): the band's own line is written in it. */
	bassRange = $derived(bassVoiceIn(mixer.channels).range);

	/**
	 * Name the song's key (the chart's [K:]), or go back to the first chord's
	 * guess with null. The melody, its harmony parts and an edited bass line
	 * keep their pitches, spelled in the new key,
	 * so the strip, the chord names and the sheet music all agree.
	 * @param {string | null} name the key of the guitar's shapes, e.g. "G", "Em"
	 */
	async nameSongKey(name) {
		await abcjsReady();
		this.arrangement.text = withKeyField(this.arrangement.text, name);
		this.#respellMelody();
		this.#respellBass();
	}

	#respellMelody() {
		const { notation, voices } = this.melody;
		if (!voices || voices.some((voice) => voice.problem)) return;
		this.melody.notation = respellDrawnMelody(notation, voices, this.melodyKey);
	}

	#respellBass() {
		const { notation, read } = this.bass;
		this.bass.notation = respellBass(notation, read, this.melodyKey);
	}

	/**
	 * Start a tune from the chart: header, then every bar resting, with its chords.
	 * @param {number} [pickupQuarters] a short first bar this long (0: none)
	 */
	startMelodyFromChart(pickupQuarters = 0) {
		if (this.melody.hasNotation || !this.arrangement.isPlayable) return;
		const { score, lineStarts } = blankScoreForSong(this, pickupQuarters);
		this.melody.notation = newAbc(score, [], {
			title: this.title,
			keyText: this.melodyKey.keyText,
			lineStarts
		});
		this.splitTuneIntoSections();
	}

	/** Write the arrangement's chords into a melody that has none. */
	writeChordsIntoMelody() {
		const sequence = this.melody.sequence;
		if (!sequence || !this.arrangement.isPlayable) return;

		const result = abcWithChords(this.melody.notation, sequence, this.arrangement.sections);
		this.melody.notation = result.abc;
		this.conversionReport = {
			title: "The arrangement's chords are written into the melody.",
			notes: result.notes
		};
	}

	/**
	 * Write the chart's words under the melody's notes (ABC `w:` lines),
	 * replacing any words it had.
	 */
	writeWordsIntoMelody() {
		const { tune, sequence } = this.melody;
		if (!tune || !sequence || !this.arrangement.isPlayable) return;

		const result = abcWithWords(
			this.melody.notation,
			tune,
			sequence,
			this.arrangement.sections,
			readLyrics(this.arrangement.text)
		);
		this.melody.notation = result.abc;
		this.conversionReport = {
			title: "The chart's words are written under the melody.",
			notes: result.notes
		};
	}
}

/**
 * The tune or the bass line as Undo keeps it: what's stored (by section, or
 * the whole text), so taking a step back puts back exactly that.
 * @param {{ notation: string, bySection: unknown, load: (abc: string, bySection: any) => void }} kept
 * @param {string} label
 * @returns {import('./EditHistory.svelte.js').UndoableField}
 */
function keptTextField(kept, label) {
	return {
		read: () => kept.bySection ?? kept.notation,
		write: (value) =>
			typeof value === 'string' ? kept.load(value, null) : (kept.bySection = value),
		label
	};
}
