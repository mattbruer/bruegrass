<script>
	/**
	 * Draw the melody, its harmony parts and the bass line on a piano roll,
	 * over the chart's bars and chords. It reads and writes the tune's ABC,
	 * so the sheet music, the ABC tab and the roll always show the same tune;
	 * the bass is kept apart, in the song's bass field.
	 *
	 * On its own (the Melody tab) it picks its voice and follows the band.
	 * A page can instead say which voice to edit (`voice`: the transcription
	 * grid's picked lane) and what to follow (`clock`: a recording's place in
	 * the song, in quarters; with `seek`, a click on the roll's ruler plays
	 * from there), and have an unedited bass start empty
	 * (`bassStartsEmpty`, to write by ear) instead of showing the band's own.
	 *
	 * In the arranger (no `clock`) a tempo lane sits above the roll, to
	 * draw tempo changes (a ritard at the end); on a recording the
	 * recording sets the tempo.
	 *
	 * `view`: the notes on the piano roll, or the same part as TAB (fix
	 * where each note is played; the bass has no TAB yet), or as a
	 * cornet's valves or a tin whistle's holes (read only, to play along). Both zoom with
	 * settings.pianoRoll.zoom (TAB only across).
	 *
	 * A generated line is written from another lane and the chords; a bar
	 * you change is locked (a lock on the ruler at each bar's end shows it
	 * and toggles it). Copy to a new lane makes a part of your own from it;
	 * `onPick` (a page that picks the voice) hears its id, to show it.
	 */
	import CopyToLaneButton from '../tracks/CopyToLaneButton.svelte';
	import { partName } from '../../melody/partNames.js';
	import { untrack } from 'svelte';
	import { useArranger } from '../../state/context.js';
	import { MelodyDrawing } from '../../melody/roll/MelodyDrawing.svelte.js';
	import { auditionBassNote, auditionNote } from '../../playback/auditionNote.js';
	import PianoRoll from './PianoRoll.svelte';
	import RollToolbar from './RollToolbar.svelte';
	import TempoLane from '../tempo/TempoLane.svelte';
	import { snapDown, TICKS_PER_QUARTER } from '../../melody/roll/ticks.js';
	import VoicePicker from './VoicePicker.svelte';
	import HarmonyOptions from './HarmonyOptions.svelte';
	import { voiceColour } from '../../melody/voiceColours.js';
	import BassLineNote from './BassLineNote.svelte';
	import { abcjsIfLoaded } from '../../state/abcjsLoaded.svelte.js';
	import BarsView from './BarsView.svelte';
	import TabStrip from './TabStrip.svelte';
	import ValveStrip from './ValveStrip.svelte';
	import { CORNET } from '../../winds/valves.js';
	import WhistleStrip from './WhistleStrip.svelte';
	import WhistleChoice from './WhistleChoice.svelte';
	import { octaveShiftFor, suggestedWhistle, whistleOf } from '../../winds/whistles.js';
	import TabChoice from './TabChoice.svelte';
	import TuningChoice from './TuningChoice.svelte';
	import TabFretBar from './TabFretBar.svelte';
	import { changeNote } from '../../melody/roll/editNotes.js';
	import { chooseString, setTabInstrument, songTab } from '../../tab/songTab.svelte.js';
	import { fretboard } from '../../tab/fretboards.js';
	import { tunedBoard } from '../../tab/tunings.js';
	import { ownNote } from '../../melody/roll/pickupEcho.js';
	import { noteKey, pitchAt, stringToward, tabNotes } from '../../tab/fingering.js';
	import ZoomControl from '$lib/components/zoom/ZoomControl.svelte';
	import { settings } from '$lib/settings/settings.svelte.js';

	/**
	 * @type {{
	 *   voice?: string,
	 *   clock?: { playing: boolean, quarters: () => number, seek?: (quarters: number) => void },
	 *   bassStartsEmpty?: boolean,
	 *   pickupQuarters?: number,
	 *   view?: 'roll' | 'tab' | 'cornet' | 'whistle',
	 *   pickupBar?: boolean,
	 *   onPick?: (voice: string) => void
	 * }} pickupBar: the first bar is a pickup, so the next is numbered 1
	 */
	let {
		voice,
		clock,
		bassStartsEmpty = false,
		pickupQuarters = 0,
		view = 'roll',
		pickupBar = false,
		onPick
	} = $props();

	/** @param {string} id a part just made: show it (the page's own pick, when it picks) */
	function showPart(id) {
		if (onPick) onPick(id);
		else if (!voice) drawing.editVoice(id);
	}

	/** @param {number} bar a bar of the generated line shown: lock it, or unlock it */
	function toggleLock(bar) {
		const id = drawing.current?.id;
		if (id) arranger.parts.keepBar(id, bar, !drawing.kept.has(bar));
	}

	/** The name of the lane the generated line shown is written from. */
	const leadName = $derived.by(() => {
		const lead = melody.generated.find((part) => part.id === drawing.current?.id)?.lead;
		return lead ? partName(lead, arranger.parts.names) : '';
	});

	/** @param {number} ticks a click on the roll's ruler: play from there */
	function seek(ticks) {
		const quarters = drawing.timeAt(ticks);
		if (quarters !== null) clock?.seek?.(quarters);
	}

	const arranger = useArranger();
	const { arrangement, melody, bass, player } = arranger;
	const drawing = new MelodyDrawing(arranger);
	/** One zoom for every piano roll and TAB view, apart from Transcribe's grid. */
	const zoom = $derived(settings.pianoRoll.zoom);
	$effect.pre(() => {
		drawing.bassStartsEmpty = bassStartsEmpty;
		drawing.pickupQuarters = pickupQuarters;
	});

	$effect(() => {
		// Read again whenever the tune, the bass or the chart it's drawn over changes
		void melody.voices;
		void bass.read;
		void abcjsIfLoaded();
		void arrangement.sections;
		void arranger.melodyKey;
		void pickupQuarters;
		untrack(() => drawing.load());
	});

	// The page's voice, once the tune that has it is read
	$effect(() => {
		if (voice && drawing.voice !== voice && drawing.voices.some((each) => each.id === voice))
			drawing.editVoice(voice);
	});

	const playing = $derived(clock ? clock.playing : player.isPlaying);
	const timeNow = $derived(clock ? clock.quarters : player.melodyTimeNow);

	/**
	 * @param {import('../../melody/roll/editNotes.js').DrawnNote[]} notes
	 * @param {number} [length]
	 */
	function commit(notes, length) {
		if (length) drawing.drawLength = length;
		drawing.commit(notes);
	}

	/* TAB: the part being edited, for the instrument chosen for it (not the bass yet) */
	const DEFAULT_TAB_INSTRUMENT = 'guitar';
	const tabVoice = $derived(
		view === 'tab' && !drawing.isBass ? (drawing.current?.id ?? null) : null
	);
	const partTab = $derived(tabVoice ? (songTab.parts[tabVoice] ?? null) : null);
	const tabInstrument = $derived(partTab?.instrument ?? DEFAULT_TAB_INSTRUMENT);
	const standardBoard = $derived(tabVoice ? fretboard(tabInstrument) : null);
	const board = $derived(standardBoard ? tunedBoard(standardBoard, partTab?.tuning) : null);
	/** The strings you chose, for the notes as shown: an echoed pickup note takes its pickup note's. */
	const chosenStrings = $derived.by(() => {
		const strings = partTab?.strings ?? {};
		return Object.fromEntries(
			drawing.notes.flatMap((note) => {
				const string = strings[stringKey(note)];
				return string === undefined ? [] : [[noteKey(note), string]];
			})
		);
	});
	const tab = $derived(board ? tabNotes(drawing.notes, board, chosenStrings) : []);

	/**
	 * The key a note's string is saved under: its own, or for an echo its pickup note's.
	 * @param {import('../../melody/roll/pickupEcho.js').RollNote} note
	 */
	function stringKey(note) {
		return noteKey(ownNote(note, drawing.echo));
	}
	const unplayable = $derived(tab.filter((tabNote) => !tabNote.place).length);

	/** The picked note (the roll's selection) in the TAB, when it's on a string. */
	const pickedTab = $derived(
		tab.find((tabNote) => tabNote.note === drawing.notes[drawing.selected] && tabNote.place) ?? null
	);

	/** @param {import('../../tab/fingering.js').TabNote} tabNote */
	function selectTab(tabNote) {
		drawing.selected = drawing.notes.indexOf(tabNote.note);
		sound(tabNote.note.midi);
	}

	/**
	 * Change the note to the pitch this fret plays, on the string it's on.
	 * @param {import('../../tab/fingering.js').TabNote} tabNote
	 * @param {number} fret
	 */
	function setFret({ note, place }, fret) {
		if (!board || !place || !tabVoice || drawing.readOnly) return;
		const midi = pitchAt(board.strings[place.string], fret, board.frets);
		const index = drawing.notes.indexOf(note);
		if (midi === null || index < 0) return;
		const notes = changeNote(drawing.notes, index, { midi }, drawing.end);
		const changed = notes.find((each) => each.start === note.start && each.midi === midi);
		setTabInstrument(tabVoice, tabInstrument);
		chooseString(tabVoice, stringKey({ ...note, midi }), place.string, notes.map(stringKey));
		drawing.commit(notes);
		drawing.selected = changed ? notes.indexOf(changed) : -1;
		sound(midi);
	}

	/**
	 * @param {import('../../tab/fingering.js').TabNote} tabNote
	 * @param {-1 | 1} direction
	 */
	function moveString(tabNote, direction) {
		const string = stringToward(tabNote, direction);
		if (string === null || !tabVoice) return;
		setTabInstrument(tabVoice, tabInstrument);
		chooseString(tabVoice, stringKey(tabNote.note), string, drawing.notes.map(stringKey));
	}

	/** @param {import('../../tab/fingering.js').TabNote} tabNote */
	function deleteTab({ note }) {
		if (drawing.readOnly) return;
		drawing.selected = -1;
		drawing.commit(drawing.notes.filter((each) => each !== note));
	}

	/* Whistle: the song's, or the one its key suggests; the part moved by octaves to sit on it */
	const suggested = $derived(
		suggestedWhistle((arranger.melodyKey.spelling.pc + arrangement.transpose + 12) % 12)
	);
	const whistle = $derived(whistleOf(arranger.song.whistle ?? suggested));
	const whistleShift = $derived.by(() => {
		const heard = drawing.notes.map((note) => note.midi + arrangement.transpose);
		return arrangement.transpose + 12 * octaveShiftFor(heard, whistle);
	});

	/** @param {import('../../chart/tempoCurve.js').TempoPoint[]} points */
	function changeTempoCurve(points) {
		arrangement.tempoCurve = points;
		player.restartIfPlaying();
	}

	/** @param {number} midi */
	function sound(midi) {
		const heard = drawing.isBass
			? auditionBassNote(midi, arrangement.transpose)
			: auditionNote(midi, arrangement.transpose, drawing.current?.id);
		heard.catch(console.error);
	}
</script>

<div class="mb-4">
	{#if drawing.score}
		{#if !voice}
			<VoicePicker {drawing} />
		{/if}
		<HarmonyOptions {drawing} />
		{#if view === 'tab'}
			{#if drawing.isBass}
				<p class="text-sm text-ink-soft">There's no TAB for the bass yet.</p>
			{:else if tabVoice && board}
				<div class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
					<TabChoice voice={tabVoice} instrument={tabInstrument} />
					<TuningChoice voice={tabVoice} instrument={tabInstrument} steps={partTab?.tuning} />
					<ZoomControl {zoom} axes={['across']} />
				</div>
				<BarsView
					label="{board.name} TAB"
					score={drawing.score}
					chordsUnder={drawing.chordsUnder}
					chordName={arrangement.chordName}
					end={drawing.end}
					gridStep={drawing.gridStep}
					{zoom}
					{playing}
					playhead={() => drawing.tickAt(timeNow())}
					onSeek={clock?.seek ? seek : undefined}
					{pickupBar}
				>
					{#snippet strip({ tickWidth, width, labelWidth })}
						<TabStrip
							tabNotes={tab}
							{board}
							bars={drawing.score.bars}
							{tickWidth}
							{width}
							{labelWidth}
							selected={drawing.notes[drawing.selected] ?? null}
							onSelect={selectTab}
							onFret={setFret}
							onString={moveString}
							onDelete={deleteTab}
						/>
					{/snippet}
				</BarsView>
				{#if pickedTab?.place}
					<TabFretBar tabNote={pickedTab} {board} onFret={setFret} onString={moveString} />
				{/if}
				{#if unplayable > 0}
					<p class="mt-2 text-sm text-ink-soft">
						{unplayable}
						{unplayable === 1 ? 'note is' : 'notes are'} out of the {board.name.toLowerCase()}'s
						range, so not in the TAB.
					</p>
				{/if}
				{#if drawing.notes.length === 0}
					<p class="mt-2 text-sm text-ink-soft">Nothing written yet. Draw it in the piano roll.</p>
				{:else if !drawing.problem}
					<p class="mt-2 text-sm text-ink-soft">
						Tap a number to pick its note, then change its fret, or move it to another string. Draw
						new notes in the piano roll.
					</p>
				{/if}
			{/if}
			{#if drawing.problem}
				<p class="mt-2 text-sm text-ink-soft">{drawing.problem}</p>
			{/if}
		{:else if view === 'whistle'}
			<div class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
				<WhistleChoice whistle={whistle.id} {suggested} />
				<ZoomControl {zoom} axes={['across']} />
			</div>
			<BarsView
				label="{whistle.name} whistle fingering"
				score={drawing.score}
				chordsUnder={drawing.chordsUnder}
				chordName={arrangement.chordName}
				end={drawing.end}
				gridStep={drawing.gridStep}
				{zoom}
				{playing}
				playhead={() => drawing.tickAt(timeNow())}
				onSeek={clock?.seek ? seek : undefined}
				{pickupBar}
			>
				{#snippet strip({ tickWidth, width, labelWidth })}
					<WhistleStrip
						notes={drawing.notes}
						{whistle}
						shift={whistleShift}
						spelling={arranger.melodyKey.spelling}
						bars={drawing.score.bars}
						{tickWidth}
						{width}
						{labelWidth}
						onSelect={(note) => sound(note.midi)}
					/>
				{/snippet}
			</BarsView>
			{#if drawing.notes.length === 0}
				<p class="mt-2 text-sm text-ink-soft">Nothing written yet. Draw it in the piano roll.</p>
			{:else}
				<p class="mt-2 text-sm text-ink-soft">
					Filled holes are covered, top hole first; half filled, half covered. + means blow harder
					for the high octave. A dash is a note the whistle can't play.
				</p>
			{/if}
		{:else if view === 'cornet'}
			<div class="mb-2"><ZoomControl {zoom} axes={['across']} /></div>
			<BarsView
				label="{CORNET.name} fingering"
				score={drawing.score}
				chordsUnder={drawing.chordsUnder}
				chordName={arrangement.chordName}
				end={drawing.end}
				gridStep={drawing.gridStep}
				{zoom}
				{playing}
				playhead={() => drawing.tickAt(timeNow())}
				onSeek={clock?.seek ? seek : undefined}
				{pickupBar}
			>
				{#snippet strip({ tickWidth, width, labelWidth })}
					<ValveStrip
						notes={drawing.notes}
						horn={CORNET}
						shift={arrangement.transpose}
						spelling={arranger.melodyKey.spelling}
						bars={drawing.score.bars}
						{tickWidth}
						{width}
						{labelWidth}
						onSelect={(note) => sound(note.midi)}
					/>
				{/snippet}
			</BarsView>
			<p class="mt-2 text-sm text-ink-soft">
				Each note as the band hears it, and the valves to press on a B♭ cornet to play it at that
				pitch (filled = down). The open notes need the right lip: a higher note on the same valves
				is a tighter buzz.
			</p>
		{:else}
			<RollToolbar {drawing} />
			<PianoRoll
				score={drawing.score}
				notes={drawing.notes}
				chordsUnder={drawing.chordsUnder}
				chordName={arrangement.chordName}
				spelling={arranger.melodyKey.spelling}
				tonic={arranger.melodyKey.tonic}
				usualRange={drawing.usualRange}
				playable={drawing.playable}
				end={drawing.end}
				gridStep={drawing.gridStep}
				drawLength={drawing.drawLength}
				readOnly={drawing.readOnly}
				bind:selected={drawing.selected}
				colour={voiceColour(drawing.current?.id ?? '', arranger.melody.generated)}
				others={drawing.others}
				options={drawing.options}
				{playing}
				playhead={() => drawing.tickAt(timeNow())}
				onCommit={commit}
				onSound={sound}
				onSeek={clock?.seek ? seek : undefined}
				{zoom}
				lane={clock ? undefined : { name: 'Tempo', draw: tempoLane }}
				{pickupBar}
				locks={drawing.isHarmonyPart ? { kept: drawing.kept, onToggle: toggleLock } : null}
			/>
			{#snippet tempoLane(
				/** @type {{ width: number, height: number, tickWidth: number }} */ {
					width,
					height,
					tickWidth
				}
			)}
				<TempoLane
					points={arrangement.tempoCurve}
					bpm={arrangement.bpm}
					{width}
					{height}
					step={drawing.gridStep / TICKS_PER_QUARTER}
					xAt={(quarters) => {
						const ticks = drawing.tickAt(quarters);
						return ticks === null ? null : ticks * tickWidth;
					}}
					quartersAt={(x) => drawing.timeAt(snapDown(x / tickWidth, drawing.gridStep))}
					onChange={changeTempoCurve}
				/>
			{/snippet}
			{#if drawing.problem}
				<p class="mt-2 text-sm text-ink-soft">{drawing.problem}</p>
			{:else}
				{#if drawing.isHarmonyPart}{@render generated()}{/if}
				<p class="mt-2 ui-hover-only text-sm text-ink-soft">
					Drag to draw a note. Drag a note to move it, or its right end to change its length.
					Double-click to delete.
				</p>
				<p class="touch-hint mt-2 hidden text-sm text-ink-soft">
					Tap to add a note; a swipe always scrolls. Tap a note to pick it, then drag it, or drag
					its handle to change its length. The buttons step it exactly.
				</p>
				{#if drawing.isBass}
					<BassLineNote notesOutside={drawing.notesOutside} />
				{/if}
			{/if}
		{/if}
		{#snippet generated()}
			<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-soft">
				<p class="min-w-0 flex-1 basis-64">
					This line is written from {leadName} and the chords, and follows them. Change a note and its
					bar is locked, so it stays as you wrote it; the lock at the end of each bar on the ruler locks
					or unlocks it. Or copy the whole line to a lane of its own.
				</p>
				{#if drawing.current}
					<CopyToLaneButton part={drawing.current.id} class="px-3 py-1.5" onCopied={showPart} />
				{/if}
			</div>
		{/snippet}
	{:else}
		<p class="text-sm text-ink-soft">
			Write some chords in the chart first, and the bars to draw a melody on appear here.
		</p>
	{/if}
</div>

<style>
	@media (hover: none) {
		.touch-hint {
			display: block;
		}
	}
</style>
