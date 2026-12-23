# Plan

Each item below is one pull request. Work from top to bottom, because later items depend on earlier ones.

**Order changed on 19 December 2026:** lessons come first, so PRs 12 to 14 are built before PRs 7 to 11. The numbers stay the same.

**Added on 19 December 2026:** PRs 22 to 24. PR 22 is built next, before PR 10.

**Added on 20 December 2026:** PRs 38, 39 and 40, asked for by the owner.

**First usable release = Phases 0 to 3:** guitar stages 1 to 3, piano stages 1 and 2, three chord charts and five full scores.

**Guitar first, from 19 December 2026:** the owner wants the guitar side nearly finished before more piano work. New piano lessons and piano parts wait.

**Piano again, from 22 December 2026:** the owner asked for the piano work. PR 25 is split into PRs 41 to 45, built in that order.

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
  Notation with guitar tab, drawn by alphaTab and moved by our own clock. The trial is in [ARCHITECTURE.md](ARCHITECTURE.md#full-scores). Piano showed the right hand only until PR 41 added the left.
- [x] **PR 11. First five full scores** (`content/first-full-scores`)
  Ode to Joy, Twinkle Twinkle Little Star, Amazing Grace, Greensleeves, Happy Birthday. The last four had a guitar part only until PR 42. All are drafts until the owner has played them through.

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
- [x] **PR 25. Piano stages 3 to 5**
  Split into PRs 41 to 45 on 22 December 2026, and done with them.
- [x] **PR 41. Left hand in full scores** (`feat/piano-left-hand`)
  A tune can have a left hand, drawn on a bass staff. On piano the student plays the right hand, the left or both, and the keys mark each hand. *Ode to Joy* gets a left hand of our own, one low note a bar.
  *Done when:* both hands sound together, each note ends at its own time, and the written music lights the notes of the hands being played.
- [x] **PR 42. Piano parts for four scores** (`content/piano-scores`)
  Right-hand fingers and a simple left hand for *Twinkle Twinkle Little Star*, *Amazing Grace*, *Greensleeves* and *Happy Birthday*, an octave higher than on guitar. They stay drafts until the owner has played them. Three are ready at piano stage 3 and *Greensleeves* at stage 4, after the lessons that teach hands together, counting three beats and the bass staff.
- [x] **PR 43. Piano stage 3** (`content/piano-stage-3`)
  Eight lessons: hands together, simple left-hand patterns, Dm and Em, counting three beats, the transpose button, a song map and a first whole song, *Morning Road*. Chord practice can use both hands: the chord in the right and its bass note in the left.
- [x] **PR 44. Piano stage 4** (`content/piano-stage-4`)
  Seven lessons: inversions, smooth changes, D and A, E and Bm, the sustain pedal, the bass staff and a song with inversions, *Quiet River*. Chord practice can name the inversion of each chord, and the staff has a bass clef.
- [x] **PR 45. Piano stage 5** (`content/piano-stage-5`)
  Five lessons: broken chords, rhythm patterns, loud and soft, playing along and a set of three songs. Broken chords are a new piano rhythm, in lessons and in the songs' Set up, with "Soft and loud" beside it.
- [x] **PR 19. Play along with a recording** (`feat/play-along`)
  Link to the official recording. Tap on the first beat to start the chart, and tap again to bring it back in time. The speed of the three songs is not confirmed yet, so the student taps it first. This also helps the owner to check them for PR 9.
- [x] **PR 20. Import your own files** (`feat/import`)
  MusicXML and ChordPro, stored only on the user's device. A ChordPro file becomes a chord song with its words. A MusicXML file becomes a melody. 27 more guitar shapes, such as G7 and Cadd9, so that most songs have a picture for every chord.
- [x] **PR 21. Guitar tuner** (`feat/tuner`)
  Shows the note, and whether to tighten or loosen the string. Microphone pitch detection, processed on the device.
- [x] **PR 24. Listen to the student** (`feat/listen`)
  Uses the tuner's pitch detection to check what the student plays, as described in [PRODUCT.md](PRODUCT.md#listening-to-the-student). Start with a trial: record how often it is right for single notes and for chords, on a real guitar and a real piano. Then build only the parts that are reliable.
  The owner played the guitar trial on 22 December 2026. Single notes were reliable and chords were not, so only single notes are built: "Listen as I play" on a guitar full score, at the student's own pace. The piano trial is under "Later".
  *Done when:* the trial results are in [ARCHITECTURE.md](ARCHITECTURE.md), and a student can play *Ode to Joy* and see which notes matched.

## Phase 5: Redesign

Added on 19 December 2026. The design is in [DESIGN.md](DESIGN.md). The spec, the mock-ups and the original drawings were deleted when the last item was built, and are in the Git history. Build in this order. Each item must leave the live app looking finished.

- [x] **PR 28. Redesign spec** (`docs/redesign`)
  The target design, the mock-ups, this phase and the prompt.
- [x] **PR 29. Six music themes and new type** (`feat/new-look`)
  Surf, Jazz club, Concert hall, Synthwave, Campfire and Record shop: the colours, the three page gradients and the background pictures. Also the Anybody font, `ChordName`, plain buttons and corners, the theme tiles and Lights in Settings, and a theme for each instrument. Old colour names point at the new ones. `Scene`, `Motif` and the five old themes go.
  *Done when:* every page looks right in all six themes, light and dark, the new contrast checks pass at both ends of each gradient and over the pictures, and a student's old theme carries over.
- [x] **PR 30. The neck and the keyboard** (`feat/neck-and-keys`)
  `Neck` and `Keys`, upright and sideways, with inlays, lit strings and left-handed mode. Chord diagrams and the fretboard move from the plain `lane` panel they got in PR 29 onto wood. The piece of neck or keyboard below the theme tiles in Settings.
  *Done when:* `/lab` shows each part in every theme, and lessons still read clearly.
- [x] **PR 31. Learn page** (`feat/learn-page`)
  The path as a neck or keyboard, in place of Home and Path. Four items in the navigation, and links in the header on desktop. Old `/path` links still work.
  *Done when:* a student can start, carry on, repeat or skip ahead on both instruments, and done, next and later can be told apart without colour.
- [x] **PR 32. Progress** (`feat/progress`)
  Coming back from a lesson, the Land, Open and Ring animations, the end of a stage, and All stages at `/stages`. The separate finish screen goes.
  *Done when:* finishing a lesson shows the note land once and not on a reload, and the whole guitar course fits on a 390 by 844 screen.
- [x] **PR 33. Song player** (`feat/song-player`)
  `Lane` and `SongParts`, the neck or keyboard across the screen, the Set up panel, and the sideways and desktop layouts. Lessons with a player use the same parts. Full scores move onto the lane.
  *Done when:* marigold appears only on the lane and on the neck or keys, and `/lab` still measures sound and picture within 25 ms.
- [x] **PR 34. Lessons** (`feat/lesson-look`)
  Phase buttons, Next buttons that say what comes next, and strings that can be played by touch.
  *Done when:* every lesson opens with its steps in the right order, including `guitar-1-06` and `piano-1-02`.
- [x] **PR 35. Songs and tuner** (`feat/songs-and-tuner`)
  Songs grouped by how close the student is, with chords shown as learned or still to learn. The tuner on the neck.
  *Done when:* the groups match the finished lessons on both instruments, and unchecked songs still say so.
- [x] **PR 36. Theme animations and stage tunes** (`feat/theme-animations`)
  The six theme animations, the stage tune, the movement of the background pictures, and the Zoom, Swap, Repaint, First strum and Learned animations.
  *Done when:* each runs at 60 frames a second on a mid-range phone, stops when the page is left, and has a still version for reduced motion.
- [x] **PR 38. With capo mode** (`feat/with-capo`)
  Asked for by the owner on 20 December 2026. One switch on a chord song, on guitar, for playing it with or without a capo, as described in [PRODUCT.md](PRODUCT.md#with-or-without-a-capo). It adds the shapes for B, F# and C#m, so that every song works both ways in its own key.
  *Done when:* the switch changes the shapes and the capo fret but not the key that sounds. If the app has no diagram for a chord without the capo, it says so and never shows a wrong shape.
- [x] **PR 39. A sound when the instrument changes** (`feat/switch-sound`)
  Asked for by the owner on 20 December 2026. Pressing Guitar plays one very short string, and pressing Piano one very short key, through the same audio as the rest of the app.
  *Done when:* each change plays one sound, opening the app plays none, and the switch still works at once if sound is blocked.
- [x] **PR 40. Reset progress** (`feat/reset-progress`)
  Asked for by the owner on 20 December 2026. A button in Settings that removes every finished lesson and stage check, on both instruments, after a question that says what will go. Settings stay, and a file saved earlier can still be opened.
  *Done when:* Learn starts at the first lesson again, also after a reload, and nothing goes without a second press.
- [ ] **PR 37. Finish the redesign** (`chore/finish-redesign`)
  Remove the old colour names and unused code. Check every screen against the checklist in [DESIGN.md](DESIGN.md#checking-a-screen). Draw the app icon again in the new colours. Move the last rules into `DESIGN.md`, then delete the redesign spec, its prompt, the mock-ups and the original drawings.
  Still to do by the owner: the phone check in [RELEASE.md](RELEASE.md). The full score page is below 90 on some runs, as [ARCHITECTURE.md](ARCHITECTURE.md#tests) explains.
  *Done when:* Lighthouse is still 90 or more for performance and 100 for accessibility, and the phone check in [RELEASE.md](RELEASE.md) passes again.

## Later

Ideas go here, not into a current pull request: a metronome and a chord finder on the Tools page, teacher view with several students, MIDI keyboard input, ukulele and bass.

For a student's own files: chords that last half a bar or two bars, a choice of part in a MusicXML file, its chord names, and 9 or 12 beats in a bar.

Listening, after PR 24: run the trial on a piano, and add the piano part. Make the trial ignore a small sound before a strum, then try chords again on a guitar. Measure the microphone's delay, then check timing while the music plays. Listen in lessons that play a melody, such as `guitar-1-07`.

Wider piano keys to tap on a phone in *Find C* (`piano-1-02`). It shows two octaves, so a white key is about 24 px wide there and a black one 16 px.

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
| Design | The instrument is the interface, as in [DESIGN.md](DESIGN.md). Six music themes, with background pictures and three gradients, replace the first five. Chosen on 19 December 2026 | Yes |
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
| The app says a correct note is wrong | The trial for PR 24 decided what to build. When it is not sure, it says so and never marks the note wrong. A note whole octaves out is "not sure" |
| Scope grows | The release line is the end of Phase 3 |
