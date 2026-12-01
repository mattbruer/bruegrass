# Handoff: the chord-scale work (written 2026-12-01)

Paste this to start the new chat, or say "read docs/theory/handoff-chord-scale-work.md".

## The goal

The app should read every chord in a song the way a Berklee-trained musician does. Work out the chord's **function** first (key chord, borrowed from a named parallel mode, secondary dominant V7/x, subV7/x, related IIm7, passing diminished, pivot chord). Then take that function's scale from the **book**. Counter-lines, harmony parts, the chord tutor and "chords that fit" should all use this one answer. A counter-line over an out-of-key chord (V7/II, subV) currently gets the wrong scale. That is the thing to fix.

## Rules already decided (don't re-litigate)

- **The Berklee book is the only authority for scales.** The rows are in `src/lib/arranger/theory/chordScaleBook.js`, from the scans in `reference/Matt` (gitignored). If any other rule (e.g. `scaleToPlay.js`'s "parent scale with the chord's notes swapped in") gives a different scale from the book, that rule is wrong. Where the book has no row, say so; don't invent one.
- **One analysis per song, read once**, as a `$derived` in state, like everything else in the "song is read once" rule in CLAUDE.md. Nothing else works out a function or scale for itself. Function → book row → scale. Counter-lines, harmony and the tutor take it as a parameter.
- **The user's mark wins** everywhere (`A7{V7/V}` in the chart, `chart/analysisMarks.js`).
- **My unaided analysis is not trustworthy.** My Autumn Leaves analysis got an F. The user's corrected analyses of real lead sheets are the answer key. Build tests from those, and ask for their answer or corrections; don't fill gaps with confident guesses.
- **Read chords by key centre**, not only chord by chord (the draft plan was corrected for this after the Autumn Leaves answer keys).
- Layers: theory logic is plain `.js`, never imports `.svelte.js` state. No migrations. Code the user can read: small named functions, few comments.

## Where things are

- Drafts from this morning, **not yet reviewed by the user**:
  - `docs/theory/chord-analysis.md`: the analysis plan, with open decisions at the end.
  - `docs/theory/chord-scale-table.md`: every chord's scale in C, each row marked book / rule / practice.
- `docs/theory/chord-scales.md`: the rules from the book. `docs/theory/applying-the-theory.md`: how they apply to a melody. This is the user's spec; change it with the user before changing the rules.
- Code in `src/lib/arranger/theory/`:
  - `analyzeProgression.js`: current function analysis
  - `functionLabels.js`, `rootMotion.js`, `modes.js`, `chordFamily.js`: its pieces
  - `chordScaleFor.js` and `chordScaleBook.js`: the book lookup
  - `scaleToPlay.js` and `chordScales.js`: older rule-based scale pickers. `chordScales.js` (harmony) still picks by root alone.
  - `chordsThatFit.js`, `chordLesson.js`
- The chord tutor is `components/chordTutor/`; "Not right?" correction is `CorrectReading.svelte`.
- `todo.json` has two related items: the counter-line next step, and "chord tutor and harmony parts read the Berklee tables (`chordScaleFor`) so there's one place for chord scales".
- Counter-lines (`melody/counterpoint/`) just went public (commit 4ab5c7a). They are not yet tried by ear with the corrected scales.

## Suggested first moves

1. Read the two draft docs. Walk the user through the open decisions at the end of `chord-analysis.md`. Get answers before writing code.
2. Get the answer keys: ask which tunes they want as test cases (Autumn Leaves first, plus a bluegrass tune with a V7/II). Record each as a test with the expected function and scale per chord.
3. Build the single analysis in state; make `chordScaleFor` the one lookup; switch counter-lines, harmony parts and the tutor onto it. Remove or reduce `scaleToPlay.js` and `chordScales.js` so there's one place.
4. Check with a throwaway Node script first (no test runner yet), then by ear in the browser.
