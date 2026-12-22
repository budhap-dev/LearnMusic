# Song content

This repo is public, so everything in it is published. These are project rules, not legal advice.

## Two kinds of song

| | Full score | Chord chart |
|---|---|---|
| For | Public-domain works and original exercises | Modern, copyrighted songs |
| Melody in notation or tab | Yes | **No** |
| Lyrics | Yes, if public domain | **No**, not even one line |
| Chords, key, tempo, capo, song map | Yes | Yes |
| Strumming and left-hand patterns | Yes | Yes, written by us |
| Riffs, solos, exact picking patterns | Yes, if public domain | **No** |
| Link to official recording or licensed sheet music | Optional | Yes |

Never copy from tab, chord or lyrics sites. Sections in a chord chart are labelled "Verse 1" or "Chorus", never with words from the song.

A chord chart can also be a song of our own, with `"rights": { "basis": "original" }`. Lessons use only these, because their structure is known. A modern song's structure has to be checked by ear first.

### Before adding a full score

Check the tune, the words **and** the arrangement separately. An old tune can have a modern arrangement that is still protected. In the UK, copyright generally lasts for 70 years after the author's death. Record the composer, lyricist, dates and source edition in `rights`. Write our own simple arrangement instead of copying a modern one.

## Song format

One JSON file per song in `content/songs/`.

```json
{
  "id": "photograph",
  "title": "Photograph",
  "artist": "Ed Sheeran",
  "kind": "chord-chart",
  "status": "draft",
  "toVerify": ["bpm", "sections", "bar counts"],
  "key": "E major",
  "timeSignature": "4/4",
  "bpm": null,
  "guitar": {
    "stage": 4,
    "capo": 2,
    "shapesKey": "D major",
    "requires": ["chord:D", "chord:Bm", "chord:A", "chord:G", "technique:capo"],
    "easier": { "Bm": "Bm7" }
  },
  "piano": {
    "stage": 3,
    "easyKey": "C major",
    "keyboardTranspose": 4,
    "requires": ["chord:C", "chord:Am", "chord:G", "chord:F"]
  },
  "progressions": {
    "main": ["E", "C#m", "B", "A"]
  },
  "sections": [],
  "links": { "recording": "https://www.youtube.com/watch?v=nSDgHBxUbVQ", "sheetMusic": null },
  "rights": { "basis": "chords-and-structure-only" }
}
```

A song of our own may also have a rhythm to start with: `"rhythm"` inside `guitar` and `piano`, and `"drums"` next to `bpm`. The build refuses these on anyone else's song, because we cannot confirm the rhythm of a recording. The student can still choose any of our rhythms and drum beats for it.

- Chords are stored as they **sound**. The app works out guitar shapes from the capo and piano chords from the easy key.
- A progression has one chord for each bar.
- Each section has a `label`, a `progression` and a number of `bars`. Labels are limited to names such as "Verse 1" and "Chorus", so words from a song cannot be used.
- While `sections` is empty, the player loops the first progression, one bar for each chord, and says that it is for practice.
- While `bpm` is null, the player starts at a comfortable practice speed and does not offer "full speed".
- `links.recording` must be on the artist's or the label's own channel. Check who published it, and never link to a copy or a lesson by someone else. A song with this link can be played with the recording.
- The player offers only the capo positions where the app has a diagram for every chord. A test checks that every song can be played with and without a capo in its own key, so a new song may need new shapes. Chord shapes are in `content/chords/guitar.json`.
- `stage` is when a student has learned everything in `requires`. The app works out whether a song is ready from the lessons a student has finished.
- `npm run content` checks that the capo, keys, shapes and chords all agree.
- The schema has no `lyrics` or `melody` field for `chord-chart`, so the build fails if one is added.
- Full scores have `score`, the id of a melody in `content/tunes/`, which records its source. In a tune, a `note` of `null` is a rest. Use rests to fill the first bar when a tune starts before beat 1. Every length must be one that can be written as a single note. There are no tied notes, so a note cannot cross a bar line.
- A tune's notes are where a guitar sounds them. If that is below middle C, set `pianoOctave` to 1, so that a piano plays the melody an octave higher, on the treble staff. The build checks this for every song with a piano part.
- A tune may have `left`, the piano's left hand: our own simple part, with a finger for every note, between C2 and C4. It must fill exactly as many bars as the melody. The score page starts with the right hand alone until the student has finished a lesson that teaches `technique:hands-together`. A lesson plays the hands it names in `hands`.

### Status

| Status | Meaning |
|---|---|
| `draft` | Something is unconfirmed. The app shows "Not checked yet" |
| `verified` | A person has played it against the recording. Add `verifiedBy` and `verifiedOn` |

An AI assistant must never set a song to `verified`.

## First songs

### Chord charts

These are starting points and all need checking by ear.

| Song | Sounding chords | Guitar, easier version | Piano, easy key |
|---|---|---|---|
| Yellow (Coldplay) | B, F#, E | Capo 4: G, D, C | C, G, F with keyboard transpose −1 |
| Thinking Out Loud (Ed Sheeran) | D, D/F#, G, A | No capo: D, G, A, with plain D in place of D/F# | C, C/E, F, G with keyboard transpose +2 |
| Photograph (Ed Sheeran) | E, C#m, B, A | Capo 2: D, Bm, A, G | C, Am, G, F with keyboard transpose +4 |

These are the main chords only. Other sections may use more.

We also wrote **Morning Road** (G, D, Em, C) for the last lessons of guitar stage 3, **Evening Train** (Em, Bm, C, G, D) for the last lesson of stage 4, and **Quiet River** (C, G/B, Am, F, G) for fingerpicking in stage 5.

### Full scores

| Song | Origin to record in `rights` | Teaches |
|---|---|---|
| Ode to Joy | Beethoven, 1824 | Stage 1 notes in a five-finger position |
| Twinkle Twinkle Little Star | French melody, in print by 1761; words by Jane Taylor, 1806 | Simple jumps |
| Amazing Grace | Words by John Newton, 1779; tune "New Britain", in print by 1829 | 3/4 time |
| Greensleeves | Traditional English, 16th century | Minor key |
| Happy Birthday | Tune by Patty Hill (died 1946) and Mildred Hill, 1893. Free in the US since a 2016 judgment, and in the EU since 1 January 2017 | A song everyone can use |
