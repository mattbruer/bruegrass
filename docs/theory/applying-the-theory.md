# How we apply the theory

The rules the app follows when it reads a melody against the chords. They're used in two places: **the harmony parts** (how the voices move) and **the alternative chords** (what else could go on a bar or beat). The chord symbols are what the rhythm section plays; nothing here changes them unless you pick a new chord.

Each rule says where it comes from: **(book p. n)** is Lowell & Pullig, _Arranging for Large Jazz Ensemble_ (the tables are in [chord-scales.md](chord-scales.md)); **(ours)** is an assumption to check by ear. The open decisions (A to D) are all decided now; each says so. Mark this page up: it's the spec, and the code follows it.

To see the rules at work, tap a chord (or any beat) on the strip: under the chords that fit, the dialog lists every melody note there, what it's doing and what it is in the chord in the box.

## 1. Which notes count

- Every melody note sounding from where the chord starts until the next chord: **the whole bar** when one chord covers it. (ours)
- A section played more than once: a chord has to work every time. (ours)
- A note held over from the bar before, sounding as the chord starts, counts. (book p. 106: notes at a chord change)

## 2. Strong and weak beats

- **A ladder of beats (decided, A):** the **downbeat** is strongest (3), then the bass's other beat, beat 3 in 4/4 (2), then the other beats (1), then anything between beats (0). The downbeat and the bass's beats are the **strong beats**. (ours, standard theory)
- The weaker the beat, the more colour it allows (see 4).

## 3. What each note is doing

- **Target** (heard as the chord, has to fit). Any of: it sounds as the chord starts; it's on a strong beat; it's longer than a beat; a rest or a leap (more than a whole step) follows it; the next note repeats it. (book pp. 11, 106; the strong beat is ours)
- **Approach** (not counted): a quick note (a beat or less) on a weak beat that's one of: a **passing** note (steps on to the next note), a **neighbour** (steps away and back), an **escape tone** (stepped to, then leaps away). (book pp. 11–14; neighbour and escape decided, C)
- **Anticipation** (counts for the next chord): a note of the next chord arriving up to a beat early, tied across the change or repeated on it. (ours, standard theory)
- **Suspension / retardation** (counts for the previous chord): a note of the chord before, held or repeated over the change, then stepping down (suspension) or up (retardation) into the new chord. (ours, standard theory)
- If only approach notes sound under a chord, they all count: a chord put there is heard against them. (ours)
- **On a strong beat nothing passes (decided, C):** every note there counts, an appoggiatura (a non-chord note leapt to on a strong beat) included.

## 4. When a chord fits

- Every counted note is a **chord tone** or an **available tension** of the chord's scale, the scale picked by what the chord does there (book pp. 16–24: V7/II takes Mixolydian ♭13, a subV7 Lydian ♭7, …).
- Never a scale **approach (avoid) note**, like the 4th over a major chord, unless it's a suspension resolving into the chord. (book p. 15)
- Blue notes: a ♭3 or ♭7 over a plain major or 7th chord on I or IV counts. (ours, after the book's blues I7, p. 21)
- Some melody note under it is one of its chord tones, or the chord isn't heard in the tune at all. (ours)
- **Strong beats (decided, B):** bluegrass harmonises strong beats with **chord notes**. That's the default; a choice above the list (remembered on the device) also allows the **sweet colours** (the 6th or 9th over a major chord; the 9th, 11th or ♭7 over a minor one: the chord's pentatonic, where bluegrass melodies sit) or **any colour** (every tension, as jazz does). A blue note or a suspension is allowed on a strong beat whatever the choice. **By beat (A):** the choice holds on the downbeat and the bass's other beats; the other beats allow one step more (chord notes → sweet, sweet → any); between beats, any colour. With chord notes only, D isn't suggested for bar 14 of Amazing Grace (its held B is D's 6th), though the song plays D there: switch to sweet colours to get it back. (the user's call; the sweet set is ours)

## 5. Which alternatives come first

- **In this order (decided, D):** (1) how much of the strong-beat melody is the chord's own notes (most first); (2) plainer chords (fewest notes beyond the triad); (3) in the key (fewest notes outside it); (4) leads into the next chord (a dominant, or its tritone sub, resolving to it); (5) how well every note fits, each weighted by its length and beat strength (a chord tone 1, a tension 0.7, a blue note or suspension 0.5). Bluegrass chords (major, minor, 7th) are listed before jazzier ones; the chord there now comes first. (ours)

## 6. The harmony parts

**The given melody comes first** (the user): every line is worked out from one melody, so the app never lets you lose sight of it: it's called **Melody (given)** where the lines are listed, the controls read **Lines from the melody**, and while you edit a line in the piano roll the given melody stays in view behind it (outlined, stronger than the other lines).

**Bluegrass texture** (the user): at most three parts. The melody (the lead) sits in the middle: with two parts, the lead and a harmony above it (the tenor); with three, a line above (tenor) and a line below (baritone). Almost never more; sometimes a bass singer for vocals, who mostly sings roots: the **Roots below** line, the band's chord root in a bass singer's octave (about D3 to C#4 in G, G2 to F#3 in C), one place per root so it never drifts. One tap each: **2 parts** (melody + Above), **3 parts** (Above + Below), **Melody on top** (Below + Below 2: the lines under the melody fill out the chord, the jazz soli way).

- **Strong beats get chord tones in the voices** (the user): when the lead sings a colour note on a strong beat, the tenor and baritone still sing chord tones (the next ones up and down). Built into the Passing chords style; the stack stays as it was.

- Target notes: the stack, the next chord tone up or down from the lead, in the band's chord. (as before)
- The **Passing chords** style only: an approach note gets a passing chord of its own in the voices, plainest first (the dominant of the chord it leads to, then the key's chord a step away, then the same chord moved by the melody's step, then a passing diminished, then the tritone sub) (book pp. 11–14, 23); an anticipation takes the chord it reaches; through a suspension the voices hold their notes. (the order is ours)
- Every other style ignores all this: their lines are exactly as before.
- **Melody on top** (the user): built as a layout, Below and Below 2 under the melody (each the next chord tone down), so the voices fill out the chord underneath.

## A worked example: Amazing Grace, bar 14 (chord D, key G, 3/4)

| Beat | Note       | Strong? | Doing                    | In D         | In Em       | In F          |
| ---- | ---------- | ------- | ------------------------ | ------------ | ----------- | ------------- |
| 1    | B, half    | yes     | target: the chord starts | 13 (tension) | 5th         | ♯11 (tension) |
| 3    | A, quarter | no      | approach: steps to G     | not counted  | not counted | not counted   |

With **chord notes** (the default) only Em fits: B is its 5th. With **sweet colours**, D fits too (B is its 6th). With **any colour**, F fits as well (B is its ♯11).

## 7. Counter-lines

A counter-line is a second melody against the given one, with its own rhythm, instead of a harmony that copies the melody's rhythm. Public since 2026-12-01; built as written here except where it says **not built**, and not tried by ear yet. Sources: **(Fux)** species counterpoint as the textbooks teach it; **(book p. n)** the chord-scale rules above; **(arr.)** arranging and bluegrass backup practice; **(ours)** to check by ear. The research behind it is in `reference/reports/Counterpoint over chord changes.md`.

**Reading the melody: nothing new.** The ladder (A), the roles (3) and what's allowed by beat (4, B) apply to the counter-line's own notes, exactly as to the melody's.

**How a line is made (the user's pick, 2026-11-29):** the first version chose the safest note beat by beat and sounded mechanical ("not musical, lyrical, expressive or human"). Of two hand-written sketches on Amazing Grace, the user chose **a line with a goal** over call and response. Its recipe:

1. **Phrases first.** A phrase ends where the melody leaves a gap (a long note or a rest before its next note) bigger than its usual note; where it leaves none, 4 bars is preferred (then 3, then 2, 5, 6, 8), so a crooked tune keeps its own phrases (the user's question; how melody segmentation models weigh gaps against regular lengths). The song's parts (the chart's sections) are the strains. The line enters a beat late at the start, and breathes (a rest on the last beat) where a phrase ends, while the melody sings its pickup. (ours, from the sketch)
2. **An arc with one high point.** In each strain (a part of the song), the line climbs to one high point and comes back down to the root at the end. The high point is where the melody holds a long note high up, so there's room to be heard and to climb under it (bars 7–8 of Amazing Grace, "me"; not in the strain's last phrase, where the line comes home). (ours)
3. **A skeleton note per chord.** One chord tone each time the chord changes (each bar, or each half bar when a bar has two chords), chosen as near the arc as it can be, mostly a 3rd or 6th from the melody, moving by step where it can. This is where the search and the rules below work. (ours)
4. **Figures around the skeleton, as data.** Each bar is its skeleton note in a small figure: mostly a half note and a step towards the next skeleton note (walking). Where the melody holds, eighths walk towards the next note; at the high point, a turn; just after it, a lean-in note resolving by step; before the end, a cadence figure. Matching bars get the same figure, which is the motif. Never a note shorter than the melody's shortest. (ours, from the sketch)
5. **With two lines**, only the one nearest the melody that's written first decorates (runs, turns): the one below, or with the melody at the bottom the one above; the other holds where the melody holds. (arr.)
6. **Moving** (2026-12-01, by ear): how busy a line is, is its own choice, as data (`busyLevels.js`); **Moving** (the figures of step 4) is the one level left. A Pad level (the line held long) went the same day: a pad is a block of voices chosen together, §8. Three busier levels (quarters walking, quarters and eighths, steady eighths) were built and dropped by ear the same day ("garbage"). A variation number (other figures from the level) was built and dropped the same day: on a tune like The Silver Spear it only changed one bar back and forth. There's one note style left, Over the chords; Own rhythm (a line's rhythm against the voices before it, ties over the bar line) and Folk (triads, pentatonic steps) went the same day, both in the commits before 2026-12-01's last. (ours)
7. **Folk** (the user, 2026-11-30: bluegrass and Celtic are diatonic and stay near triads): skeleton notes are the chord's triad, steps the key's major pentatonic with the chord's notes, and 5ths and octaves with the melody are welcome. The user kept it and Over the chords; Species and a Jazz style (tensions on strong beats, chromatic approaches, syncopation) were tried and dropped the same day. (ours)

**Motion between the lines** (both styles):

- Never parallel fifths or octaves with the melody, or with the other counter-line. (Fux)
- Contrary and oblique motion preferred to similar. (Fux)
- A leap is followed by a step back the other way; at most two leaps in a row. (Fux)
- It stays on its side of the melody (above or below), within a twelfth of it; the outer line of two on one side stays outside the inner one, and never a half step or major 7th from any voice. (Fux)
- Never parallel octaves with the band's bass. (ours; **not built**)

**The first two styles** (Species was dropped 2026-11-30, too close to Over the chords on in-key tunes; kept here as the reasoning):

- **Species:** consonant with the melody on strong beats (3rds and 6ths preferred, a 5th or octave sometimes), in the key, no chromatic notes; off the strong beats only passing and neighbour notes, and suspensions (**not built**). It hears the chord only as which notes are consonant. Ends on the tonic or the 5th. (Fux)
- **Over the chords:** the chord decides. Strong beats: chord notes (or sweet colours, any colour: the same choice as in B; **only chord notes so far**). The 3rd and 7th preferred where the chord changes, and a 7th falls by step to the next chord's 3rd (guide tones). Weaker beats: tensions of the chord's scale; approach notes only stepping into a chord tone, chromatic from below allowed. (book pp. 11–15, 106; guide tones: Berklee)

**Choosing the skeleton:** every rule has a cost (the arc among them); the skeleton with the lowest total wins, over the whole tune at once. (Schottstaedt, Farbood: ours to tune) Not built: a choice of high points to pick from.

**Two parts / three parts:** two parts is the melody and a counter-line below. Three parts puts the melody in any voice (the user's call, 2026-11-29; in species counterpoint the given melody moves between voices): in the middle (a line below, then one above), on top (a line below, then a lowest line under it) or at the bottom (a line above, then a highest line over it). Each line is written against the ones before it. (ours)

## 8. Pads

A pad is long held chords under the melody, a block of 2, 3 or 4 voices chosen together, not a line of its own (the counter-line held long sounded like a line, not a pad: the user, 2026-12-01). Sources: **(Berklee)** "Writing String Pads", berklee.edu; **(VL)** voice-leading practice as taught (Berklee Online's voice-leading paradigms); **(ours)** to check by ear.

1. **Minimal movement.** A note the next chord shares is held, in the same voice, tied over; the other voices move by step; no voice leaps more than a 3rd. Smooth voice leading matters more than having every chord note (Berklee drops the 9th for it). (VL, Berklee)
2. **Which notes, by how many voices.** The most telling first: the 3rd (or the sus note), the 7th (or 6th), the 5th, tensions, the root last, since the band's bass plays it (Berklee: "the bass is always sounding the root"). 2 voices: the guide tones (3rd and 7th; on a triad the 3rd and 5th); 3 and 4: the next ones down the list. Only the root or 5th is ever doubled. (Berklee, ours)
3. **Close voicing.** All the voices within an octave, no two neighbours a half step apart: close voicing is "somewhat neutral", so the melody comes through. (Berklee)
4. **Register.** Around the middle-C octave (C3–G5 for the pad). A 3rd no lower than E3; a 7th or tension no lower than G3. High pads pull the ear from the melody. (Berklee)
5. **Under the melody.** The top voice stays below the melody (a melody note under it costs, by how long it sounds), never a half step (or major 7th) against a melody note, and seldom doubles it; it sits best a 4th below the middle of the melody. No source states "below" as a rule, but every example has the melody on top. (Berklee's examples, ours)
6. **Rhythm.** The pad changes only where the chord changes, holds as long as it can ("goose eggs"), comes in on the first downbeat (not the pickup) and rests where the band has N.C. and the melody is silent. A tie never runs into a repeat, an ending or a new part. (Berklee, ours)
7. **Chosen over the whole tune at once:** every voicing of each chord (`padVoicings.js`), the cheapest path by movement, leaps, register and the melody (`bestPad.js`, Viterbi, as the counter-line's skeleton). (ours)

Built: `melody/pad/`, one generated part per voice (`sings=pad-1` top … `pad-4`), each working out the whole pad and keeping its voice; on a String section (FluidR3 GM string ensemble) by default. Not built: open or spread voicings (a style, `PAD_STYLES`), a pad above the melody, the top voice following the melody's shape (Berklee's example 6), dynamics and swells. Not tried by ear yet.
