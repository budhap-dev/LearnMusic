# Architecture

A static web app. There is no server and no database. Content is checked when the app is built, and progress and settings are stored in the browser.

```mermaid
flowchart LR
  subgraph Build
    C[content/ JSON] --> V[Validate with Zod] --> G[src/generated]
  end
  subgraph Browser
    G --> P[Path and lessons]
    G --> S[Song player]
    T[Transport: audio clock] --> A[Sound]
    T --> D[Diagrams]
    M[Music core] --> D
    M --> A
    P --> D
    S --> D
    P <--> I[(IndexedDB: progress and imports)]
  end
```

## Stack

| Need | Choice | Licence |
|---|---|---|
| App | React 19, TypeScript strict, Vite | MIT, Apache-2.0 |
| Styling | Tailwind CSS 4 with CSS variables | MIT |
| Routing | React Router | MIT |
| Animation | CSS for interface transitions, plain SVG for diagrams. Add Motion only if CSS is not enough | MIT |
| Sound and timing | Tone.js | MIT |
| Music theory | Tonal, wrapped by `src/music/` | MIT |
| Full scores | alphaTab for drawing only. See [Full scores](#full-scores) | MPL-2.0 |
| Storage | Dexie over IndexedDB for progress and imports. `localStorage` for settings, so the theme is right from the first paint. A script in `index.html` applies it, and must agree with `src/storage/preferences.ts` | Apache-2.0 |
| Fonts | Fontsource packages, served from the app | OFL-1.1 |
| Validation | Zod | MIT |
| Tests | Vitest, Testing Library, Playwright, axe | MIT, Apache-2.0, MPL-2.0 |

ChordSheetJS is GPL-2.0, so we do not use it. ChordPro import needs only a small parser of our own.

Use npm and Node 24, set in `.nvmrc`. TypeScript stays on 6.0 until typescript-eslint supports version 7.

## Folders

```
content/
  songs/          one JSON file per song
  paths/          guitar.json, piano.json
  lessons/        one JSON file per lesson
  tunes/          public-domain melodies and original exercises, with their source
  chords/         guitar shapes and piano voicings
  schema.ts       the Zod schema for all of the above
public/           icons, and the manifest for adding the app to a home screen
scripts/          checks content, then writes it to src/generated/, and finishes the build
src/
  app/            router, layout, themes, background drawings
  music/          notes, chords, transposing, capo (pure functions)
  audio/          transport, metronome, instruments
  diagrams/       ChordName, Neck, ChordDiagram, ChordBox, Fretboard, Keys, Lane
  features/       path, lesson, songs, import, score, player, listen, tools, settings, lab
  storage/        settings, progress and imported files
  worker/         keeps the app on the device
e2e/              browser and accessibility tests
```

`music/` imports nothing from the rest of the app. `diagrams/` receives data through props and does not load content or play sound.

## Timing

This is the part most likely to go wrong, so it has firm rules.

- One `Transport` wraps Tone.js and is the only source of musical time. Import only its clock, as `src/audio/transport.ts` does. Importing `tone` itself loads every instrument and holds up a phone for a third of a second.
- Notes are scheduled slightly ahead on the audio clock.
- Diagrams read the transport's position on each animation frame and draw that state. They never count time themselves.
- Allow for the delay between scheduling a sound and hearing it, so the picture matches what the student hears.
- Changing tempo, looping or returning to a background tab must need no special handling in a diagram.
- Audio starts only after a tap or key press, as browsers require.
- `src/audio/output.ts` holds the one audio output and plays single notes on it. The transport uses the same output. A page that only needs a note imports this small file, as the transport brings 48 kB with it.
- The tune at the end of a stage is in `src/audio/tune.ts`. It schedules its notes on the same audio clock and tells the Learn page which one is being heard, without the transport. `useFinish` gets the sounds ready in the tap that ends the stage, because a browser allows sound only from a tap.
- Components read the position with the `useBeat` hook in `src/audio/hooks.ts`.
- The tuner reads the microphone in `src/audio/microphone.ts` and finds the note with the McLeod pitch method in `src/music/pitch.ts`. Tests check that it is within 4 cents on all six strings, using generated sound. It is for one note at a time and cannot read chords. Browsers allow the microphone only on HTTPS pages and on `localhost`.
- Chords are checked in `src/music/hearing.ts`. It measures how strongly each note from E2 to E6 sounds, compares that with what 24 major and minor chords would give, and answers "matched", "not sure" or "try again". On generated guitar and piano sounds it accepts the right chord and no wrong one among the ten tested, but it often misses one wrong finger. On a real guitar it was not reliable enough for lessons, as [Listening to the student](#listening-to-the-student) explains.
- `/lab/listening` is a trial on a real instrument. It asks for notes, chords and chords with one finger wrong, and gives results as numbers to copy or save. The numbers are raw, so new limits can be tried on them without playing again. It does not measure timing.
- A recording plays outside the app, so the student's taps say where it is. `src/audio/follow.ts` turns taps into a speed and a position with pure functions, in seconds on the audio clock. While following, the transport schedules nothing, and `beatNow()` works out the beat from the last tap. Diagrams notice no difference. A tap counts from the moment the finger goes down.
- Drum beats are data in `src/music/drums.ts`. The transport schedules them one beat at a time on the audio clock, so they can change while the music plays.
- Instrument and drum sounds are generated in `src/audio/tones.ts`, so there are no recordings to download or license. Their tuning is tested, because students tune to them.
- `/lab` shows every moving diagram and measures the gap between sound and picture. A browser test keeps it under 25 ms.

```ts
interface TransportState {
  status: 'stopped' | 'playing' | 'paused';
  bpm: number;
  metronome: boolean;
  drums: 'none' | 'soft' | 'simple' | 'busy';
}

beatNow(): number | null   // from 0, with fractions; negative in the count-in; null when stopped
```

## Full scores

**Trial on 19 December 2026:** alphaTab 1.9.0, tried with eight bars of *Ode to Joy* in Chromium and in WebKit, the engine behind Safari. Result: use it, for drawing only.

| Question | Result |
|---|---|
| Notation with guitar tab | Works |
| Piano grand staff | Works. Set `\displaytranspose 0`, or notes are drawn an octave too high |
| Colour themes | Works. The score sits on the dark lane, and `src/index.css` colours the drawing, so a theme change needs no new drawing |
| Cursor on our clock | Works with alphaTab's own player switched off. It gives the beat and position of every note, and we draw the cursor from `beatNow()` |
| Speed | Drawn in about 70 ms, or about 290 ms with the processor slowed six times |
| Loading cost | 304 kB of code and 313 kB for the Bravura music font, compressed. Nothing on other pages |

Rules that follow from it:

- Never use alphaTab's player, sounds or timing. They would be a second clock, and the sound files add about 1 MB.
- Load it only when a full score is opened.
- Use one long line that moves with the music. At 360 px wide, the page layout fits only one bar on a line.
- Its drawing has no text for screen readers, so add a description.
- Its licence allows use in this app. Keep the licence notices for alphaTab and Bravura (OFL-1.1) in `public/licenses/`, with the credit in Settings.

VexFlow is smaller, at 184 kB compressed before its font, but leaves line layout and reading scores to us. It stays the fallback.

How it is built, in `src/features/score/`: `tex.ts` turns a tune into alphaTex, `engrave.ts` is the only file that loads alphaTab, and `ScoreStrip.tsx` slides the drawing and lights the current note. If the library cannot be loaded, the lane shows the notes instead.

On piano, a tune with a `left` part is drawn on two staves, with the left hand on the bass staff. The student plays the right hand, the left or both, and the light follows the staves of the hands being played. Each piano event names its hand, so a new note stops only the last note of the same hand and a long note in the other hand rings on.

Not tried yet: a real phone.

## Listening to the student

**Trial on 22 December 2026:** the owner played through `/lab/listening` once on a real guitar, with a laptop's microphone in a quiet room. Each thing was played twice. These are the app's answers at the time, before the octave rule below.

| Part | Played | Right | Not sure | Wrong | Would have passed for a wrong one |
|---|---|---|---|---|---|
| Single notes, E2 to G4 | 23 | 20 | 1 | 2 | 1 of 138 checks |
| Chords: Em, G, C, D, A, E, Am, Dm | 16 | 8 | 2 | 6 | 2 of 112 checks |
| Chords with one finger wrong | 10 | 6 noticed | 3 | 1 accepted | |

What the numbers show:

- **Single notes are reliable.** Every note that matched was within 13 cents. Of the two called wrong, open string 1 (E4) was heard as E2, two octaves low, most likely because string 6 rang along. The other, A3, was heard as A♯3, which may have been the finger.
- **Chords are not reliable yet.** Three sounds were about ten times quieter than any strum, at a level of 0.004 to 0.006 against 0.023 to 0.081, and look like noise: the trial most likely started listening on a small sound, such as a hand on the strings, and moved on. Neither Dm held the notes of Dm, though the shape shown was right. Of the clean strums, Em, C, A, E and Am always matched, G was once too close to Em to call, and D was once just under the limit.
- **A wrong finger cannot be named.** A sus2 chord is one note from the minor chord, and Em7 is one note from Em, so these are close calls.
- Notes as quiet as the noise above, at 0.006, were still recognised. A loudness limit would not have kept the noise out without losing notes.

Rules that follow from it:

- Listen for single notes only, on guitar, and only between E2 and G4, the notes the trial covered. `triedOnGuitar` in `src/music/hearing.ts` says which notes those are. All five full scores fit.
- A note heard a whole number of octaves away is "not sure", never "try again". `noteVerdict` in `src/music/hearing.ts` decides, for the trial and for songs alike.
- The student plays at their own pace and the app waits on each note. Only "matched" moves on, so a knock heard as "not sure" cannot take a student's place. Timing is not checked, because the delay of the microphone has not been measured.
- No chords and no wrong fingers in lessons until the trial is run again with a fix for the noise.
- Piano needs a trial of its own first.

How it is built, in `src/features/listen/`: `useListening.ts` opens the microphone, notices each pluck and measures it, for the trial and for songs. `ownPace.ts` is the pure logic of waiting on each note. On a full score, "Listen as I play" stops the music, puts the controls of `Listening.tsx` in place of Play, and lights the note it waits on through `TunePlayer`'s `waitingOn`, so the score, neck and lane show it as they would while playing.

## Data

The song format is in [SONG_CONTENT.md](SONG_CONTENT.md).

`npm run content` checks `content/` and writes `src/generated/content.ts`. It runs before development, tests and builds. Besides the schema, it checks that every chord shape sounds the right notes. Only the fifth of a seventh chord may be missing, as in the usual C7. The app imports only types from the schema, so Zod is not downloaded by students.

```ts
type Instrument = 'guitar' | 'piano';

interface GuitarShape {
  chord: string;                  // "Bm7"
  name?: string;                  // "Small F", for a second shape of a chord
  frets: (number | 'x')[];        // string 6 to string 1
  fingers: (0 | 1 | 2 | 3 | 4)[]; // 0 = none
  barre?: { fret: number; from: number; to: number };
  level: 1 | 2 | 3 | 4 | 5;
}

interface PianoVoicing {
  chord: string;
  hand: 'left' | 'right';
  notes: string[];                // ["C4", "E4", "G4"]
  fingers: (1 | 2 | 3 | 4 | 5)[];
  inversion: 0 | 1 | 2;            // a right hand may have all three; a left hand has one
  level: 1 | 2 | 3 | 4 | 5;
}

interface Lesson {
  id: string;                     // "guitar-2-03"
  instrument: Instrument;
  stage: 1 | 2 | 3 | 4 | 5;
  title: string;
  teaches: string[];              // "chord:G", "technique:capo"
  steps: {
    phase: 'see' | 'hear' | 'slow' | 'in-time';
    title: string;
    text: string;                 // one or two short sentences
    tip?: string;
    show: Visual;                 // the one main picture, game or player
  }[];
}

interface Progress {
  lessonId: string;
  completedAt: string;
}
```

Lessons are JSON, not Markdown, because every step needs a picture that can be checked. `content/schema.ts` lists the kinds of `Visual`. To add a lesson, write its file, add its id to `content/paths/` and run `npm run content`. Its `summary`, of at most 50 characters, is the line the Learn page shows. That page loads only the titles, summaries and chords, not the whole lessons.

A finished lesson is saved first (`useFinish`). Its id then goes to the Learn page in the router's state, which the page clears as soon as it has read it (`useLanding`), so the note lands once.

Song unlocks are worked out by comparing a song's `requires` with the `teaches` of completed lessons. They are never stored.

## The student's own files

`src/features/import/` reads files. Nothing else in the app knows about file formats.

| File | Job |
|---|---|
| `read.ts` | Looks inside a file to find its format, and turns it into music |
| `chordpro.ts`, `chart.ts` | ChordPro to a chord chart. With a capo, ChordPro writes shapes, and the app stores chords as they sound |
| `musicxml.ts` | MusicXML to a tune, with places on the neck |
| `unzip.ts` | Opens `.mxl` files with the browser's own `DecompressionStream` |

- The whole text is kept in a database of its own, `learnmusic-files`, and read again each time the song opens. A later version can then read more from the same file, and nothing here can harm the student's progress.
- Files are untrusted. At most 10 MB is read or unpacked, files with XML entities are refused, and all text is shown as plain text.
- A problem the student can understand is a `FileProblem`, and its message is shown as it is.
- Only a student's own file can have a chord with no shape. Use `findShape` where that can happen, and `shapeOf` for our own content.

## Working offline

`src/worker/sw.ts` is a small service worker of our own. After the first visit it keeps the app on the device, about 1 MB.

- The score library and rare font files are kept the first time they are used. Until then, a full score opened offline shows the notes on the lane.
- A new version downloads in the background and waits. The student is offered it on the main pages, never in a lesson or song.
- `scripts/release.ts` writes the list of files into the worker at build time. The worker runs only in the built app, not with `npm run dev`.
- Browser tests block the worker, except in `e2e/offline.spec.ts`, which turns a real server off and on.

## Privacy and safety

The built page carries a content security policy, also written by `scripts/release.ts`. It allows scripts, files and requests only from the app's own address, so nothing can be loaded from or sent to another site. `vercel.json` adds the other security headers.

No accounts, cookies, analytics or third-party trackers. A link to a recording is an ordinary link to another site, which sees a visit only if the student presses it. Microphone access is used only by the tuner, the listening trial and listening to the student. It starts only when the student asks, stops when the page is left or hidden, and sound is processed on the device and never saved. Imported files are untrusted: limit their size, parse them without running anything, and show their text as plain text.

## Tests

| Level | Covers |
|---|---|
| Unit | Music core, transport logic, content schema |
| Component | Each diagram against known shapes, including left-handed mode |
| End to end | Complete a lesson, play a song, reload and keep progress |
| Accessibility | axe on every main screen |
| By hand | Sound and timing on a real iPhone and Android phone before release |

Lighthouse targets are 90 or more for performance and 100 for accessibility, and no full score code loaded on other pages. Measured on 19 December 2026 on a simulated phone, with files compressed as a host does: 91 to 99 for performance and 100 for accessibility, on eight pages. Scores vary by a few points between runs.

Measured again on 20 December 2026, after the redesign, on eight pages: 100 for accessibility on all of them, and 93 to 98 for performance on seven. The eighth, a full score, gives 94 on some runs and 83 on others, and did the same before the last pull request. On a slow phone its words appear after about 3.2 seconds, but Chrome counts the page as drawn at about 4.5, after it has faded in. The music follows at about 8 seconds, because the engraving code and its font are large. Loading the engraving code after the fonts, or the heading font earlier, did not help.
