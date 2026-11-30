/**
 * Songs to start from, in the song bar's Examples menu. Each is a whole
 * song (the fields a saved song holds; see $lib/storage/arrangements.js).
 * A new example is one more entry. Write any melody ourselves, from a
 * public-domain tune (never from thesession.org).
 */
import { STARTER_SONG } from './starterSong.js';
import { TEMPO_DEFAULT } from './chart/tempo.js';

/**
 * Keep on the Sunny Side: Ada Blenkhorn's 1899 words, public domain. Two
 * verses and the chorus in G, with the words for the lyric chart. Chords
 * and words only: no melody yet (write one from a checked public-domain
 * source before adding it).
 */
const KEEP_ON_THE_SUNNY_SIDE = Object.freeze({
	arrangement: `
"Verse 1"|G|G|C|G|G|G|D|D|G|G|C|G|D|D|G|G|
There's a |dark and a |trou-bled side of |life, |there's a
|bright and a |sun-ny side |too, |though we
|meet with the |dark-ness and |strife, |the
|sun-ny side we |al-so may |view | |

"Chorus"|G|G|C|G|G|D|D|G|G|C|G|D|D|G|G|G|
Keep on the |sun-ny side, |al-ways on the |sun-ny |side, keep on the
|sun-ny side of |life, |it will |help us ev-ery
|day, it will |bright-en all the |way, if we'll |keep on the
|sun-ny side of |life | | |

"Verse 2" as Verse 1
Though the |storm in its |fu-ry break to-|day, |crush-ing
|hopes that we |cher-ish so |dear, |clouds and
|storm will in |time pass a-|way, |and the
|sun a-gain will |shine bright and |clear | |

"Chorus 2" as Chorus
Keep on the |sun-ny side, |al-ways on the |sun-ny |side, keep on the
|sun-ny side of |life, |it will |help us ev-ery
|day, it will |bright-en all the |way, if we'll |keep on the
|sun-ny side of |life | | |
`,
	abc: '',
	bass: '',
	tempo: TEMPO_DEFAULT,
	capo: 0,
	transpose: 0,
	mix: null
});

/** Boil Them Cabbage Down: a traditional fiddle tune, public domain. Chords only, in 4/4. */
const BOIL_THEM_CABBAGE_DOWN = Object.freeze({
	arrangement: `
"Verse"|G|C|G|D|G|C|G,D|G|
"Break" as Verse
`,
	abc: '',
	bass: '',
	tempo: TEMPO_DEFAULT,
	capo: 0,
	transpose: 0,
	mix: null
});

/** The Lonesome River: a verse in 3/4 with the chorus the same as the verse. Chords only. */
const THE_LONESOME_RIVER = Object.freeze({
	arrangement: `
"Verse"[M:3/4]|G|G|G|G|G|G|G|G7|C|C|C|C|G|G|G|G7|C|C|C|C|G|G|G|G|D|D|D7|D7|G|G|G|G|
"Chorus" as Verse
`,
	abc: '',
	bass: '',
	tempo: TEMPO_DEFAULT,
	capo: 0,
	transpose: 0,
	mix: null
});

/**
 * Oh! Susanna: Stephen Foster's 1848 song, public domain. The first verse
 * and the chorus in G, in 4/4, with a pickup ("I come"). The melody was
 * written for this app from the traditional tune; every bar's chord fits it
 * by the app's own rules (docs/theory/applying-the-theory.md); the chorus
 * holds C under "Oh, Su-san-na", as many arrangements do. The words under
 * the melody come from the chart's (melody/words/abcWithWords.js).
 */
const OH_SUSANNA = Object.freeze({
	arrangement: `
"Verse"|G|G|G|D|G|G|G,D|G|
I come |from Al-a-bam-|a with my ban-|jo on my knee, |I'm go-
|ing to Lou-i-|si-an-a, my |true love for to |see.

"Chorus"|C|C|G|D|G|G|G,D|G|
|Oh, Su-|san-na, |oh don't you cry |for me, for I
|come from Al-a-|bam-a with my |ban-jo on my |knee.
`,
	abc: `X:1
T:Oh! Susanna
C:Stephen Foster (1848)
M:4/4
L:1/4
K:G
G/2A/2|"G"B d d3/2 e/2|d B G3/2 A/2|B B A G|"D"A3 G/2A/2|
w: I come from Al-a-bam-a with my ban-jo on my knee, I'm go-_
"G"B d d3/2 e/2|d B G3/2 A/2|B B "D"A A|"G"G4|
w: ing to Lou-i-si-an-a, my true love for to see.
"C"c2 c2|e2 e2|"G"d d B G|"D"A2 A G/2A/2|
w: Oh, Su-san-na, oh don't you cry for me, for I
"G"B d d3/2 e/2|d B G3/2 A/2|B B "D"A A|"G"G3 z|]
w: come from Al-a-bam-a with my ban-jo on my knee.
`,
	bass: '',
	tempo: TEMPO_DEFAULT,
	capo: 0,
	transpose: 0,
	mix: null
});

/**
 * Blackberry Blossom: a traditional fiddle tune, public domain; the A part
 * as the user wrote it, in G. Hand-written counter-line sketches to compare
 * by ear, for the rules a busy melody needs (docs/theory/applying-the-theory.md §7):
 * P2 a long note and a pickup (the user's pick of the first two, "marginally
 * better, still not great"); P3 busier, a different rhythm each bar
 * (3+3+2 pushes, a run, the chromatic echo, a lean at the high point); P4
 * busier still, entering late, notes tied over the bar, a turn at the high point.
 */
const BLACKBERRY_BLOSSOM_SKETCHES = Object.freeze({
	arrangement: `
"Verse" [M:4/4] [K:G] |G,D|C,G|C,G|A,D7|G,D|C,G|C,G|D,G|
`,
	abc: `X:1
T:Blackberry Blossom
C:Traditional
M:4/4
L:1/8
K:G
V:1
"G"GA BG "D"FG AF |"C"EF GE "G"DB, G,B, |"C"CD EC "G"DB, G,B, |"A"^CD E_D "D7"=D=C A,F, |
"G"GA BG "D"FG AF |"C"EF GE "G"DB, G,B, |"C"CD EC "G"DB, G,B, |"D"A,G, F,A, "G"G,4 |
V:part-2 name="P2"
d6 e2 | g6 z2 | e6 d2 | ^c4 =c4 |
B6 d2 | g6 f2 | e4 d4 | c2 A2 B4 |
V:part-3 name="P3"
g3 a3 f2 | g3 e3 d2 | e4 d c B A | e2 ^c2 d2 =c2 |
B2 d4 f2 | g3 a3 g2 | e2 g2 b2 a2 | f2 e2 g4 |
V:part-4 name="P4"
z2 d e f3 a- | a2 g2 B4 | e2 d e g2 d2 | e3 ^c d2 =c B |
d4- d e f2 | g a b a g2 d2 | e3 g d2 B2 | c B A2 B4 |
`,
	bass: '',
	tempo: TEMPO_DEFAULT,
	capo: 0,
	transpose: 0,
	mix: null
});

/**
 * Grace notes, three ways, to choose by ear: Blackberry Blossom's A part
 * (public domain; the user's setting, above) with grace notes written in
 * here. Melody: as written, played as abcjs plays them (each takes time
 * from the note after). P2 and P3 write them out as quick notes on the
 * beat under a slur, so the note after is hammered, not picked again
 * (melody/slurs.js): P2 a Celtic cut (1/64 notes), P3 a bluegrass hammer-on
 * (1/32 notes). P4 isn't a grace note at all: a hammer-on written in rhythm,
 * two slurred sixteenths (the user: bluegrass often writes them that way).
 */
const GRACE_NOTE_SKETCHES = Object.freeze({
	arrangement: `
"Verse" [M:4/4] [K:G] |G,D|C,G|C,G|A,D7|G,D|C,G|C,G|D,G|
`,
	abc: `X:1
T:Blackberry Blossom, grace notes
C:Traditional
M:4/4
L:1/8
K:G
V:1
"G"{F}GA BG "D"FG AF |"C"EF GE "G"{C}DB, G,B, |"C"{B,}CD EC "G"DB, G,B, |"A"{=C}^CD E_D "D7"=D=C A,F, |
"G"GA {c}BG "D"FG AF |"C"EF {A}GE "G"DB, G,B, |"C"CD EC "G"{C}DB, G,B, |"D"A,G, F,A, "G"{A,G,F,}G,4 |
V:part-2 name="P2"
(F/8G7/8)A BG FG AF |EF GE (C/8D7/8)B, G,B, |(B,/8C7/8)D EC DB, G,B, |(=C/8^C7/8)D E_D =D=C A,F, |
GA (c/8B7/8)G FG AF |EF (A/8G7/8)E DB, G,B, |CD EC (C/8D7/8)B, G,B, |A,G, F,A, (A,/8G,/8F,/8G,3-G,/2-G,/8) |
V:part-3 name="P3"
(F/4G3/4)A BG FG AF |EF GE (C/4D3/4)B, G,B, |(B,/4C3/4)D EC DB, G,B, |(=C/4^C3/4)D E_D =D=C A,F, |
GA (c/4B3/4)G FG AF |EF (A/4G3/4)E DB, G,B, |CD EC (C/4D3/4)B, G,B, |A,G, F,A, (A,/4G,/4F,/4G,3-G,/4) |
V:part-4 name="P4"
(F/G/)A BG FG AF |EF GE (C/D/)B, G,B, |(B,/C/)D EC DB, G,B, |(=C/^C/)D E_D =D=C A,F, |
GA (c/B/)G FG AF |EF (A/G/)E DB, G,B, |CD EC (C/D/)B, G,B, |A,G, F,A, (A,/G,/F,/G,2-G,/2) |
`,
	partNames: {
		melody: 'As written (abcjs)',
		'part-2': 'Celtic cut',
		'part-3': 'Bluegrass hammer-on',
		'part-4': 'Hammer-on in rhythm'
	},
	bass: '',
	tempo: TEMPO_DEFAULT,
	capo: 0,
	transpose: 0,
	mix: null
});

export const EXAMPLE_SONGS = [
	{ id: 'amazingGrace', name: 'Amazing Grace', title: 'Amazing Grace (3/4)', song: STARTER_SONG },
	{ id: 'ohSusanna', name: 'Oh! Susanna', title: 'Oh! Susanna (4/4)', song: OH_SUSANNA },
	{
		id: 'sunnySide',
		name: 'Keep on the Sunny Side',
		title: 'Keep on the Sunny Side (4/4)',
		song: KEEP_ON_THE_SUNNY_SIDE
	},
	{
		id: 'boilThemCabbageDown',
		name: 'Boil Them Cabbage Down',
		title: 'Boil Them Cabbage Down (4/4)',
		song: BOIL_THEM_CABBAGE_DOWN
	},
	{
		id: 'lonesomeRiver',
		name: 'The Lonesome River',
		title: 'The Lonesome River (3/4)',
		song: THE_LONESOME_RIVER
	},
	{
		id: 'blackberryBlossomSketches',
		name: 'Blackberry Blossom sketches',
		title: 'Blackberry Blossom, counter-line sketches (4/4)',
		song: BLACKBERRY_BLOSSOM_SKETCHES
	},
	{
		id: 'graceNoteSketches',
		name: 'Grace note sketches',
		title: 'Blackberry Blossom, grace-note sketches (4/4)',
		song: GRACE_NOTE_SKETCHES
	}
];
