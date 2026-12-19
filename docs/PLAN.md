# Plan

Each item below is one pull request. Work from top to bottom, because later items depend on earlier ones.

**Order changed on 19 December 2026:** lessons come first, so PRs 12 to 14 are built before PRs 7 to 11. The numbers stay the same.

**Added on 19 December 2026:** PRs 22 to 24. PR 22 is built next, before PR 10.

**First usable release = Phases 0 to 3:** guitar stages 1 to 3, piano stages 1 and 2, three chord charts and five full scores.

**Guitar first, from 19 December 2026:** the owner wants the guitar side nearly finished before more piano work. New piano lessons and piano parts wait.

## Phase 0: Foundations

- [x] **PR 1. Project setup** (`chore/project-setup`)
  Vite, React, TypeScript strict, Tailwind, router, lint, unit tests and a CI workflow with a job named `build`. Also add `.github/pull_request_template.md` from the checklist in [CONTRIBUTING.md](../CONTRIBUTING.md).
  *Done when:* CI passes and an empty page loads. **Owner step after merge:** make `build` a required check on `main`.
- [x] **PR 2. Design system and app shell** (`feat/app-shell`)
  Colours, fonts, light and dark themes, navigation, the instrument switch and motion tokens from [DESIGN.md](DESIGN.md).
  *Done when:* the shell works on phone and desktop, by keyboard and with reduced motion.
- [x] **PR 3. Music core** (`feat/music-core`)
  Pure functions for notes, chords, inversions, transposing and capo. Chord shape data for the stage 1 to 3 chords.
  *Done when:* tests cover sharps, flats, slash chords and the capo examples in [SONG_CONTENT.md](SONG_CONTENT.md).

## Phase 1: Diagrams and sound

- [x] **PR 4. Chord diagram and fretboard** (`feat/guitar-diagrams`)
  Finger numbers, open and muted strings, barre, left-handed mode.
- [x] **PR 5. Piano keyboard and hands** (`feat/piano-diagrams`)
  Keys, note names, finger numbers, left and right hand.
- [x] **PR 6. Audio engine** (`feat/audio-engine`)
  One transport, metronome, count-in, tempo, chord playback for both instruments, strumming arrows.
  *Done when:* diagrams stay on the beat through a tempo change and after the tab has been in the background.

*Phase 1 is done when* a `/lab` page shows every diagram moving in time with the metronome.

## Phase 2: Songs

- [x] **PR 7. Song format and library** (`feat/song-library`)
  Zod schema, build-time validation, search, and filters for instrument, stage and type. Song unlocks, worked out from finished lessons.
- [x] **PR 8. Chord chart player** (`feat/chord-chart-player`)
  Sections, moving chord timeline, next-chord preview, loop, slow-down, transpose, capo and easy version.
- [ ] **PR 9. First three chord charts** (`content/first-chord-charts`)
  Yellow, Thinking Out Loud, Photograph.
  All three are in the app as drafts, as a practice loop of the main chords.
  *Done when:* the owner has played each one against the recording and marked it `verified`.
- [x] **PR 10. Full score player** (`feat/full-score-player`)
  Notation with guitar tab, drawn by alphaTab and moved by our own clock. The trial is in [ARCHITECTURE.md](ARCHITECTURE.md#full-scores). Piano shows the right hand only. The left hand comes with the next piano work.
- [x] **PR 11. First five full scores** (`content/first-full-scores`)
  Ode to Joy, Twinkle Twinkle Little Star, Amazing Grace, Greensleeves, Happy Birthday. The last four have a guitar part only. All are drafts until the owner has played them through.

## Phase 3: Learning paths

- [x] **PR 12. Path engine** (`feat/learning-path`)
  Path map, lesson page, stage checks, progress saved on the device, export and import of progress.
- [x] **PR 13. Guitar stages 1 and 2** (`content/guitar-stages-1-2`)
- [x] **PR 14. Piano stages 1 and 2** (`content/piano-stages-1-2`)
- [x] **PR 15. Guitar stage 3** (`content/guitar-stage-3`)
  Eleven lessons, with strumming rhythms, three-beat bars, a capo, a song map and a first whole song. The song, Morning Road, is our own.
- [x] **PR 22. Logo and phone landscape** (`feat/logo-and-landscape`)
  A logo for the header, the browser tab and the phone's home screen. A landscape layout for the song and lesson players.
  *Done when:* on a phone held sideways, the timeline, the main diagram and the controls are all visible while music plays, and the app can be added to the home screen.
- [x] **PR 23. Colour themes** (`feat/colour-themes`)
  A choice of music-inspired colour themes in Settings, following the rules in [DESIGN.md](DESIGN.md). The owner chose the colours on 19 December 2026.
  *Done when:* every theme passes the contrast checks in light and dark, and the choice applies from the first paint.
- [x] **PR 26. New themes** (`feat/new-themes`)
  Five new themes in place of the first five. Each changes the colours, shapes, icons, pictures and movement of every page, as described in [DESIGN.md](DESIGN.md#themes).
  *Done when:* every theme passes the contrast and accessibility checks in light and dark, and fits a screen 360 px wide.
- [x] **PR 27. Rhythms for songs** (`feat/song-rhythms`)
  Drum beats for every song, more strumming and piano rhythms, and a rhythm to start with for our own songs.
  *Done when:* the drums stay on the beat, and can change while the music plays.
- [ ] **PR 16. Release** (`chore/release`)
  Hosting, offline support, accessibility and speed checks, and a full run on a real phone.
  Offline support, the security policy and the checks are done. The app is live at https://pickandkeys.vercel.app. Still to do by the owner: the phone check in [RELEASE.md](RELEASE.md).
  *Done when:* the app is live and every line of the phone check is ticked.

## Phase 4: After the first release

- [x] **PR 17. Guitar stage 4** (`content/guitar-stage-4`)
- [x] **PR 18. Guitar stage 5** (`content/guitar-stage-5`)
- [ ] **PR 25. Piano stages 3 to 5** (`content/piano-stages-3-5`)
  Waits until the owner is ready to go back to piano. Includes the left hand in full scores, and piano parts for the four scores that have none.
- [ ] **PR 19. Play along with a recording** (`feat/play-along`)
  Link to the official recording. Tap on the first beat to start the chart, and tap again to bring it back in time.
- [ ] **PR 20. Import your own files** (`feat/import`)
  MusicXML and ChordPro, stored only on the user's device.
- [x] **PR 21. Guitar tuner** (`feat/tuner`)
  Shows the note, and whether to tighten or loosen the string. Microphone pitch detection, processed on the device.
- [ ] **PR 24. Listen to the student** (`feat/listen`)
  Uses the tuner's pitch detection to check what the student plays, as described in [PRODUCT.md](PRODUCT.md#listening-to-the-student). Start with a trial: record how often it is right for single notes and for chords, on a real guitar and a real piano. Then build only the parts that are reliable.
  *Done when:* the trial results are in [ARCHITECTURE.md](ARCHITECTURE.md), and a student can play *Ode to Joy* and see which notes matched.

## Later

Ideas go here, not into a current pull request: a metronome and a chord finder on the Tools page, teacher view with several students, MIDI keyboard input, ukulele and bass.

More full scores, after the first five. Check each one's rights as described in [SONG_CONTENT.md](SONG_CONTENT.md) before adding it.

| Song | Origin | Watch out for |
|---|---|---|
| Für Elise (opening) | Beethoven, published 1867 | Needs our own simplified version |
| Silent Night | Music by Franz Gruber, words by Joseph Mohr | Use John Freeman Young's 19th-century English words. Newer translations may be protected |
| Jingle Bells | James Pierpont, 1857 | The 1857 chorus tune differs from today's. Find an old source for the version people know |
| Canon in D | Pachelbel, first published 1919 | Do not copy modern piano arrangements |
| House of the Rising Sun | Traditional, recorded in 1933 | Do not copy The Animals' 1964 arrangement |

## Decisions

| Decision | Choice | Can it change? |
|---|---|---|
| Name | Pick & Keys, after the logo. Chosen by the owner on 19 December 2026. The repo and the storage on the device keep the first name, `LearnMusic` | Yes, but a new web address loses saved progress |
| Accounts | None. Progress stays on the device | Yes, if a teacher view is added |
| Hosting | Vercel, as the app is fully static. Chosen by the owner on 19 December 2026 | Yes. Progress does not follow to a new address |
| Full score library | alphaTab, for drawing only. The trial is in [ARCHITECTURE.md](ARCHITECTURE.md#full-scores). | No |
| Code licence | **Open.** Without one, the code is public to read but not licensed for reuse | Owner to decide |

## Risks

| Risk | What we do about it |
|---|---|
| Animation drifts from the sound | One audio clock drives everything. Tested in PR 6 |
| Wrong chords in a song | Songs stay `draft`, with a visible label, until someone plays them through |
| Copyrighted material gets in | Schema has no lyrics or melody fields for chord charts, and the pull request checklist asks |
| Full score library is heavy | Loaded only on full score pages. It adds about 617 kB there |
| Sound blocked on phones | Audio starts only after a tap, and is tested on a real iPhone |
| The app says a correct note is wrong | Trial before building PR 24. When it is not sure, it says so and never marks the note wrong |
| Scope grows | The release line is the end of Phase 3 |
