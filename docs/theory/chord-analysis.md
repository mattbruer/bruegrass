# Reading chords by function (draft spec)

**Draft, 2026-12-01, for you to mark up.** No code follows it yet. The decisions at the end are open until you answer them.

Chord-scale theory is the bedrock. Bluegrass lines, harmony parts and, later, jazz soli all stand on it. Every chord is also a scale, and which scale it is depends on what the chord is _doing_. So the app first reads each chord's function the way a Berklee-trained musician would, then takes that function's scale from the book. Most songs are plain diatonic bluegrass and will read trivially. The same rules have to hold up on a Real Book tune.

Sources are marked as in the other theory pages: **(book p. n)** is Lowell & Pullig (tables in [chord-scales.md](chord-scales.md)); **(ours)** is an assumption to check by ear or against the scans.

## The big picture

```
chart + tune ──► one analysis per song ──► each chord: its readings, best first
                                              │
                         your mark wins ──────┤
                                              ▼
                                  the reading's book row = its scale
                                              │
            counter-lines · harmony parts · chords that fit · Roman display
```

- **One analysis, read once per song**, like everything else in "the song is read once": a `$derived` in state, recomputed when the chart, the key or the tune changes. Nothing else works out a chord's function or scale for itself.
- **The book is the only source of scales.** If any rule gives a different scale from the book, the rule is wrong. A function with no book row says so plainly (decision B).
- **Your reading always wins**, everywhere the chord is used.

## 1. What a reading is

For every chord place in the chart, in play order:

| Field        | Example (E7 → Am in G)                  | Notes                                                                                             |
| ------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------- |
| function     | V7/II                                   | the label, as the Roman display shows it                                                          |
| kind         | secondary dominant                      | key chord, borrowed, secondary dominant, subV, related II, diminished, unresolved dominant, modal |
| key          | G major                                 | the key it's read in (the chart's `[K:]`, or a pivot's other key)                                 |
| from         | —                                       | for a borrowed chord, the mode it's borrowed from ("G Aeolian")                                   |
| group        | (IIm7 V7)/II with the Bm7 before it     | a II–V read as one unit, when there is one                                                        |
| scale        | Mixolydian ♭13, p. 20                   | the book row: chord tones, tensions (T), approach notes (S)                                       |
| why          | "falls a fifth to Am, a minor chord"    | one plain sentence                                                                                |
| alternatives | other readings, each with its own scale | best first; this is what you pick from when you disagree                                          |

The scale is part of the reading, not something looked up later. So "which reading" and "which scale" can never disagree.

## 2. How a chord is read

Each step that applies adds a reading. The first one found is the default, and the rest become alternatives.

1. **Your mark.** A reading you've written in the chart (section 5) is the answer. The others are still worked out and offered.
2. **The key center it's in (corrected 2026-12-01, from your Autumn Leaves answer key).** A chord is read in its **local key center**, not the song's one key. Key centers are found from their cadences: a II–V(–I) names its key, even when the I never arrives (a deceptive II–V is still "II–V in C"). Chords between cadences belong to the key center around them. Relative keys are separate key centers: Autumn Leaves is II–V–I–IV in G, then IIm7♭5–V–Im in E minor, not IV-7 ♭VII7 ♭IIImaj7 ♭VImaj7 in E minor. The scale then comes from that local key (Am7 is II in G: Dorian; Cmaj7 is IV in G: Lydian; the turnaround's D-7 G7 is II–V in C: D Dorian, G Mixolydian, not a subV). A written `[K:]` or your mark overrides.
3. **Diminished 7ths** (book p. 23): passing (a half step below the next root), chromatic (♭III°7 → IIm7), or auxiliary (on the same root as the chord it decorates).
4. **Dominants that fall a fifth** (book pp. 19–20). This covers any dominant-quality chord, and a plain major triad that isn't in the key and falls a fifth (D → G in C is V/V).
   - Going to I: the primary V7, scale picked from the tensions in its symbol (p. 19). In a minor key, the V7 rows on p. 17.
   - Going to any other chord: V7/x. If the target has a major 3rd, the scale is Mixolydian. If it has a minor 3rd, a ♭13 scale: V7/II takes Mixolydian ♭13, V7/III and V7/VI take Mixolydian ♭9 ♭13 (p. 20).
   - **Chains** (extended dominants, E7 → A7 → D7 → G): each one is V7 of the next, and the scale follows the same 3rd rule. Here every target has a major 3rd, so every link is Mixolydian. (ours: the book's rule applied to a dominant target)
   - **Targets outside the key** (a V7/♭VI): read the same way, by the target's 3rd. (ours, the same rule)
   - Tensions written in the symbol (D7♭9, D7♯11) still pick the p. 19 scale that holds them, as now.
5. **Dominants that slide down a half step**: subV7/x, always Lydian ♭7 (pp. 20–21). This needs the 7th; a plain triad sliding down is not a subV.
6. **The related II.** A minor 7th or m7♭5 chord whose root is a fifth above a dominant reading (from steps 4 or 5) is that dominant's II. The two are grouped as **(IIm7 V7)/x**. Bm7 E7 → Am in G is (IIm7 V7)/II.
   - A related II that is also a key chord (Am7 D7 → G) keeps its key reading as the default, with the related-II reading offered (as now).
   - **Its scale:** the book tables I have don't list one (decision F).
7. **Key chords** (book p. 16 major, p. 17 minor). A triad uses the seventh-chord row on the same root, its 7th becoming a tension (as now).
8. **Borrowed chords, modal interchange** (book p. 18):
   - Name it by the parallel mode it comes from, looking in this order: in a major key Aeolian first, then Dorian, Phrygian, Mixolydian, Lydian, Locrian, harmonic minor, melodic minor. In a minor key Dorian first, then major (as `modes.js` does now).
   - **The mode's name is the explanation, not the scale.** The scale is the p. 18 row. C Aeolian's E♭maj7 in C is "♭IIImaj7, borrowed from C Aeolian", and its scale is **Lydian** (p. 18), not E♭ Ionian. This is exactly where the tutor's rule went wrong.
   - In a minor key, borrowing from major uses the p. 16 rows.
9. **Dominants that don't resolve** (pp. 21–22): I7 Mixolydian (blues I7♯9: the blues row), III7 Mixolydian ♭13, every other root Lydian ♭7.
10. **Nothing fits:** the chord's numeral, the key's notes around its own, marked as having **no book row** (decision B).

**Modal keys** (book p. 24). A tune in a mode (Old Joe Clark in A Mixolydian, written `K:Amix`) reads its chords against that mode. Its ♭VII is a key chord, not a borrowed one, and there are **no approach notes**: the mode's characteristic note is used freely. (book p. 24; the app knows modal keys now, so this can be used)

## 3. When a chord can be heard more than one way

This is normal, not an error. Each chord keeps every reasonable reading, best first. The common cases:

| Case                    | Example (in G)               | Default                                  | Also offered                                          |
| ----------------------- | ---------------------------- | ---------------------------------------- | ----------------------------------------------------- |
| Key chord or related II | Am7 → D7 → G                 | IIm7 (Dorian)                            | IIm7/V… only when the D7 is itself V7/x               |
| Which parallel mode     | B♭ in G                      | ♭III from G Aeolian                      | from G Dorian, G Phrygian (same p. 18 row either way) |
| Minor IV                | Cm in G                      | IVm7 row, Dorian (p. 18)                 | IVm6 row, melodic minor (p. 18)                       |
| Pivot into a new key    | Em in a move from G to D     | VIm in G (the key written where it sits) | IIm in D                                              |
| Dominant scale          | D7 → G with a B♭ in the tune | decided by the melody (section 4)        | the other p. 19 rows                                  |

Rule for ties: **resolution beats colour.** A chord that moves somewhere (a dominant, a subV, a II–V) is read by where it goes before it is read as borrowed or unresolved. Then the key's own reading, then the plainest borrowed one. (ours, standard Berklee practice)

## 4. The melody as a tiebreaker

A chord scale must hold the melody's **target notes** (book pp. 11–14, 106; which notes count is `noteRoles.js`, section 3 of [applying-the-theory.md](applying-the-theory.md)). So the tune can choose between readings:

- **Within one function, the melody picks the scale.** A D7 → G with B♭ held over it is not Mixolydian. It takes the p. 19 row that holds a ♭13 (Mixolydian ♭13), exactly as the book says the melody decides V7's scale (p. 19).
- **Between functions, the melody only reorders.** A reading whose scale turns a target note into an approach note or an outside note moves down the list, but it is never thrown away (decision E).
- **Approach notes don't count**, including chromatic ones. That matters for jazz lines full of chromatic approaches: they must not drag the analysis around.
- A target note outside every reading's scale is flagged ("the tune's F♮ isn't in any scale for this D7"). It doesn't silently pick something.

## 5. Your override

You can already write a reading after a chord: `A7{V7/V}` (`chart/analysisMarks.js`). It would be extended so you can also name the **mode** or the **scale**, and the **key** for a pivot:

- `Bb{bIII, Dorian}`: borrowed from G Dorian rather than Aeolian.
- `D7{V7, Mixolydian b13}`: the function, plus which book row.
- `Em{IIm, in D}`: a pivot, read in the new key.

The exact spelling is decision C. Whatever you write wins in every place the chord is used: counter-lines, harmony parts, chords that fit, the display. If you name a scale that isn't a book row for that function, the app keeps it and says so.

## 6. Who uses it, and what goes

**Uses the one analysis** (taking it as a parameter, per the layers rule):

- Counter-lines. Today they never pass the next chord, so every secondary dominant gets the unresolved-dominant scale, and minor keys are read as major. Folk ignores chord scales entirely.
- Harmony parts. `chordScales.js` picks by root alone.
- Chords that fit, passing chords.
- The Roman display and the chord dialog.

**Goes:**

- `scaleToPlay.js`: its rule isn't the book.
- The root-only choice in `chordScales.js`.
- `chordScaleFor.js`'s own function detection. It becomes "function → book row" only.

**Known differences today** (tutor rule vs book, found by reading the code, not by ear):

| Chord (in G)              | Tutor gave        | Book says                            |
| ------------------------- | ----------------- | ------------------------------------ |
| F7, borrowed ♭VII7        | F Mixolydian      | Lydian ♭7, p. 18                     |
| B♭maj7, borrowed ♭IIImaj7 | B♭ Ionian         | Lydian, p. 18                        |
| Gm7, borrowed Im7         | G Aeolian         | Dorian, p. 18                        |
| B7 → Em, V7/VI            | Phrygian dominant | Mixolydian ♭9 ♭13, ♯9 allowed, p. 20 |

## 7. The test progressions

The judge of "is it smart". Each case is a progression, a chord in it, the expected reading and the book scale. They live as real tests, not a scratch script. You add any case the app gets wrong. A first set, in G unless marked:

| Progression              | Chord  | Reading                       | Scale                                 |
| ------------------------ | ------ | ----------------------------- | ------------------------------------- |
| G E7 Am D7 G             | E7     | V7/II                         | Mixolydian ♭13, p. 20                 |
| G A7 D G                 | A7     | V7/V                          | Mixolydian, p. 20                     |
| G B7 Em                  | B7     | V7/VI                         | Mixolydian ♭9 ♭13, p. 20              |
| G G7 C                   | G7     | V7/IV                         | Mixolydian, p. 20                     |
| Bm7 E7 Am7 D7 G          | Bm7 E7 | (IIm7 V7)/II                  | (decision F), Mixolydian ♭13          |
| E7 A7 D7 G               | E7, A7 | chain: V7/V/V, V7/V           | Mixolydian each                       |
| Am7 A♭7 G                | A♭7    | subV7                         | Lydian ♭7, p. 20                      |
| G B♭ C G                 | B♭     | ♭III, borrowed from G Aeolian | Lydian, p. 18                         |
| G F G                    | F7     | ♭VII7, borrowed               | Lydian ♭7, p. 18                      |
| G Cm G                   | Cm     | IVm, borrowed                 | Dorian, p. 18 (melodic minor offered) |
| G C7 G                   | C7     | IV7, doesn't resolve          | Lydian ♭7, p. 22                      |
| G7 C7 G7 (blues)         | G7     | I7                            | Mixolydian, p. 21                     |
| C C♯°7 Dm7 (in C)        | C♯°7   | passing ♯I°7                  | p. 23                                 |
| A G A (in A Mixolydian)  | G      | ♭VII, a key chord             | modal, no approach notes, p. 24       |
| Em Am B7 Em (in E minor) | B7     | V7                            | p. 17 rows, by the melody             |

Real Book cases (pivots, backdoor ♭VII7, (II–V)/♭VI, long chains) are added once the bluegrass set passes.

## 8. Beyond this, with seams left for it

Not now. The analysis is shaped so these are additions, not rewrites:

- **Jazz soli from a melody:** voicing each target note in its chord scale and each approach note as the book's pp. 11–14 describe. `noteRoles.js` already tells them apart.
- **Finding key changes without `[K:]`:** spotting a tonicization from its cadence. Until then, a written `[K:]` or your mark decides.
- **Brackets under II–Vs** on the strip, drawn from the `group` field.

## Open decisions

My recommendation is listed first in each.

- **A. Naming the mode of a borrowed chord**, when several parallel modes hold it: the first in the order in step 8, the others offered. The scale is the same p. 18 row either way.
- **B. A function with no book row:** (a) use the scale of the mode it comes from, flagged "not from the book", or (b) leave it for you to name. Before choosing, I'll check the scans for rows not yet in the data.
- **C. How the override is written:** `{function, scale}` and `{function, in key}` as in section 5, or a separate mark for the scale.
- **D. Pivot chords:** read in the key written where the chord sits, with the other key's reading offered. Automatic key finding comes later.
- **E. How far the melody can go:** it picks the scale within a function and reorders readings, but never replaces your mark or removes a reading.
- **F. The related II's scale:** Dorian for IIm7/x and Locrian for IIm7♭5/x is the usual Berklee answer, but I haven't found it in the scanned tables. Check the scans, or decide it as ours.
- **G. The chord tutor dialog:** keep it as the place for "Not right?" and the readings list, or replace it with a short readings list on tap.
