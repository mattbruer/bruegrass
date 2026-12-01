# Understanding a song (spec)

**Draft, rewritten 2026-12-01 after our discussion. No code follows it yet.** The decisions taken are at the end.

Chord-scale theory is the bedrock, and it starts with **function**. You can't know which notes belong on a chord until you know what the chord is doing in the progression. That is true for the tensions the rhythm section plays, the scale a soloist uses, soli lines, harmony parts, counter-lines, bass lines and voicings alike. So the app first reads the whole song the way a Berklee-trained musician reads a lead sheet. Every musical generator then works from that reading and nothing else.

Sources are marked: **(book p. n)** is Lowell & Pullig (tables in [chord-scales.md](chord-scales.md)); **(Berklee)** is Berklee's teaching generally; **(ours)** is an assumption to check by ear or against an answer key.

## The big picture

```
chart + tune
   │
   ├─ 1. Spell       chords → root, quality, tensions; melody → notes on strong and weak beats
   ├─ 2. Shapes      II–V, V–I, IV–V–I, V–vi, fifths chains, subV, passing °7 (looking ahead and behind)
   ├─ 3. Candidates  every chord: possible key centres × family (T/S/D) × label
   ├─ 4. Costs       how usual each move is · shapes · key changes · how well the melody fits
   ├─ 5. Search      the best reading of the whole song at once   ◄── your marks pin any choice
   ├─ 6. Available   each chord: tensions and scale options from the book, narrowed by the melody
   └─ 7. Offered     substitutions, related IIs, subVs, upper structures (listed, never applied)
   │
   ▼
UNDERSTANDING ──► bass · guitar · mandolin · harmony · counter-lines · soli · chord tutor · Roman display
```

- **Nothing musical happens before this.** Generators don't take chords and a melody; they take the Understanding. Their function signatures make it impossible to skip.
- **It is not a one-way pipeline.** Chord function tells you what each melody note is, and the melody tells you which reading and scale a chord has. A chord is understood only by looking ahead and behind it, often at groups of chords (a II–V). So passes 1–4 only gather evidence and costs; none of them decides. Pass 5 decides everything together, choosing the readings that best explain all the evidence across the whole song. This does what a student's "go back and change my mind" passes do, without looping (a loop can flip back and forth forever; one search over everything can't).
- **Read once per song**, as a `$derived` in state, like everything in "the song is read once" (CLAUDE.md). Recomputed when the chart, key or tune changes.
- **The knowledge is data, the engine is small.** Families, usual moves, shapes and book rows are plain tables you can read and mark up (section 0). Changing a rule is editing a row, not code.
- **The book is the only source of scales.** If any rule gives a different scale from the book, the rule is wrong. A function with no book row gets its source mode's scale, flagged "not from the book".
- **Your reading always wins**, everywhere the chord is used.

## 0. The knowledge (data tables)

### 0a. Families: tonic, subdominant, dominant

Every chord, in its key centre, belongs to one of three families. This is the coarse level of function; the numeral (IIm7, V7/V) is the fine level beneath it. Readings that disagree usually disagree only on the label, inside one family.

| Degree | Name         | Chord (in C) | Family                     | Notes                                                                                                      |
| ------ | ------------ | ------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1      | Tonic        | Imaj7 (C)    | Tonic                      | home                                                                                                       |
| 2      | Supertonic   | IIm7 (Dm)    | Subdominant (pre-dominant) | leads strongly to V                                                                                        |
| 3      | Mediant      | IIIm7 (Em)   | Tonic, with an alternate   | shares two notes with I and avoids the 4th; also moves forward (to VI or IV) rather than resting (Berklee) |
| 4      | Subdominant  | IVmaj7 (F)   | Subdominant (pre-dominant) | moves away from I                                                                                          |
| 5      | Dominant     | V7 (G)       | Dominant                   | pulls back to I; V7sus4 is in this family too (Berklee)                                                    |
| 6      | Submediant   | VIm7 (Am)    | Tonic                      | shares two notes with I; the usual deceptive resolution                                                    |
| 7      | Leading tone | VIIm7♭5 (B°) | Dominant                   | shares three notes with V7; a rootless V7(♭9)                                                              |

To extend (drafted next, for you to mark up): minor keys (harmonic minor's V7, natural minor's ♭III, ♭VI, ♭VII); borrowed chords (IVm, ♭VI, ♭VII mostly subdominant; ♭III and ♭VI sometimes tonic); secondary dominants (dominant in the key they point to); subV and diminished 7ths (dominant, or the function of the chord they lead to).

### 0b. Usual moves (major key)

Each move costs something. A common move is cheap, a colour move costs more, a move not listed costs most. This is how every chord is judged by its neighbours.

| From | Family                  | Common next        | Less common, colour |
| ---- | ----------------------- | ------------------ | ------------------- |
| I    | Tonic                   | IV, V, vi, ii, iii | vii°                |
| ii   | Pre-dominant            | V, vii°            | IV, vi, I           |
| iii  | Mediant, bridge         | vi, IV             | ii, V, I            |
| IV   | Pre-dominant            | V, ii, vii°, I     | iii, vi             |
| V    | Dominant                | I, vi              | IV, ii, iii         |
| vi   | Tonic colour            | ii, IV, V          | iii, I              |
| vii° | Dominant (leading tone) | I, iii             | vi, V               |

This table is common practice and pop. **The costs depend on the style**, so the engine takes a style profile:

- **Bluegrass**: V → IV and I → ♭VII are ordinary (the table calls V → IV less common). II–Vs are rare.
- **Jazz** (planned): II–Vs in every key carry great weight; iii → vi → ii → V chains are ordinary.

### 0c. Shapes (several chords read together)

A shape is a template spanning several chords. A match is strong evidence for a key centre and for each chord's job.

- **Cadence**: ii → V → I, or IV → V → I. Lands cleanly on home.
- **II–V**: names its key even when the I never comes (a deceptive II–V is still "II–V in C"). IIm7♭5 → V7 is the minor-key form.
- **Deceptive resolution**: V → vi.
- **Fifths motion**: roots falling a fifth (vi → ii → V → I, iii → vi → ii → V → I); dominant chains (E7 → A7 → D7 → G).
- **subV**: a dominant sliding down a half step to its target.
- **Passing diminished**: °7 a half step below the next root (book p. 23).

### 0d. Book rows

Already data: `theory/chordScaleBook.js` (from the scans in `reference/Matt`). Function → row → chord tones, tensions (T), approach notes (S).

## 1. What a reading is

For every chord place in the chart, in play order:

| Field        | Example (E7 → Am in G)                  | Notes                                                                                             |
| ------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------- |
| key          | G major                                 | its local key centre (section 2)                                                                  |
| family       | dominant                                | tonic, subdominant or dominant (0a)                                                               |
| function     | V7/II                                   | the label, as the Roman display shows it                                                          |
| kind         | secondary dominant                      | key chord, borrowed, secondary dominant, subV, related II, diminished, unresolved dominant, modal |
| from         | —                                       | for a borrowed chord, the mode it's borrowed from ("G Aeolian")                                   |
| group        | (IIm7 V7)/II with the Bm7 before it     | the shape it belongs to (0c)                                                                      |
| available    | Mixolydian ♭13, p. 20                   | the book row: chord tones, tensions, approach notes; the options the melody leaves (section 4)    |
| why          | "falls a fifth to Am, a minor chord"    | one plain sentence                                                                                |
| alternatives | other readings, each with its own scale | best first; what you pick from when you disagree                                                  |

The scale is part of the reading, so "which reading" and "which scale" can never disagree.

## 2. How the song is read

**Passes 1–2: facts and shapes.** Spell every chord and melody note, mark strong and weak beats, and find every shape (0c) anywhere in the song, overlapping allowed. Nothing is decided.

**Pass 3: candidates.** For each chord, every reasonable reading: each key centre it could belong to, its family there, and its label. Am7 might be IIm7 in G, VIm7 in C, or the related II of a D7. The label rules (book pp. 16–24):

1. **Your mark.** A reading written in the chart is pinned (section 5).
2. **Key centres** are found from cadences and II–Vs; chords between them belong to the centre around them. Relative keys are separate centres: Autumn Leaves (in E minor) is II–V–I–IV in G, then IIm7♭5–V–Im in E minor, not IV-7 ♭VII7 ♭IIImaj7 ♭VImaj7 in E minor; the turnaround's D-7 G7 is a II–V in C, not a subV (your answer key). A written `[K:]` or your mark overrides.
3. **Diminished 7ths** (p. 23): passing, chromatic or auxiliary.
4. **Dominants that fall a fifth** (pp. 19–20): to I, the primary V7 (p. 19; minor keys p. 17); to anything else, V7/x, Mixolydian to a major target, a ♭13 scale to a minor one (V7/II Mixolydian ♭13; V7/III and V7/VI Mixolydian ♭9 ♭13). Chains follow the same rule. A major triad outside the key that falls a fifth counts (D → G in C is V/V).
5. **Dominants that slide down a half step**: subV7/x, Lydian ♭7 (pp. 20–21). Needs the 7th.
6. **The related II**: a minor 7th or m7♭5 a fifth above a dominant reading, grouped as (IIm7 V7)/x. If it's also a key chord, the key reading is the default and the related II is offered. Its scale (Berklee's "chord scales for related II chords"; not in our scanned pages): a related II that's in the key takes the key's scale, with Dorian offered; one outside the key takes Dorian (T9, T11); a related IIm7♭5 (going to a minor target) takes Locrian.
7. **Key chords** (p. 16 major, p. 17 minor). A triad uses the seventh-chord row on its root, the 7th becoming a tension.
8. **Borrowed chords** (p. 18). **The mode's name explains; the scale is the p. 18 row** (E♭maj7 in C is "♭IIImaj7, borrowed", scale Lydian). A borrowed chord often has no one correct source mode, so the source is a judgement, made like everything else from evidence (your rule):
   1. **Chord tones**: which parallel modes contain the chord at all. These are the candidates.
   2. **Surrounding chords**: which mode explains the other borrowed chords around it (C A♭ Fm G C is C Aeolian; C D♭ C is C Phrygian).
   3. **The melody**: which mode's characteristic note appears (Dorian: ♭3 with ♮6; Phrygian: ♭2; Lydian: ♯4; Mixolydian: ♭7; Aeolian: ♭6; Locrian: ♭2 and ♭5).
   4. **Voice leading**: which source explains how the chord moves (B♭ → C in C also sounds like Mixolydian's ♭VII–I).
   5. **Convention**: borrowing from the parallel minor is the familiar default.

   Borrowing is a technique, not a change of mode: A♭ borrowed from C minor doesn't make the music C Aeolian. **When nothing singles out one mode, the reading says "borrowed from the parallel minor"** (or "from the parallel modes", listing them) instead of forcing a name. The scale is the same p. 18 row either way.

9. **Dominants that don't resolve** (pp. 21–22): I7 Mixolydian (blues I7♯9: the blues row), III7 Mixolydian ♭13, every other root Lydian ♭7.
10. **Nothing fits**: the numeral, with the scale of the mode it comes from, flagged "not from the book".

**Modal keys** (p. 24): a tune written `K:Amix` reads against that mode; its ♭VII is a key chord, and there are no approach notes.

**Pass 4: costs.** Every candidate and every move between candidates gets a cost (named constants in one module, tuned against the answer keys):

- the move's usualness for the style (0b);
- belonging to a shape (0c) makes the move cheap; breaking one costs;
- changing key centre costs, less when a cadence or II–V backs it, and a pivot chord can sit on the boundary;
- outside, borrowed and unresolved readings cost more than key chords;
- the melody (section 4): a reading that makes a strong-beat melody note an outside note costs a lot;
- the tensions written in the chord symbol (section 4a): a reading whose scale doesn't hold a written tension costs a lot.

**Pass 5: the search.** Picks one reading per chord for the whole song at the lowest total cost (dynamic programming over the chords in play order; the last chord leads to the first). Your marks are fixed points it works around. The cheapest unchosen readings become each chord's alternatives. **When two readings cost nearly the same, both are correct**, not one guessed: a pivot chord is the old key and the new key at once. The reading keeps both as equals (shown "both"). A generator working on such a chord uses what the readings share (the notes common to both scales) unless the melody has already leaned one way.

**Pass 6: what's available.** Each chosen reading's book row gives chord tones, tensions and approach notes. Where the book offers several rows for one function (dominants, p. 19), all stay as options, narrowed by the melody; generators choose among what's left.

**Pass 7: what's offered.** Substitutions by family (another chord of the same family), related IIs, subVs, passing diminished, upper-structure triads and polychords. Listed with why; never applied by the analysis. A generator or you decide.

## 3. When a chord can be heard more than one way

Normal, not an error. Every chord keeps its reasonable readings, best first.

| Case                    | Example (in G)               | Default                                                                             | Also offered                                             |
| ----------------------- | ---------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Key chord or related II | Am7 → D7 → G                 | IIm7 (Dorian)                                                                       | IIm7/V… only when the D7 is itself V7/x                  |
| Which parallel mode     | B♭ in G                      | whichever mode the evidence picks (rule 8); else "borrowed from the parallel minor" | the other modes that hold it (same p. 18 row either way) |
| Minor IV                | Cm in G                      | IVm7 row, Dorian (p. 18)                                                            | IVm6 row, melodic minor (p. 18)                          |
| iii                     | Bm in G                      | tonic family                                                                        | moving forward to vi or IV; V7/vi if it's B7             |
| Pivot into a new key    | Em in a move from G to D     | both: VIm in G and IIm in D, unless the melody leans one way (a C♮ or a C♯)         | —                                                        |
| Dominant scale          | D7 → G with a B♭ in the tune | decided by written tensions and the melody (sections 4, 4a)                         | the other p. 19 rows                                     |

Ties: **resolution beats colour.** A chord that moves somewhere (dominant, subV, II–V) is read by where it goes before it's read as borrowed or unresolved (ours, standard Berklee practice). This is a cost in pass 4, not a rule order.

## 4. The melody

Learning to analyse a chart is also learning to analyse its melody, and the two inform each other.

- **Strong and weak beats first**, from the meter and the tune's rhythm.
- **Each note's role**: chord tone, tension, approach note (passing, neighbour, chromatic), or outside (book pp. 11–14, 106; `noteRoles.js`; section 3 of [applying-the-theory.md](applying-the-theory.md)). A note's role depends on the chord's reading and on its beat.
- **Strong beats tell the function; weak beats tell the scale.** Target notes on strong beats are evidence for what the chord is doing. Notes on weak beats that pass by step between chord tones fill in the scale: a passing B♭ over D7 says ♭13, a passing C♯ over Em says Dorian. Both count (your rule).
- **Within one function, the melody picks the scale.** D7 → G with B♭ in it takes the p. 19 row with a ♭13 (p. 19).
- **Between functions, the melody only costs.** A reading that makes a strong-beat target note outside costs more, but is never thrown away, and never beats your own correction.

### 4a. Tensions written in the chord symbol

A symbol like `E7(b9 13)` states the scale's notes outright: the arranger has said which tensions sound in that bar. It is the strongest evidence after your own correction, stronger than the melody.

- **Within one function, it picks the book row**: E7(♭9 13) needs a row holding ♭9 and ♮13. That's how the book picks a V7's scale (p. 19).
- **Between functions, it costs**: a reading whose scale can't hold a written tension costs a lot. A tension no candidate scale holds is flagged, like an outside melody note.
- **Both work together**: written tensions, weak-beat passing notes and strong-beat targets all narrow the same set of options.

**Reading the symbols** (done 2026-12-01): `theory/chordTypes.js` reads any base chord plus any tensions, bracketed or not (`E7(b9 13)`, `E7(b9,13)`, `E7(#9 b13)`, `C7b9b13`), in one place, so the analysis, the voicings and the chord tutor all get the same tensions.

- **Chromatic approach notes don't count**: a note a half step from its target that belongs to no candidate scale is decoration, not evidence, so a jazz line full of approaches can't drag the analysis around.
- A strong-beat note outside every reading's scale is flagged, not silently explained away.

## 5. Your override

You correct a reading in the chord tutor ("Not right?"): pick another reading from the list, or the scale, or the source mode. The app saves your choice in the chart text after the chord, where you never need to type it (today `A7{V7/V}`, `chart/analysisMarks.js`; extended with optional parts after commas for the mode, the book row or the key: `Bb{bIII, Dorian}`, `D7{V7, Mixolydian b13}`, `Em{IIm, in D}`). The spelling is an internal detail.

A correction pins that chord in the search, so the chords around it are re-read to fit it. If you pick a scale that isn't a book row for that function, the app keeps it and says so.

## 6. Who uses it, and what goes

**Uses only the Understanding** (as a parameter, per the layers rule): bass lines, guitar and mandolin parts and voicings, harmony parts, counter-lines, chords that fit, passing chords, the chord tutor, the Roman display.

Today counter-lines never pass the next chord (every secondary dominant gets the unresolved scale; minor keys read as major), and `chordScales.js` picks harmony scales by root alone.

**Goes**, once the new module scores better against the answer keys: `analyzeProgression.js` (first-match rules, chord by chord), `scaleToPlay.js` (not the book), the root-only choice in `chordScales.js`, `chordScaleFor.js`'s own function detection (it becomes "reading → book row" only).

**Known differences today** (tutor rule vs book, found by reading the code, not by ear):

| Chord (in G)              | Tutor gave        | Book says                            |
| ------------------------- | ----------------- | ------------------------------------ |
| F7, borrowed ♭VII7        | F Mixolydian      | Lydian ♭7, p. 18                     |
| B♭maj7, borrowed ♭IIImaj7 | B♭ Ionian         | Lydian, p. 18                        |
| Gm7, borrowed Im7         | G Aeolian         | Dorian, p. 18                        |
| B7 → Em, V7/VI            | Phrygian dominant | Mixolydian ♭9 ♭13, ♯9 allowed, p. 20 |

## 7. Answer keys: how we know it's smart

My own analysis is not the judge (my Autumn Leaves got an F). Analyses by experts are. Scored **per pass**, so a bad result shows which pass failed: key centres right? families? labels? scales?

### Sources, one per layer (decided 2026-12-01)

No source has everything; each is an expert answer to one layer. Each gets a small converter into the one answer-key format (`theory/answerKeys/`, a field per layer; a source fills only what it knows), and every layer is scored on its own, so a wrong numeral caused by a wrong key centre shows up as a key-centre miss. Where expert sources disagree, both readings count as right. Weights that pick between readings are learned where a source covers the layer; scales always come from the book. All sources stay in `reference/` (gitignored), used to check and learn, never shipped. Each source's spelling of an analysis is translated to ours by a small table (one per converter) for you to check once.

| Layer                  | Source (opened and checked)                                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where each chord leads | Jazz Harmony Treebank: 150 standards, expert dependency trees, no numerals                                                                                                                     |
| Key centres            | Chord Jazzification set (ISMIR 2020): 50 pop-jazz piano solos, ~6,700 chords, the key at every chord; no licence stated. Rock Corpus RS200: 200 songs, key changes by two theorists, CC BY 4.0 |
| Function family        | Granroth-Wilding jazz corpus: 76 standards, labels Ton, Dom, Subdom, Colour-IV, Dom-tritone, Dom-backdoor, Pass, Dim; no numerals                                                              |
| Roman numerals         | Chord Jazzification set (jazz numerals: VI^7, V7/III, bII7/VI) and the Rock Corpus (two experts: V7/vi, iih7/vi)                                                                               |
| Tensions and scale     | The book (`chordScaleBook.js`); the Chord Jazzification set also records the tensions its pianists added to each chord, to compare with                                                        |

Build order: key centres, then numerals, then families, then tensions.

**Key centres (built 2026-12-01, `understanding/keyCentres.js`, not used by the app yet).** Each chord is tried in all 24 keys and described as a musician would there: its numeral ("in major: bVII"), the move from the chord before ("in major: V7 → I"), whether it's away from the song's key, and each key change by distance and mode ("change key up 2, major to major"). Weights are learned (`scripts/learnKeyWeights.js` writes `keyWeights.js`); the best path through the whole tune wins. What the data showed: the experts' key changes are rare and long (a median of 29 chords in the pop-jazz set, 14 in rock), real modulations; secondary dominants and borrowed chords stay in the home key. Simply staying in the written key is right for 90% of chords, so that's the bar. **On songs it hadn't seen: 89–97% right** (pop-jazz 89% and 96%, rock 94% and 96%, the two halves), and it finds the new key in about half of the stretches where the experts say the key has changed. The two rock analysts agree with each other 99%. The rock corpus doesn't say major or minor: each stretch takes the mode of its I chord. Weak spot: telling a modulation to the relative major or the IV key from home (they share most chords); more data or phrase endings would help.

**Roman numerals (first rules, 2026-12-01, `understanding/romanNumerals.js`, paused).** Counted from the key centre; applied when a dominant falls a fifth (V7/x) or slides a half step (subV7/x) to a chord that isn't I, and a minor or half-diminished chord a fifth above an applied V is its related II. Scored against both sources (`answerKeys/readNumeral.js` turns their numerals into "what degree it's counted from" and "what it is to that degree", taking the pitches from the chord itself, since analysts count minor-key degrees differently). With the experts' key centres: 91% of pop-jazz chords and 99% of rock chords get the experts' numeral, but on the applied chords that matter only about 52% agree. Known fixes not yet made: a slash chord over a non-chord-tone bass is a sus dominant on the bass (F/G, Dm7/G, Cmaj7/D are V); a diminished chord a half step below its target is VII°7/x; a related II is applied only when it's outside the key or before a subV. Paused on 2026-12-01 to work on what users hear (memory: harmony depth).

### The Jazz Harmony Treebank

[github.com/DCMLab/JazzHarmonyTreebank](https://github.com/DCMLab/JazzHarmonyTreebank) (Harasim, Finkensiep, Ericson, O'Donnell, Rohrmeier, ISMIR 2020). Found in an earlier chat; checked 2026-12-01.

- **150 jazz standards** from the iRealPro corpus, analysed by experts (155 analyses; 45 tunes in minor). Includes Autumn Leaves, All Of Me, Blue Bossa, Solar, Stella By Starlight, Tune Up, Lady Bird, Take The A Train, Summertime, Someday My Prince Will Come.
- Each tune: chords with bar and beat, the key, and a **tree** saying, for every chord, which chord it prepares (a dominant or II–V into its target) or prolongs (the same harmony continued). Annotators' comments note ambiguities.
- **What it can judge**: key centres, which chord each chord is heading to, II–V and cadence groups, chains. That's passes 2–5.
- **What it can't**: it uses Rohrmeier's tree theory, not Berklee labels. It has no numerals, families as such, borrowed-mode names or scales. A small converter (tree → key centre and target per chord) is needed, and you check it on a few tunes before we trust it.
- **It can disagree with Berklee.** Its Autumn Leaves (in G minor) groups Cm7 F7 B♭ as a cadence in B♭ (agreeing with you), but hangs the E♭maj7 off the minor key's D7 instead of calling it IV in B♭ as you did. Where it and you differ, **you win**, and the case is recorded.
- **Licence: CC BY-NC-SA 4.0** (non-commercial, with attribution; an earlier chat wrongly said CC BY). Our use is non-commercial (your call, 2026-12-01): it's a test set for the analysis. Kept in `reference/` (gitignored, like the scans), with the citation above.

### Your answer keys

Your corrected analyses are the Berklee labels and scales the treebank lacks. Each is a test: chords in, expected key centre, family, function and scale per chord out. First: Autumn Leaves (done once, to be recorded), plus a bluegrass tune with a V7/II.

### The progression set

Small cases, in G unless marked, kept as tests:

| Progression              | Chord  | Reading                       | Scale                                      |
| ------------------------ | ------ | ----------------------------- | ------------------------------------------ |
| G E7 Am D7 G             | E7     | V7/II                         | Mixolydian ♭13, p. 20                      |
| G A7 D G                 | A7     | V7/V                          | Mixolydian, p. 20                          |
| G B7 Em                  | B7     | V7/VI                         | Mixolydian ♭9 ♭13, p. 20                   |
| G G7 C                   | G7     | V7/IV                         | Mixolydian, p. 20                          |
| Bm7 E7 Am7 D7 G          | Bm7 E7 | (IIm7 V7)/II                  | key scale (Dorian offered), Mixolydian ♭13 |
| E7 A7 D7 G               | E7, A7 | chain: V7/V/V, V7/V           | Mixolydian each                            |
| Am7 A♭7 G                | A♭7    | subV7                         | Lydian ♭7, p. 20                           |
| G B♭ C G                 | B♭     | ♭III, borrowed from G Aeolian | Lydian, p. 18                              |
| G F G                    | F7     | ♭VII7, borrowed               | Lydian ♭7, p. 18                           |
| G Cm G                   | Cm     | IVm, borrowed                 | Dorian, p. 18 (melodic minor offered)      |
| G C7 G                   | C7     | IV7, doesn't resolve          | Lydian ♭7, p. 22                           |
| G7 C7 G7 (blues)         | G7     | I7                            | Mixolydian, p. 21                          |
| C C♯°7 Dm7 (in C)        | C♯°7   | passing ♯I°7                  | p. 23                                      |
| A G A (in A Mixolydian)  | G      | ♭VII, a key chord             | modal, no approach notes, p. 24            |
| Em Am B7 Em (in E minor) | B7     | V7                            | p. 17 rows, by the melody                  |
| G D C G (bluegrass)      | C      | IV after V: ordinary          | Lydian, p. 16                              |

### A view to correct it in

The best test sheet is the app itself: a Berklee-style view of the chart with key-centre labels, numerals, II–V brackets and the melody's note roles coloured, as on a homework lead sheet. You correct it on screen, and each correction is saved as an answer key.

## 8. Build order

Each a thin slice, tried before the next:

1. **Answer-key format and harness** (built 2026-12-01). `theory/answerKeys/treebankAnswerKey.js` turns each treebank tree into an answer key: for every chord, the chord it leads into (prepares), carries on (extends) or repeats. `theory/answerKeys/scoreReadings.js` is the format and the scoring. `node scripts/scoreAnalysis.js` scores the app against all 150 tunes, by kind of move; `node scripts/scoreAnalysis.js "Autumn"` lists one tune chord by chord. **Baseline (today's `analyzeProgression.js`):** of the 2,656 chords the experts say lead into another, the app agrees on 57%; of the chords the app says lead somewhere, the experts agree on 81%. It does well on V7 → I (84%), IIm7♭5 → V (89%) and subV (77%), less well on IIm7 → V (65%), and never sees the rest: a root rising a whole step (IV → V, 185 chords), a chord sliding down a half step that isn't a dominant (116), a new chord on the same root (109), a non-dominant falling a fifth (66, B♭maj7 → E♭maj7 in Autumn Leaves). Still to do: you check the converter on a few tunes (`node scripts/scoreAnalysis.js "Autumn"`), and your own keys (key centre, function, scale) get their fields in `scoreReadings.js` when the first is written.
2. **Where chords lead, the whole tune at once** (built 2026-12-01, `theory/understanding/`, not used by the app yet). `whereChordsLead.js` hangs every chord on the one it depends on: a chord before it prepares it (V7 → I, II → V, a chord before a II–V → the II–V's goal), a chord after it carries it on (Cmaj7 → Am7). `bestTree.js` finds the best such tree for the whole tune (Eisner's algorithm; no two dependencies cross), so groups like II–Vs are read as units and a chord can lead past its neighbour. `moves.js` names the kinds of move (dominant down a fifth, II down a fifth, tritone sub, passing diminished, up a step, same root…); how much each counts is **learned from the treebank** (`scripts/learnMoveWeights.js` writes `moveWeights.js`; an averaged perceptron, learned from half the tunes and scored on the other half). **Score on tunes it hadn't seen: finds 80–81%, right when it speaks 82–84%** (the old chord-by-chord analysis: 57% and 81%). **How far experts agree with each other:** the 5 tunes with two expert analyses agree only 71–76% (111 chords; likely the hardest tunes), so past the low 80s we'd mostly be copying one annotator's habits. Weak spots: a new chord on the same root (20%), up a step (50%), moves with no name yet (26%). Next: the Berklee layer on top (key centres, families, numerals, scales), judged by your answer keys, since the treebank can't judge those.
3. **The real module** in `theory/` (data tables, passes, search), as one `$derived` Understanding in state.
4. **The melody** into the costs.
5. **Available tensions and scales** from the book rows.
6. **The correction view** (section 7).
7. **Generators switched over one at a time** to take only the Understanding. When done, nothing musical happens without it.

## 9. Later, with seams left for it

- **Jazz soli**: voicing target notes in their chord scale and approach notes as pp. 11–14 describe.
- **Key changes without `[K:]`**: already found by the search; a written `[K:]` stays an override.
- **Substitutions applied**: pass 7 lists them; a reharmonise feature would apply them.
- **The jazz style profile** (0b).

## Decisions (answered 2026-12-01)

- **A. A borrowed chord's source mode** is judged from chord tones, surrounding chords, the melody's characteristic notes, voice leading and convention; when nothing singles one out, it's "borrowed from the parallel minor" (pass 3, rule 8).
- **B. A function with no book row** gets the scale of the mode it comes from, flagged "not from the book". The scans are checked for missing rows first.
- **C. Corrections** are made by tapping in the tutor; how they're saved in the chart is internal (section 5).
- **D. Pivot chords** are both keys at once. The melody may lean them one way; if it doesn't, both readings are correct and kept as equals (pass 5).
- **E. The melody**: strong beats are evidence for function, weak-beat passing notes for the scale; it picks the scale within a function, adds cost between functions, and never beats your correction (section 4). Tensions written in the symbol, like E7(♭9 13), count too, more strongly than the melody (section 4a).
- **F. The related II's scale**: the key's scale when it's a key chord (Dorian offered), Dorian when it's outside the key, Locrian for IIm7♭5 (pass 3, rule 6). From Berklee's related-II teaching, found online, not in our scans; check against the book if you have that chapter.
- **G. The chord tutor** stays the place to read about a chord; "Not right?" shows the readings list, best first, with equal readings shown as both.
