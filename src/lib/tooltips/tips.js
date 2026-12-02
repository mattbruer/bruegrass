/**
 * Every tooltip's wording, in one place, grouped by where it appears.
 * Edit the words here; components only point at them (use:tooltip={TIPS.…}).
 *
 * Style: one or two short, plain sentences saying what the control does
 * (and why you'd use it), not how it's built. Lists keyed by id (EQ bands,
 * reverb controls, chord displays, visualiser views) follow the ids in the
 * code that defines them.
 */

export const TIPS = Object.freeze({
	app: {
		home: 'Back to the song list.',
		pages: {
			'/': 'Your recorded songs: play one, or play them all.',
			'/arranger': 'Write a chord chart and hear a bluegrass band play it.',
			'/arranger/transcribe':
				'Write a song down from a recording: its bars are found for you, then you write the chords and parts on them.',
			'/metronome': 'A metronome: just a click, at any tempo.'
		},
		settings: 'Settings: tips, the music keypad, the bass line, colours and shape.',
		storage: 'What the app keeps on this device: see it, and delete what you don’t want.'
	},

	storage: {
		look: 'Show what’s stored in it.',
		deleteOne: 'Delete this from the browser, for good.',
		deleteAll: 'Delete everything the app keeps in this browser, for good.',
		protect: 'Ask the browser not to clear the app’s data when the device runs low on space.'
	},

	transcribe: {
		sounds: {
			crisp: 'Keeps fast picking sharp and separate. Held notes and bass can get a little grainy.',
			balanced: 'A middle ground that suits most songs.',
			smooth: 'Keeps held notes and bass smooth. Fast notes blur a little.'
		}
	},

	todo: {
		open: 'Your todo list for the app (only shown while developing on this machine).',
		add: 'Add this idea to your list. It’s saved to todo.json, where Claude can see it.',
		done: 'Mark this done.',
		undone: 'Mark this not done yet.',
		adopt: 'Move this suggestion to your list: you want it.',
		remove: 'Delete this from the list.'
	},

	sampler: {
		open: 'Record instrument samples for the band (only shown while developing on this computer).',
		input: 'The audio interface or microphone to record from. This computer remembers your choice.',
		turnOn:
			'Start listening to the input, so you can see its levels. The browser asks the first time.',
		turnOff: 'Stop listening and let go of the input.',
		meter:
			'How loud each input is. Aim for your hardest hits to peak around -6 dB. Click to clear the red clip light.',
		record: 'Record a test take (R). Press again to stop.',
		play: 'Listen to the take (Space). With two mics, one plays on each side.',
		download: 'Save the take as a 24-bit WAV file, to check it in Logic.',
		newSession:
			'Start recording a new sample set. It’s saved on this computer as you go, so you can stop and come back.',
		continueSession: 'Carry on with this session, at the first thing still to record.',
		deleteSession: 'Delete this session and all its recordings from this computer, for good.',
		recordingList:
			'Everything this session asks you to record, counted up: every note, how many takes, and the total.',
		closeSession: 'Go back to the session list. Everything is already saved.',
		recordTarget:
			'Record this target (R), and press again to stop. Play it as many times as you like: each hit is found, checked, and saved straight away.',
		playSample: 'Listen to the sample as it will be cut (Space).',
		keep: 'Keep this take and go on to the next thing to record (K).',
		discard: 'Throw away this new take (X). To redo it, just record again.',
		previous: 'The previous target (←).',
		next: 'The next target (→).',
		chooseHit:
			'Keep this hit as one of the note’s takes. Keep (K) cuts the ticked hits out and throws the rest of the recording away.',
		playHit: 'Listen to this hit as it would be cut.',
		gridCell: 'Go to the first take still to record here. The bar fills as takes are kept.',
		exportSamples:
			'Download every kept sample as a WAV, cut and faded, with a manifest listing them, in one zip.',
		saveAllToProject:
			'Write every kept take into the project folder again, and remove any no longer on the list. Kept takes are saved there by themselves; use this to catch up.',
		includeRaw: 'Also put the uncut takes in the zip, to reprocess later. Makes it much bigger.'
	},

	songs: {
		playAll: 'Play every song in the list, one after another.',
		song: 'Play this song.'
	},

	song: {
		new: 'Start a new song: name it and choose its key and time. The song open now is already saved.',
		newTitle: 'What the song is called. You can rename it later.',
		newKey: 'The key the song is in, as it sounds with no capo. Its chord goes in bar 1.',
		newMode:
			'Major, minor, or a mode: Dorian and Mixolydian for many fiddle tunes, Lydian and Phrygian for their colours.',
		newTime: 'How many beats in a bar. You can change it for any bar later.',
		newStart: 'Start the song: its first chord, then empty bars to write chords over.',
		examples:
			'Start a new song from an example, or from a recording you write down in Transcribe. The song open now is already saved.',
		open: 'Open one of your saved songs.',
		rename: 'Give this song a name of your own. Songs save themselves as you work.',
		openSaved: 'Open this song.',
		openFile: 'Open a song file someone sent you from this app.',
		deleteSaved: 'Delete this song for good.'
	},

	recording: {
		countIn:
			'How many bars of clicks before the song starts (before the pickup bar, if the tune has one).',
		use: 'Play this take on its lane. The other takes on the lane are kept, but not played.',
		earlier: 'Move the take a little earlier, if it sounds behind the band.',
		later: 'Move the take a little later, if it sounds ahead of the band.',
		download:
			'Save this take as a WAV file to send to someone. It starts one bar before bar 1, so it lines up when they add it to the same song.',
		delete: 'Delete this take for good.',
		addFile:
			'Add a take from a WAV file someone sent you (one made with Download here), onto this lane.'
	},
	metronome: {
		startStop: 'Start or stop the click. Space does the same.'
	},
	player: {
		play: 'Play the arrangement from the start (round and round while Loop is on). Changes you make while it plays are picked up.',
		stop: 'Stop playing. With Loop off, Play carries on from here.',
		toStart: 'Back to the start: the next Play begins at the top (or the first bar you chose).',
		metronome:
			'Click along with the band: tap to have the click play with the song when you press Play (it follows the song’s bars). Tap again to turn it off.',
		metronomeSound: 'The sound of the click: woodblock, cowbell, beep or tick.',
		metronomeLevel: 'How loud the click is.',
		swing:
			'How long-short the eighth notes are: straight at the left, a triplet feel at 66%, dotted at 75%. Tap the number for straight again.',
		tempoMore: 'Swing, and the click’s sound and level.',
		slower: 'Slower. Hold it down to keep going.',
		faster: 'Faster. Hold it down to keep going.',
		tempoNumber: 'The speed, in beats per minute. Tap to type a number.',
		capo: 'Where the guitar’s capo sits. The song sounds the same: the guitar’s chords change to the shapes you play with it.',
		key: 'Move the whole song to another key. Every part follows it, and the guitar starts again with no capo.',
		mixer: 'Open the mixer: levels, pan, EQ, reverb and loudness for each instrument.',
		edit: 'Open the editor to write the chords and the melody. The chart changes as you type.',
		export: 'Download the song: the full mix or stems as WAV files, or a MIDI file.',
		musicView: {
			chords: 'Show the chords scrolling past as the band plays.',
			roll: 'Show the tune on a piano roll, to draw and change its notes.',
			sheet: 'Show the tune as sheet music, with the chords over it.'
		},
		loopSwitch:
			'Loop on: the song (or the part you chose) goes round and round. Off: it plays once and stops, for an ending.',
		loopSection: 'Choose which part of the song plays.',
		loopFrom: 'The first bar of the loop.',
		loopTo: 'The last bar of the loop.',
		loopEverything: 'Go back to looping the whole arrangement.',
		chordDisplay: {
			shapes: 'Show chords as the guitar shapes you play (the key, less the capo).',
			concert: 'Show chords as they actually sound.',
			roman:
				'Show what each chord does, the way a jazz school analyses it: V7/V for a chord leading to the V, subV7 for a tritone sub.',
			nashville: 'Show chords as Nashville numbers (1, 4, 5), the same in any key.'
		},
		editChord: 'Change this chord. Learn about it from inside the box.',
		editSpot: 'Put a chord here: tap to see the chords that fit the melody.'
	},

	cycle: {
		sections: 'Change the cycle a bar at a time, or play one of the song’s sections over and over.',
		section:
			'Cycle this section, and turn the cycle on. Tap the section beside the ones cycled to add it, or an end one to take it away.',
		strip:
			'Drag across to play that stretch over and over (the cycle). Drag its ends to change it, its middle to move it. Click it to turn it on or off.',
		start: {
			earlier: 'Start the cycle a bar earlier.',
			later: 'Start the cycle a bar later.'
		},
		end: {
			earlier: 'End the cycle a bar earlier.',
			later: 'End the cycle a bar later.'
		},
		move: {
			earlier: 'Move the whole cycle a bar earlier.',
			later: 'Move the whole cycle a bar later.'
		}
	},

	partPane: {
		views: {
			roll: 'Write and edit the picked part as notes on a grid.',
			sheet: 'See what you’ve written as a score.',
			tab: 'The picked part as TAB, for guitar, mandolin or banjo: pick a number to change its fret or string.',
			whistle: 'The picked part as tin whistle fingerings: which holes to cover for each note.',
			cornet: 'The picked part as B♭ cornet fingerings, at the band’s pitch.'
		},
		close: 'Close the editor (or go Back).'
	},

	voicingEditor: {
		before: 'The chord before, and how it’s played.',
		after: 'The chord after, and how it’s played.'
	},

	chordDiagram: {
		openOrMute: 'Tap to play this string open, or to mute it.'
	},

	guitarEditor: {
		beats: {
			boom: 'A boom: the one low note picked on this beat. Tap to choose its string, or make it a note of your own.',
			chuck:
				'A chuck: the strings strummed on this beat. Tap to choose them, or make it a note of your own.',
			strum:
				'A strum of yours on this beat. Tap to choose its strings and how it ends, or give the beat back to the band.',
			note: 'Your own note on this beat, part of a run. Tap to change it, or give the beat back to the band.'
		},
		kinds: {
			boom: 'The band’s boom on this beat.',
			chuck: 'The band’s chuck on this beat.',
			strum: 'Strum here, with strings and an ending you choose.',
			note: 'Play one note of your own here instead: a run between chords.'
		},
		strumEnds: {
			chuck: 'A plain strum: it rings until the next note on its strings, like a chuck.',
			ring: 'Held (~): strummed once and left to ring. The guitar plays nothing more until the next chord.',
			choke:
				'Choked (!): strummed once and muted a beat later. The guitar plays nothing more until the next chord.'
		},
		accent: 'Accent this beat: play it a little louder (>).',
		hammerOn:
			'Hammer-on: a lower fret sounds with this beat, then halfway through your finger lands on a higher fret of the same string, with no new pick. Click again to remove it.',
		pullOff:
			'Pull-off: a higher fret sounds with this beat, then halfway through your finger pulls off, so the lower fret sounds with no new pick. Click again to remove it.',
		slurString: 'Hammer or pull off on this string, using its fret in the shape as the higher one.',
		slurGrace:
			'Play it as a grace note: the second note comes straight after a quick cut, not on the "and" of the beat.',
		slurLow: 'The lower of the two frets: open, or a fret below the higher one.',
		copy: 'Copy how you changed this chord, to paste onto another.',
		copyBars:
			'Copy several chords in a row: this one is the first, then tap the last chord in the lane.',
		copyBarsDone: 'Copy these chords, to paste from another chord on.',
		copyBarsCancel: 'Leave without copying.',
		paste:
			'Paste what you copied, from this chord on. On the same chord you get everything; on a different chord you get only the strumming (chucks, accents, runs), and its fingering stays.',
		patterns: 'Your patterns, for every song: use one here, or save this chord as one.',
		usePattern: 'Play this chord this way (the right hand only, if it was made on another chord).',
		deletePattern: 'Delete this pattern from every song.',
		savePattern: 'Keep how you changed this chord as a pattern, to use in any song.',
		noteString: 'Play the note on this string.',
		writeFill:
			'Write a fill for this chord: your notes play from this chord’s bar, for 1 to 4 bars, in place of the band’s strum.',
		fillBars:
			'How many bars the fill lasts, from this chord’s bar. It can run over the next chords.',
		endFill: 'The band strums this chord again. The fill you wrote is forgotten.',
		fillRoll: 'Draw the notes of the fill. Only the fill’s own bars are shown.',
		fretDown: 'The note a fret lower.',
		fretUp: 'The note a fret higher.',
		boomString: 'Boom on this string: its note in the shape.',
		chuckString: 'Strum this string on this chuck, or leave it out.',
		frets:
			'The shape’s frets, low E to high e, x for a muted string: 3,2,0,0,3,3. The diagram follows as you type.',
		bands: 'Forget your changes to this chord: the band plays it its own way again.'
	},

	chopEditor: {
		frets:
			'The chop’s frets, G course to E course, x for a muted course: 5,3,2,x. The diagram follows as you type.',
		bands: 'Forget your chop here: the band picks its own again.'
	},

	chordLane: {
		bar: 'Tap to type this bar’s chords: a box on each beat a chord can change on (1 and 3 in 4/4), the chord where it changes.',
		addBar:
			'Make the song a bar longer: a bar of N.C. (the band rests) on the end. Tap it after to type its chords. Undo takes it away.'
	},

	chordEdit: {
		name: 'The chord as the chart writes it. Change it, then tap Change.',
		save: 'Write the new chord into the chart. Its own reading is cleared.',
		learn: 'Open the chord tutor on this chord: what to play over it, and what it does.',
		strongBeats: {
			chordNotes: 'Bluegrass: a melody note on a strong beat must be one of the chord’s own notes.',
			sweet:
				'Also allow the sweet colour notes on strong beats: the 6th or 9th over a major chord, the 9th, 11th or ♭7 over a minor one.',
			any: 'Allow any colour note (tension) on strong beats, as jazz does.'
		},
		spotName: 'The chord to put here. Type one, or pick one that fits the melody below.',
		put: 'Write this chord into the chart from this beat to the bar’s next chord.',
		fits: 'This chord fits the melody here. Tap to put it in the box and see why; Change uses it.',
		jazzier:
			'Chords with more colour (sixths, sevenths, sus, ninths) that also fit the melody here.'
	},

	chordTutor: {
		hearScale: 'Play the scale that fits this chord, from its root up.'
	},

	chordFunction: {
		workedOut: 'The reading worked out from where the chord goes.',
		option: 'Another way to read this chord. Tap to use it.',
		useTyped: 'Use your own reading for this chord.',
		reset: 'Forget your reading and go back to the worked-out one.'
	},

	editor: {
		help: 'How to write an arrangement: bars, chords, sections, repeats and time signatures.',
		close: 'Close the editor. Your changes stay.',
		tabs: {
			chords: 'Write the arrangement: sections, bars and chords.',
			melody: 'Write the tune in ABC notation, drawn as sheet music under the chart.'
		},
		ways: {
			text: 'Type the chart as text: the quickest way once you know how it’s written.',
			buttons: 'Build the chart with buttons: tap a bar, then tap its chord. Nothing to get wrong.'
		}
	},

	builder: {
		bar: 'Tap to change this bar: its chord, time and words.',
		newBar: 'Add a bar here: tap it, then tap its chord.',
		undo: 'Undo the last change.',
		sectionName: 'The part’s name, as the chart shows it: Verse, Chorus, Banjo break.',
		sectionMenu: 'Move, copy, repeat or delete this part.',
		addSection: 'Add a new part at the end of the song.',
		moveUp: 'Move this part earlier in the song.',
		moveDown: 'Move this part later in the song.',
		duplicate: 'Add a copy of this part after it, to change.',
		repeatOf: 'Make this part play another one again, so changing that one changes both.',
		ownCopy: 'Give this part its own copy of the bars it repeats, to change on their own.',
		deleteSection: 'Delete this part. Parts that repeat it keep its bars.',
		tabs: {
			chord: 'Choose the bar’s chords.',
			bar: 'Add, copy or delete the bar, hold the chord before, or change its time.',
			words: 'The words sung in this bar.'
		},
		slot: 'One of the bar’s chords: tap it, then a chord to change it. The bar’s beats are shared between them.',
		addSlot: 'Split the bar: add a second chord, sharing its beats.',
		removeSlot: 'Take this chord out of the bar.',
		keyChord: 'Put this chord in the bar, then go on to the next bar.',
		moreChords: 'Any chord: choose a root, then its kind.',
		root: 'The chord’s root note.',
		accidental: 'Sharp or flat root.',
		quality: 'The kind of chord: tap to put it in the bar.',
		noChord: 'The band stops for this bar (N.C., no chord).',
		hold: 'Leave the bar empty: the chord before it carries on.',
		insertBefore: 'Add a bar before this one, with the same chord.',
		copyBar: 'Add a copy of this bar after it.',
		deleteBar: 'Delete this bar (its words go too).',
		previous: 'The bar before.',
		next: 'The bar after.',
		time: 'The time signature of this bar.',
		timeScope: {
			bar: 'Change only this bar (a crooked bar with beats missing or extra).',
			on: 'Change this bar and every bar after it, until another change.'
		},
		words: 'The words sung in this bar. Enter goes to the next bar.',
		pickup: 'Words sung before the part’s first bar (a pickup).',
		lineStart: 'Start a new line of words at this bar, on the lyric chart.'
	},

	chart: {
		open: 'The song as a chart for the band: chords and words with barlines, on paper you can print.',
		back: 'Back to the arranger. The song and the band come with you.',
		smaller: 'Smaller text on the chart.',
		larger: 'Larger text on the chart.',
		fit: 'Let the chart pick the largest text that fits the song on one page.'
	},

	tuner: {
		open: 'A tuner: play a string and tune it until the line runs down the green middle.',
		looks: {
			trace:
				'The last few seconds of pitch as a glowing line: green in tune, amber close, red far.',
			meter: 'A needle over ±50 cents, with a strobe band that stands still when you’re in tune.'
		}
	},
	transcription: {
		pickupBar:
			'This bar is only the notes before the song’s first downbeat. The bars are then counted from the next one, which becomes bar 1, as in Logic. Name the first section on that bar and say how many beats its tune starts early.',
		sectionPickup:
			'Where this section’s tune starts: on the bar, or a beat or more before it, when the singer comes in early (“I was…”). Only the tune: the chords stay on the bar.',
		changeReference: 'Work out a different recording.',
		markHere:
			'Put a marker where the playhead is (on the nearest bar line), and type the part’s name.',
		sectionEnd:
			'The section before ends at the start of this bar, and this bar starts no new one: put it after a part you want on its own, like a mando break.',
		send: 'Take the sections you named to Tracks: one part to practise, or several to build an arrangement from.',
		song: 'Pick a recording to transcribe. It becomes the open song’s recording.',
		file: 'Open a recording from this device: an MP3, WAV or any song file.',
		backToArranger: 'Go back to the song you came from, on Tracks.',
		edit: 'Open the editor: the chart as text (sections, bars, chords) and the tune as ABC. The grid changes as you type.',
		startSong:
			'A new song on this recording’s bars, at its tempo, to write the chords and tune on.',
		play: 'Play or pause the recording (Space).',
		startOver: 'Back to the start of the song (Home).',
		barBack: 'Back to the start of this bar, or the one before if it’s only just started (comma).',
		barForward: 'On to the start of the next bar (full stop).',
		barHere:
			'The bar the playhead is at: name a section starting here (a marker, like “Verse”), end one, change how many beats it has, or cycle it. Clicking a bar’s number above does the same for that bar.',
		marker:
			'The name of the section starting at this bar. It becomes a section of the chart. Clear it to take the marker away.',
		speed: 'How fast the recording plays: lower is slower. The pitch stays the same.',
		resetSpeed: 'Back to the recording’s own speed.',
		tuneDown:
			'Lower the recording a cent, for a band that tuned sharp. Play it with a chord in the band and nudge until they sound in tune.',
		tuneUp: 'Raise the recording a cent, for a band that tuned flat.',
		tuneReset: 'How far the recording’s pitch is moved, in cents. Tap for as recorded.',
		findTuning:
			'Measure how far the band is from A = 440 and tune the recording back by that much. Between two notes it goes the way that lands in a key string bands play in (G, not A♭). Then nudge by ear if it needs it.',
		tuneOtherWay:
			'Tune it the other way instead: to the note on the other side, a semitone away. Choose the one the band sounds in tune with. The chords are guessed again to match.',
		countAlong:
			'Click on every beat as the recording plays, higher on each ONE, so you can hear if the bars fit.',
		key: 'The song’s key: the tune’s notes are spelled in it. Needed before you send it to Tracks.',
		time: 'How the song is counted. It lays the bars out on the ruler; a bar here and there with more or fewer beats is fixed in its own menu.',
		slideReference:
			'Drag the recording along the ruler, a beat at a time, until its ONE sits on a bar line. A pickup goes in bar 1, with the first ONE on bar 2. ⌘Z undoes.',
		trimStart:
			'Drag to trim the start: an intro, a false start or talking you don’t want is never played.',
		trimEnd: 'Drag to trim the end: the song stops there, and no bars are written past it.',
		more: 'The recording’s menu: its tuning (how far from A = 440), fixes for the whole song’s beats (counting faster or slower, finding them again) and how the slowed-down sound is made.',
		doubleBeats: 'For when the count is half the song’s speed: a beat between every two.',
		halveBeats: 'For when the count is twice the song’s speed: every other beat.',
		findAgain:
			'Find the beats again from the recording. Bar 1 stays where it is; your fixes to the beats are forgotten (⌘Z brings them back).',
		ruler:
			'Click anywhere to play from there. Click a bar’s number for its menu: a marker, its beats (a short or long bar), and Cycle.',
		beatDot:
			'A beat. If its hit sits off the line below, drag the dot onto the hit; it snaps. Tap it for more.',
		undoBeats: 'Put the beats back as they were before your last change to them (⌘Z).',
		doneFixingBeats: 'Hide the beats again, so they can’t move by accident.',
		referenceLane:
			'The reference recording, fitted to the bars. Tap to play from there. Drag its top strip to slide it, its ends to trim it.',
		waveformColour:
			"The waveform's colour. It's the same choice as Settings → Appearance → Waveform.",
		partLane: 'Edit this part in the piano roll below. A click anywhere on its lane picks it too.',
		bandLane:
			'The band (guitar, mandolin, bass) plays these chords along with the recording. Tap a bar to type its chords, or its name to write the whole chart as text below. Each instrument’s own level is in the mixer.',
		bandStyle:
			'The style the band plays: Bluegrass or Celtic. It changes how the guitar, mandolin and bass play your chords.',
		bandMenu: 'Guess the chords from the recording, or clear the guesses.',
		guessChords:
			'Fill the empty bars with a guess from the recording; chords you typed stay. Then play it with the band and fix what sounds wrong.',
		clearGuesses:
			'Empty the bars that were guessed, to guess again or work them out by ear. Chords you typed, or changed after guessing, stay.',
		addLane:
			'Add another line of the tune to write by ear: the vocal, a mandolin break, a fiddle part. You name it first. It has its own instrument and level, and goes to the arranger with the rest.',
		laneMenu: 'Name this part, and more.',
		laneName: 'Call this part what it is (Lead vocal, Mandolin break).',
		laneBass:
			'Make this lane the song’s bass line. The lane goes; the bass is written from its notes.',
		laneRemove: 'Take this lane away, with its notes.',
		bassLane:
			'The bass the band plays. It starts as the band’s own line, written from the chart. Tap it to edit it in the piano roll, or copy a bass line from the recording.',
		useBandsBass: 'Go back to the band’s own bass line, written from the chart. Your edits go.',
		clock: 'Where the playhead is: bar, beat and sixteenth, or the time. Click to switch.',
		laneVolume:
			'How loud this lane plays. Turn the recording down or a part up to hear the part over it. Double-click to put it back.',
		fewerBeats: 'This bar has a beat fewer. The bars after it move along.',
		moreBeats: 'This bar has a beat more. The bars after it move along.',
		loop: 'Play just this bar over and over (L). Drag across the strip at the top for more bars.',
		cycle: 'Turn the cycle on or off (C): play the stretch marked in the strip over and over.',
		snapCycle: 'On: the cycle’s ends snap to 16th notes. Off: drag anywhere for a free cycle.',
		closeMenu: 'Close.',
		barStartsHere:
			'This beat is a ONE: the nearest bar line moves here, and the bars after it move along.',
		addBeat: 'Add a beat the finder missed, halfway after this one.',
		removeBeat: 'Take this beat away: one the finder heard that isn’t there.'
	},

	zoom: {
		across: {
			out: 'Zoom out across: more of the song fits.',
			in: 'Zoom in across: more room for each beat.',
			reset: 'Back to the usual width.'
		},
		down: {
			out: 'Zoom out down: shorter lanes or rows.',
			in: 'Zoom in down: taller lanes or rows.',
			reset: 'Back to the usual height.'
		}
	},

	tracks: {
		open: 'The song as tracks, like a recording studio: each part of the band on its own lane, and audio lanes to record on.',
		back: 'Back to the arranger. The song comes with you.',
		play: 'Play the band from the playhead, with your takes (Space). Press again to stop.',
		record:
			'Record on the lane whose record button is lit: the count-in clicks, then the band plays the song once. Press again (or Play) to finish early.',
		ruler:
			'Click anywhere to play from there. Click a bar’s number for its menu: a section marker, like “Verse”.',
		arm: 'Record on this lane: Record puts the next take here.',
		addLane:
			'Add an audio lane, to record on with the mic: a voice, or a real instrument along with the band. You name it first. Up to four.',
		addInst:
			'Add an instrument lane: a part you write with the piano roll (a fiddle line, a break), played on an instrument you pick. You name it first.',
		grip: 'Drag to move this lane up or down.',
		moveUp: 'Move this lane up one.',
		moveDown: 'Move this lane down one.',
		instRemove: 'Take this lane away, with its notes.',
		cycle:
			'Turn the cycle on or off (C): the band plays the stretch marked in the strip round and round.',
		laneMenu: 'This lane’s name, moving it, and more.',
		laneArrange:
			'Write harmony lines, counter-lines, pads, guide tones and more from this lane, following its notes and the chords.',
		laneName: 'Call this lane what’s on it (Lead vocal, Mandolin break).',
		laneRemove: 'Take this empty lane away.',
		clip: 'Tap to pick this clip and edit it. With a mouse, drag it sideways to line it up with the band.',
		clipPicked:
			'Drag sideways to line it up with the band. Drag an edge to trim it, a top corner’s square to fade in or out.',
		trimStart: 'Drag to trim the start: the sound stays where it is, only less of it plays.',
		trimEnd: 'Drag to trim the end.',
		fadeIn: 'Drag right to fade in slowly, left for no fade.',
		fadeOut: 'Drag left to fade out slowly, right for no fade.',
		takeBefore: 'Play this stretch from the take before: comp the best of each take.',
		takeNext: 'Play this stretch from the next take: comp the best of each take.',
		split: 'Cut the clip in two at the playhead (S). Tap the ruler to move the playhead.',
		splitAtSections:
			'Cut the clip where each section starts, to pick the best take section by section.',
		clipLevel: 'How loud this clip plays.',
		evenOut: 'Turn the clip up (or down) so its loudest moment is just under the top.',
		deleteClip: 'Take this clip away (Delete): the lane is silent there.',
		clipDone: 'Done editing this clip (Esc).',
		tempoLane:
			'How fast the song goes, bar by bar. Tap or click to add a point and drag it up or down to slow down or speed up there, for a ritard at the end. Double-tap a point to remove it.',
		edit: 'Open the editor to write the chords and the melody as text. The lanes change as you type.',
		editPart: 'Edit this part: its piano roll opens under the lanes, and the band keeps playing.',
		virtualLane:
			'Tap a bar to open this part’s piano roll there and pick the bar; tap another to pick the bars between (tap inside to let go). Their tools show under the controls.',
		undo: 'Take back the last edit (⌘Z). It says what and where first, and shows the place on the lanes after.',
		redo: 'Do the edit you took back again (⇧⌘Z).',
		songBars: {
			takeOut:
				'Take these bars out of the whole song: the chart, its words, every part, the guitar and mandolin changes, the tempo lane and your takes. The rest of the song moves up to close the gap.',
			insert:
				'Put as many empty bars in before these, in the whole song: they hold the chord before, the parts rest there, and everything after (takes too) moves later.'
		},
		virtuals: {
			repeat:
				'Play these bars again straight after themselves, over what’s there (R). Press again for another time round.',
			copy: 'Copy these bars’ notes (⌘C), then tap a bar on any part’s lane and Paste.',
			paste: 'Lay the copied notes in from the first picked bar, over what’s there (⌘V).',
			clear: 'Empty these bars (Delete).',
			insert:
				'Put as many empty bars as are picked in before them, and push the rest of this part later. Notes pushed past the end are lost (Undo brings them back).',
			drag: 'Drag these bars along the lane to move them; they snap to the bar lines. Only this part moves: the chords stay. Notes dragged in front of their section become its pickup, sung before it wherever it plays. Tap to let go.',
			done: 'Done with these bars (Esc).',
			playedAgain:
				'The part is written with a repeat, so the band plays these bars more than once: a change here is heard every time.',
			forgetCopy: 'Forget the copied bars.'
		},
		editGeneratedPart:
			'A line written from the lane it hangs under: it follows that lane’s notes and the chords, and takes its name. Open its piano roll to try other notes or lock bars.',
		copyPart:
			'Copy this line to a lane of its own: the copy is all yours, and stays as it is when the chords or the line it came from change.',
		copyPartFull: 'There’s no room for another lane: remove an added lane first.',
		editChops:
			'See the mandolin’s chops: the chord diagram for each chord opens under the lanes, to change.',
		chop: 'Tap to see this chord’s mandolin chop, and change it. (Type chords on the Band lane.)',
		editGuitar:
			'See how the guitar plays each chord: its shape, and what it plays on each beat, to change.',
		guitarChord:
			'Tap to see how the guitar plays this chord (its shape, booms and chucks), and change it. (Type chords on the Band lane.)',
		addVideoLane:
			'Add an A/V lane: it films you with the camera as it records the sound, and its video shows with the others. You name it first.',
		filmed: 'An A/V lane: Record films with the camera as well as recording the sound.'
	},

	video: {
		open: 'Watch the A/V lanes’ videos side by side, as big as the screen allows.',
		show: 'Show or hide the A/V lanes’ videos under the tracks.',
		back: 'Back to the tracks.',
		layout: 'Lay the videos out this way: how many across, and as many rows down as that takes.',
		frame:
			'The finished video’s shape: a Reel (9:16, tall, for Facebook and Instagram Reels), a feed post (4:5) or wide (16:9).',
		camera:
			'The camera A/V lanes film with. On a Mac, a nearby iPhone shows here too (Continuity Camera). Kept on this device.',
		earlier:
			'Show this take’s picture a little earlier, if it looks late against its sound (a camera can lag, an iPhone over Continuity Camera more).',
		later: 'Show this take’s picture a little later, if it looks early against its sound.',
		tile: 'This lane’s video, in time with the band. Tap it to frame it: drag to move, pinch or scroll to zoom.',
		framing:
			'Drag to move the video in its tile; pinch, or scroll on a mouse or trackpad, to zoom. Tap outside it when it looks right.',
		centre: 'Put this video back as it was: centred, zoomed out as far as it fills its tile.'
	},

	fullScreen: {
		open: 'Fill the screen with the chart, for reading on a stand. Tap the sides or use the arrow keys to turn pages.',
		close: 'Leave full screen (or press Esc).',
		play: 'Start or stop the band.'
	},

	paper: {
		print: 'Print the chart, or save it as a PDF.',
		previous: 'The page before.',
		next: 'The next page. On a touch screen you can swipe.'
	},

	export: {
		mix: 'One WAV of the whole song as you hear it, ready to listen to or share.',
		stems: 'One WAV per instrument, in a zip, all lined up, to mix in a DAW like Logic.',
		midi: 'The notes as a MIDI file, a track per instrument, for Logic or another DAW.',
		processed:
			'On: each stem with your levels, pan, EQ and reverb (plus a reverb stem). Off: dry stems.',
		withMix: 'Also put the full mix in the zip.',
		song: 'Send the whole song to a bandmate (or your own other phone or computer) to open in this app.'
	},

	share: {
		link: 'A link with the whole song in it, to paste into a message. Recorded takes don’t fit.',
		file: 'One file with the whole song and its takes. They open it from Open → Open a song file.',
		send: 'Send it: the share sheet on a phone; on a computer, copy the link or save the file.'
	},

	receive: {
		open: 'Save this song among yours and open it.',
		update: 'Replace your copy with what was sent. Takes you recorded on it are kept.',
		keepBoth: 'Save what was sent as a new song, next to yours.'
	},

	melody: {
		tabFret:
			'Where this note is played: the fret, on its string. Pick it, then type a fret to change the note, or ↑ ↓ for another string.',
		tabFretField:
			'The fret this note is played at. Type another to change the note, on the same string.',
		tabStringUp: 'Play this note on the string above, at the fret that gives the same note.',
		tabStringDown: 'Play this note on the string below, at the fret that gives the same note.',
		tabInstrument: 'The instrument this part’s TAB is written for.',
		whistleKey:
			'Which tin whistle you play: the fingerings are for it. Whistles are named for their lowest note; a D whistle also plays tunes in G.',
		tabTuning:
			'How the instrument is tuned. The frets follow the tuning; the notes stay the same. Custom lets you pick each string’s note.',
		tabStringTuning: 'The note this string is tuned to, top line of the TAB first.',
		views: {
			draw: 'Draw the tune and its harmony lines on a grid of notes.',
			tab: 'The picked part as TAB, for guitar, mandolin or banjo: pick a number to change its fret or string.',
			abc: 'The same tune as ABC notation, to read, paste or type.'
		},
		harmonyOptions: {
			styles: {
				stack:
					'The classic bluegrass sound: the next note of the chord up or down from the melody.',
				smooth: 'Moves as little as it can from note to note, staying on notes of the chord.',
				holds:
					'Like the classic sound, but holds its note while the melody passes between chord notes.',
				fewest: 'Stays on one note as long as it still fits the chord: the easiest line to sing.',
				parallel: 'A third or a sixth from the melody all the way, like twin fiddles.',
				passing:
					'Like the classic sound, but the voices move through passing chords under the melody’s quick notes, and hold through suspensions.'
			},
			singers:
				'Hear only this line, the lane it’s written from and the other lines from it (solos them in the mixer). Tap again for the whole band.',
			putBack: 'Go back to the harmony line as it was before you tried any options.'
		},
		voices:
			"Pick which line to change: the melody, a harmony part or the bass. The tune's other lines show faintly behind it.",
		bassFromChart:
			"Throw away your changes to the bass line and go back to the band's own, written from the chart's chords.",
		roll: {
			tempoLane:
				'How fast the song goes, bar by bar. Click to add a point and drag it up or down to slow down or speed up there, for a ritard at the end. Double-click a point to remove it.',
			grids: {
				eighth: 'Notes snap to eighth notes: two to a beat.',
				sixteenth: 'Notes snap to sixteenth notes: four to a beat, for fast fiddle runs.',
				triplet: 'Notes snap to triplets: three to a beat, as in Irish tunes.'
			},
			delete: 'Delete the picked note (or press Delete).',
			lockBar:
				'Lock this bar: it stays as it is when the chords or the line it’s written from change. Changing a note locks its bar for you.',
			unlockBar:
				'Unlock this bar: it’s written again now from the line it comes from and the chords, and follows them from now on.',
			noteBar: {
				earlier: 'Move the picked note a grid step earlier.',
				later: 'Move the picked note a grid step later.',
				lower: 'Move the picked note down a semitone.',
				higher: 'Move the picked note up a semitone.',
				shorter: 'Make the picked note a grid step shorter.',
				longer: 'Make the picked note a grid step longer.',
				delete: 'Delete the picked note.'
			},
			lengthHandle: 'Drag to make the note longer or shorter.',
			octaveUp:
				'Move every note of this part up an octave. The melody takes its harmony lines with it.',
			octaveDown:
				'Move every note of this part down an octave. The melody takes its harmony lines with it.'
		},
		abcLink: 'Learn ABC notation, a simple way to write a tune as text.',
		startFromChart:
			'Write the tune’s header (title, key, time) and a rest for every bar of the chart, with its chords above, ready for notes.',
		pickupLength:
			'Notes sung or played before the first full bar. The tune starts with a short bar this long.',
		arrangementFromChords:
			'Replace the arrangement with one written from the melody’s chord symbols.',
		chordsIntoMelody:
			'Write the arrangement’s chords into the melody, as chord symbols above the notes.',
		wordsIntoMelody:
			'Write the chart’s words under the melody’s notes, bar by bar. Replaces any words the melody had.',
		blues:
			'Every line generated in this song leans bluesy wherever the melody allows: I, IV and V as 7th chords, the key’s blue notes (flat 3rd and 5th) leaning into the chord, a ♯IV°7 on the way from IV home. Where the melody says otherwise, it wins.',
		counter: {
			layouts: {
				'counter-two': 'Two parts: the melody and a counter-line below it, with its own rhythm.',
				'counter-three-top': 'Three parts: the melody on top, two counter-lines below.',
				'counter-three':
					'Three parts: the melody in the middle, a counter-line above and one below.',
				'counter-three-bottom': 'Three parts: the melody at the bottom, two counter-lines above.'
			}
		},
		devices: {
			'guide-tone':
				'One held line of the chords’ 3rds and 7ths (3rds and 5ths on a triad), each reached by the smallest step from the one before.',
			approach:
				'The guide-tone line, with a short note leading into each chord a half step from where it lands.',
			pedal:
				'One low note held under the chords as they move, struck again only where a new part of the song starts.',
			embellish:
				'The lead with short notes added between its notes, each fitting the chord. It plays instead of the plain lead, and the other lines follow it.',
			styles: {
				mixed: 'A little of each, never more than one figure every two beats.',
				passing:
					'Fill leaps of a 3rd or 4th with scale notes, and whole steps with the blues ♭5 (between the 4th and 5th) or the bebop note.',
				approach:
					'Lead into a chord note from a half step below, or the scale step above when coming down.',
				enclosure:
					'Surround a chord note: the scale step above and the half step below, then land.',
				neighbour: 'Decorate a long or repeated note with the scale step above it and back.',
				smooth: 'The smoothest path through the chords’ 3rds and 7ths.',
				chromatic: 'Approach from a half step below when the line rises, above when it falls.',
				tonic: 'The pedal sits on the key’s note.',
				dominant: 'The pedal sits on the key’s 5th: more tension, wants to resolve.'
			}
		},
		pad: {
			layouts: {
				'pad-two':
					'A pad under the melody: two voices holding the chord’s most telling notes (its 3rd and 7th), moving as little as they can.',
				'pad-three': 'A pad of three held voices under the melody, moving as little as they can.',
				'pad-four': 'A pad of four held voices under the melody, moving as little as they can.'
			},
			rhythms: {
				1: 'Each chord held for as long as it lasts.',
				2: 'Short chords on the backbeat: beats 2 and 4 (2 and 3 in waltz time).',
				3: 'Short chords on the offbeats: the “and” of every beat.'
			},
			styles: {
				close: 'Every chord as it is: its 3rd, 7th and 5th, close together.',
				open: 'The same notes spread wider than an octave (the second from the top dropped an octave): fuller and more open, still under the melody.',
				color:
					'The 9th takes the root’s place and the 13th (or 6th) the 5th’s, since the bass and guitar already play those. The 3rd and 7th still define the chord.'
			}
		},
		harmony: {
			tenor: 'Add or remove the line just above the melody: the next note of the chord up.',
			'high-baritone': 'Add or remove a second line above, two chord notes over the melody.',
			baritone: 'Add or remove the line just below the melody: the next note of the chord down.',
			'low-tenor': 'Add or remove a second line below, two chord notes under the melody.',
			roots: 'Add or remove a bass singer’s line: the chord’s root, under the melody.',
			layouts: {
				two: 'Two parts: the melody and a line above it, the usual bluegrass duet.',
				three: 'Three parts: a line above the melody and one below, the bluegrass trio.',
				top: 'The melody on top, with two lines below filling out the chord.'
			}
		},
		sheetView: {
			concert: 'The sheet music as the song sounds, for anyone without a capo.',
			shapes: 'The sheet music in the key of the guitar’s chord shapes, to read with the capo on.'
		}
	},

	mixer: {
		close: 'Close the mixer. Playback carries on.',
		listening:
			'What you’re listening on. Save the EQs for each speaker or pair of headphones, and this device uses them on every song.',
		stripEq: 'Open this strip’s EQ: shape its tone, from deep bass to bright treble.',
		instrument: 'What this part of the tune plays on. Tap to choose another.',
		bassVoice:
			'What the bass plays on: our upright, a recorded upright bass plucked, or a plucked cello.',
		send: 'How much of this instrument goes to the reverb.',
		pan: 'Where this instrument sits, from left to right.',
		mute: 'Silence this strip.',
		solo: 'Hear only the soloed instruments (with their reverb).',
		fader: 'This strip’s level. Tap the number, or double-click the cap, to reset it.',
		meter: 'How loud this strip is right now. Red at the top means it clipped: tap to clear.',
		masterFader: 'The level of the whole mix.',
		reverbFader: 'How loud the reverb is overall.',
		pluginPower: 'Turn the reverb on, or bypass it to hear the mix without it.',
		pluginOpen: 'Open the reverb’s settings.',
		scopeView: {
			waveform: 'Show the sound as a wave.',
			spectrum: 'Show how loud each pitch range is, from bass on the left to treble on the right.',
			stereo:
				'Show how wide the mix is. The number: +1 is mono, 0 is wide, below 0 the sides cancel on a single speaker.'
		}
	},

	eq: {
		on: 'Turn this EQ on or off, to hear the difference.',
		graph: 'The EQ curve. Drag a band’s dot: sideways for pitch, up or down to boost or cut.',
		bandPower: 'Turn this band on or off.',
		bands: {
			lowCut: 'Low Cut: removes rumble and deep bass below its frequency.',
			lowShelf: 'Low Shelf: turns all the bass up or down.',
			bell1: 'Low Mid: boosts or cuts around its frequency. Cut here to clear up muddiness.',
			bell2: 'Mid: boosts or cuts around its frequency. The body and honk of an instrument.',
			bell3:
				'High Mid: boosts or cuts around its frequency. Presence and attack; too much sounds harsh.',
			bell4: 'Presence: boosts or cuts around its frequency. Clarity and pick or string detail.',
			highShelf: 'High Shelf: turns all the treble up or down. Air and sparkle.',
			highCut: 'High Cut: removes hiss and treble above its frequency.'
		},
		frequency: 'The pitch this band works at.',
		gain: 'How much this band boosts (up) or cuts (down).',
		q: 'How wide the band is: low is broad and gentle, high is narrow and precise.',
		slope: 'How steeply the cut falls away: 12 is gentle, 24 is steep.',
		flat: 'Reset every band, so the EQ changes nothing.',
		preset: 'Load a saved EQ onto this strip. Presets from other strips work too.',
		savePreset: 'Save this strip’s EQ as a preset, to use again on any strip.',
		deletePreset: 'Delete this preset.',
		openSetups:
			'Save every strip’s EQ for what you’re listening on, so this device uses it on every song.'
	},

	listening: {
		choose: 'Use this setup on this device, for every song.',
		none: 'Use each song’s own EQ instead of a setup.',
		saveNew: 'Save every strip’s EQ as a new setup, named for what you’re listening on.',
		delete: 'Delete this setup.'
	},

	reverb: {
		on: 'Turn the reverb on or off.',
		resetAll: 'Put every reverb setting back to how it started.',
		controls: {
			decay: 'How long the reverb rings on: a small room is short, a hall is long.',
			preDelay: 'A short gap before the reverb starts, so the notes stay clear in front of it.',
			damping: 'How quickly the reverb’s treble fades: more sounds warmer and darker.',
			width: 'How wide the reverb spreads, from mono to fully stereo.',
			lowCut: 'Takes the bass out of the reverb, so it doesn’t muddy the mix.',
			highCut: 'Takes the top end out of the reverb, for a softer, more natural sound.',
			wet: 'How much reverb comes out of the plugin.',
			dry: 'How much of the original sound passes through the plugin. Usually 0 on an aux, since the instruments are heard directly.'
		}
	},

	loudness: {
		readout:
			'How loud it sounds, in LUFS (how streaming services measure loudness). Now: the last 3 seconds. Song: everything since Play.',
		limiter:
			'How much the limiter is turning down to stop clipping. A flicker is normal; a lot means the gain is too high.',
		gain: 'Raises the whole mix to a listening level. Saved with the song.',
		match:
			'Set the gain so this song plays at streaming loudness (−14 LUFS). Play it for a few seconds first.',
		compare:
			'A fair before-and-after: hear the loudness stage against the original mix, at the same volume.',
		hearA: 'A: through the loudness stage.',
		hearB: 'B: the original mix.'
	},

	settings: {
		preset: 'Use this colour scheme.',
		resetAppearance: 'Go back to the original colours and shape.',
		popOut: 'Settings in a window of its own, beside the app: every change shows straight away.',
		dropShadows:
			'Cards, buttons, menus and bars stand up off the page, and lanes and fields sink into it. Off, the whole app is flat.'
	}
});
