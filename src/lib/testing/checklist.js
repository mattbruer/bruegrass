/**
 * What a person has to try by hand: things only fingers, ears, eyes and
 * real devices can check. Plain data, read by the Testing page.
 *
 * Each item says what to do and what should happen. To add one, add a line;
 * keep an item's id once it has results (results are kept by id). Mark the
 * ones never tried on a real device yet `fresh`: they're the likeliest to fail.
 *
 * @typedef {{ id: string, text: string, fresh?: boolean }} CheckItem
 * @typedef {{ id: string, title: string, about?: string, items: CheckItem[] }} CheckArea
 */

/** @type {CheckArea[]} */
export const CHECKLIST = [
	{
		id: 'input',
		title: 'Setting your level',
		about: 'Tracks: + Audio to add a lane, then its round record button.',
		items: [
			{
				id: 'arm-opens-mic',
				text: 'Tap a lane’s record button: it lights solid red, the browser asks for the mic (first time), and a meter and Input gain appear under the lane’s name.',
				fresh: true
			},
			{
				id: 'meter-moves',
				text: 'Play or sing: the meter moves with you, the number shows your recent peak, and it settles back when you stop.',
				fresh: true
			},
			{
				id: 'meter-aim',
				text: 'Play your loudest and set the gain (or the interface’s knob) so the peaks land in the shaded part. Is that a good recording level by ear?',
				fresh: true
			},
			{
				id: 'meter-clip',
				text: 'Clap or play very loud right at the mic: the end of the bar and the number go red and stay red until you tap the meter.',
				fresh: true
			},
			{
				id: 'gain-ipad-mic',
				text: 'iPad or iPhone, built-in mic: how much Input gain does it need to reach the shaded part from where you’d sit? Record a take: is it clean, or full of hiss?',
				fresh: true
			},
			{
				id: 'gain-remembered',
				text: 'Close the mic (tap the record button again), reload the page, arm again: the gain is where you left it.',
				fresh: true
			},
			{
				id: 'gain-in-take',
				text: 'Record a take with the gain up: the take plays back at that level (louder than with the gain at 0).',
				fresh: true
			},
			{
				id: 'mixer-shows-input',
				text: 'With a lane armed, open the mixer: that lane’s strip is there and its meter shows the mic, even while the band is stopped.',
				fresh: true
			},
			{
				id: 'mic-closes',
				text: 'The mic light (the browser’s or the phone’s) goes off when you: tap the record button again, leave Tracks, open another song, switch to another app.',
				fresh: true
			},
			{
				id: 'interface',
				text: 'Mac with an audio interface: the meter follows the interface’s gain knob, and a take sounds as it did in Logic.'
			}
		]
	},
	{
		id: 'record',
		title: 'Recording along',
		about: 'Tracks: Record records on the armed lane.',
		items: [
			{
				id: 'count-in',
				text: 'Record: the count-in clicks (1 or 2 bars, as chosen beside Record), then the band plays the song once and stops by itself.'
			},
			{
				id: 'stop-early',
				text: 'Press Record (or Play) again partway through: it stops and the take so far is kept.'
			},
			{
				id: 'in-time',
				text: 'Play a take back with the band: is it in time? If it’s off, how far (a hair, a 16th, more)? Do Earlier / Later in the lane’s ⋯ menu fix it?'
			},
			{
				id: 'unarmed-record',
				text: 'Without arming, press Record: it still records on the lane, the meter shows while you record, and the mic closes after.',
				fresh: true
			},
			{
				id: 'armed-stays-open',
				text: 'Armed, record two takes in a row: the mic stays open between them, and both are kept (the newest plays).',
				fresh: true
			},
			{
				id: 'take-list',
				text: 'The lane’s ⋯ menu lists the takes: Use another, Download it as a WAV, Delete one.'
			},
			{
				id: 'switch-apps',
				text: 'iPhone/iPad: switch apps while recording, come back: the take so far is saved, nothing is stuck recording.',
				fresh: true
			},
			{
				id: 'bluetooth',
				text: 'With AirPods connected: the app warns about Bluetooth. Is the warning clear?'
			},
			{
				id: 'playback-volume',
				text: 'iPhone/iPad: with the mic open, is the band’s playback quieter or coming out of the earpiece instead of the speaker?',
				fresh: true
			},
			{
				id: 'tempo-follow',
				text: 'Record a take, then slow the tempo: the take slows with the band, its pitch the same, still in time.'
			},
			{
				id: 'key-follow',
				text: 'Record a take, then change the key or capo: does the take follow (and sound OK)?'
			}
		]
	},
	{
		id: 'clips',
		title: 'Editing takes',
		about: 'Tracks: tap a clip on an audio lane.',
		items: [
			{
				id: 'pick-clip',
				text: 'Tap a clip: it’s picked and its tools show (◂ Take n ▸, Split, Level, Delete, Done).'
			},
			{
				id: 'split-trim',
				text: 'Split at the playhead, trim an edge, move a clip: it plays as you see it, no clicks at the joins.'
			},
			{
				id: 'comp',
				text: 'Comp: on one part of the lane, switch to another take with ◂ ▸. The rest keeps the first take.'
			},
			{ id: 'level', text: 'Level and Even it out: louder and quieter as expected.' },
			{
				id: 'undo',
				text: 'Undo and Redo each edit: it says what it undid, and puts it back exactly.'
			},
			{
				id: 'touch-edit',
				text: 'iPhone: all of the above with fingers. Anything too small to hit, or does the page scroll when you meant to drag?'
			}
		]
	},
	{
		id: 'video',
		title: 'A/V lanes (video)',
		about:
			'Tracks: + A/V. The video shows under the tracks once you open it, and on the Video page.',
		items: [
			{
				id: 'arm-camera',
				text: 'Arm an A/V lane: the camera opens and its tile shows you (mirrored) before you record.',
				fresh: true
			},
			{
				id: 'film-saved',
				text: 'Record a take: it saves (no “couldn’t be saved” message) and the film shows in its tile.',
				fresh: true
			},
			{
				id: 'film-plays-through',
				text: 'Play the song: the film plays all the way through, without stopping or freezing partway. Note where it stops if it does.',
				fresh: true
			},
			{
				id: 'film-in-sync',
				text: 'Does the picture match the sound (a strum seen when it’s heard)? If not, does Picture earlier / later fix it, and by how many taps?',
				fresh: true
			},
			{
				id: 'film-sound-level',
				text: 'Is an A/V take’s sound as loud as an audio lane’s take, at the same gain?',
				fresh: true
			},
			{
				id: 'film-slow',
				text: 'Slow the tempo: the film slows too, smoothly, still in sync.',
				fresh: true
			},
			{
				id: 'tiles',
				text: 'Two or more A/V lanes: the tiles fill the frame, the layout picker changes them, and you can drag and pinch a film to frame it.',
				fresh: true
			},
			{
				id: 'rotate',
				text: 'Turn the phone while filming: the take still records and plays.',
				fresh: true
			}
		]
	},
	{
		id: 'share',
		title: 'Sharing a song',
		about: 'Export → Share with a bandmate.',
		items: [
			{
				id: 'link',
				text: 'Send a link to another device: it opens the song there (without takes).'
			},
			{
				id: 'file',
				text: 'Share a song file with takes, AirDrop it, open it on the other device: the takes play there, in time.',
				fresh: true
			},
			{
				id: 'update-copy',
				text: 'Receive a newer version of a song you already have: Update my copy keeps your own takes.'
			},
			{
				id: 'av-shared',
				text: 'Share a song with an A/V take: the other device plays its sound (films don’t travel yet).'
			}
		]
	},
	{
		id: 'tracks',
		title: 'Tracks and the band',
		items: [
			{ id: 'play', text: 'Play, Stop, back to the start, tap the ruler to play from a bar.' },
			{ id: 'cycle', text: 'Drag across the cycle strip: those bars play round and round.' },
			{ id: 'tempo-lane', text: 'Draw a ritard on the tempo lane: the band slows there.' },
			{ id: 'mute-solo', text: 'Mute, solo and the volume on each lane do what they say.' },
			{
				id: 'lanes',
				text: 'Add an instrument lane, rename lanes, drag one up or down by its grip.'
			},
			{
				id: 'guitar-editor',
				text: 'Open the guitar’s or mandolin’s lane: change a chord’s strum, save it as a pattern, paste it elsewhere.'
			}
		]
	},
	{
		id: 'arranger',
		title: 'The arranger',
		items: [
			{ id: 'chart', text: 'Type a chart (sections, bars, chords): the band plays it.' },
			{ id: 'key', text: 'Change the key and the capo: chords and the band follow.' },
			{
				id: 'roll',
				text: 'Piano roll: add, move and lengthen notes, by mouse and by finger.'
			},
			{
				id: 'chord-tutor',
				text: 'Tap a chord on the scrolling strip: the lesson makes sense, ▶ Hear it plays the scale.'
			},
			{ id: 'lyrics', text: 'Words under the melody and the lyric chart print and read well.' },
			{
				id: 'autosave',
				text: 'Make a change, close the tab (or swipe the app away on the iPhone), open it again: the change is there.'
			}
		]
	},
	{
		id: 'other-pages',
		title: 'Other pages',
		items: [
			{
				id: 'transcribe',
				text: 'Transcribe: open a recording, its bars are found, the band plays along with it.'
			},
			{
				id: 'slow-down',
				text: 'The slow-down player: slower without changing pitch, and sounds clean.'
			},
			{ id: 'metronome', text: 'Metronome: steady, the right tempo, audible on the phone.' },
			{ id: 'tuner', text: 'Tuner: finds the note and the cents on a real instrument.' },
			{ id: 'storage', text: 'Storage page: shows what’s kept, and deleting works.' }
		]
	},
	{
		id: 'devices',
		title: 'Phone and computer',
		items: [
			{
				id: 'silent-switch',
				text: 'iPhone with the silent switch on: the band still plays out loud.'
			},
			{
				id: 'speaker-icon',
				text: 'Safari: the tab’s speaker icon goes away a few seconds after the sound stops.'
			},
			{
				id: 'fits-phone',
				text: 'Every page fits the phone’s width: nothing is cut off or needs scrolling sideways (except the tracks).'
			},
			{
				id: 'landscape',
				text: 'Phone on its side: the pages still work.'
			},
			{
				id: 'contrast',
				text: 'Light and dark appearance: everything readable, nothing tone-on-tone.'
			},
			{
				id: 'crackles',
				text: 'Any crackles, dropouts or glitches in the sound, on any device? Say when and where.'
			}
		]
	}
];
