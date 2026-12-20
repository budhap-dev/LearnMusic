# Redesign

This is the target design for Pick & Keys, and the spec for Phase 5 in [PLAN.md](PLAN.md). Where it differs from [DESIGN.md](DESIGN.md) or [PRODUCT.md](PRODUCT.md), this file wins. Each pull request moves the part it builds into those documents. The last one deletes this file.

Everything not mentioned here stays as it is: the music, the lessons, the audio clock, the content rules and the engineering rules in [AGENTS.md](../AGENTS.md).

## The idea: the instrument is the interface

The path is a guitar neck or a piano keyboard. A finished lesson is a note pressed onto it. Playing a song fills the screen with the same neck, only closer.

- **Follow the light stays.** Marigold still means "play this now" and nothing else.
- **Bright colour belongs to fingers and to "now".** Everything else is the theme's paint, which may be a soft gradient, and its dark ink.
- **Be bold in one place.** The neck or keyboard is the picture. Around it there is plain type, with faint musical drawings behind.

## Mock-ups

Look at the picture before building a screen. Use this file for exact values. If a picture and this file disagree, this file wins.

| Screen | Picture |
|---|---|
| Learn | [guitar](mockups/learn-guitar.png), [guitar in Synthwave](mockups/learn-guitar-synthwave.png), [piano](mockups/learn-piano.png), [desktop](mockups/desktop-learn.png), [desktop in Jazz club](mockups/desktop-learn-jazz.png) |
| Progress | [day one](mockups/progress-1-day-one.png), [after a lesson](mockups/progress-2-after-a-lesson.png), [after a stage](mockups/progress-3-after-a-stage.png), [stage tune](mockups/progress-5-stage-tune.png) |
| All stages | [phone](mockups/progress-4-all-stages.png), [desktop](mockups/desktop-all-stages.png) |
| Lesson | [phone](mockups/lesson.png) |
| Song | [phone](mockups/song.png), [during a chord change](mockups/song-mid-change.png), [sideways](mockups/song-sideways.png), [desktop, dark](mockups/desktop-song.png) |
| Songs | [phone](mockups/songs.png) |
| Settings | [phone](mockups/settings.png) |
| Themes | [light](mockups/themes-light.png), [dark](mockups/themes-dark.png), [animations part-way through](mockups/themes-moving.png), [every drawing](mockups/theme-art.png) |

The progress in the pictures is invented. The tuner, full scores, stage check and desktop versions of Songs, Settings and lessons have no picture, so follow the words below.

## What goes

| Now | After |
|---|---|
| Home and Path are separate | One **Learn** page at `/` |
| Five stage colours and two instrument colours | None. A stage is known by its name, number and place on the neck |
| Five themes that change shapes, icons and movement | Six kinds of music. Each changes the paint, background pictures, wood, inlay and one animation |
| Gradients on buttons, cards and headers, glows and soft shadows | Solid colour. Only the page itself may have a gradient |
| `Scene` and `Motif` | `Backdrop`, with new drawings |
| A side bar on desktop | A row of links in the header |
| A separate "Lesson done!" screen | The student returns to the neck and sees the note land |
| Bricolage Grotesque | Anybody |

## Themes

Each theme is a kind of music and the place it is played. It has its own paint, drawings behind the page, wood, inlay shape and animation. Corners, icons, type and layout are the same in all of them.

| Theme | `data-palette` | Paint | Wood | Inlay | Drawings, main one first |
|---|---|---|---|---|---|
| Surf, guitar default | `surf` | Sea green | Rosewood | Dot | Electric guitar, wave, sun, swell |
| Jazz club | `jazz` | **Gradient:** blue to aqua | Ebony | Moon | Saxophone, trumpet, microphone, moon |
| Concert hall, piano default | `hall` | **Gradient:** pink to peach | Walnut | Diamond | Grand piano, treble clef, metronome, staff |
| Synthwave | `synth` | **Gradient:** violet to pink | Purpleheart | Bolt | Striped sun, synth, level bars, bolt |
| Campfire | `folk` | Spring green | Bog oak | Leaf | Acoustic guitar, campfire, pines, quavers |
| Record shop | `vinyl` | Cool grey | Ebony | Ring | Record, headphones, turntable, cassette |

### Colours

These replace the rules in `src/themes.css`. The light value is the paint. The dark value is the same paint with the lights down.

```css
[data-palette='surf'] {
  --bg: light-dark(#b9dacd, #0f3833);
  --bg-2: light-dark(#b9dacd, #0f3833);
  --text: light-dark(#0c2b2a, #eef5f2);
  --muted: light-dark(#153432, #e3ece8);
  --on-text: light-dark(#f3f8f5, #0f3833);
  --lane: #0c2b2a;
  --lane-block: #1f524b;
  --wood: #33201c;
  --felt: #1f6f63;
  --spark: #f3f8f5;
}
[data-palette='jazz'] {
  --bg: light-dark(#a8c8f4, #12295a);
  --bg-2: light-dark(#b6ecdc, #0d4a4f);
  --text: light-dark(#10263d, #eef5f2);
  --muted: light-dark(#182f46, #e3ecea);
  --on-text: light-dark(#f3f8f5, #12295a);
  --lane: #10263d;
  --lane-block: #274866;
  --wood: #1f1e24;
  --felt: #2b5b94;
  --spark: #cfe6f7;
}
[data-palette='hall'] {
  --bg: light-dark(#f7b9c8, #4a1733);
  --bg-2: light-dark(#ffdcb4, #6a2f1b);
  --text: light-dark(#3a1420, #eef5f2);
  --muted: light-dark(#441d28, #e7eae8);
  --on-text: light-dark(#f3f8f5, #4a1733);
  --lane: #3a1420;
  --lane-block: #66303f;
  --wood: #3b2417;
  --felt: #a3202f;
  --spark: #ffdcd6;
}
[data-palette='synth'] {
  --bg: light-dark(#cbb8f6, #2a1d5e);
  --bg-2: light-dark(#f6c0da, #5c1f50);
  --text: light-dark(#251a40, #eef5f2);
  --muted: light-dark(#2e2248, #e5eaea);
  --on-text: light-dark(#f3f8f5, #2a1d5e);
  --lane: #251a40;
  --lane-block: #483970;
  --wood: #341d31;
  --felt: #5b3f9e;
  --spark: #e9dfff;
}
[data-palette='folk'] {
  --bg: light-dark(#cbdcab, #25381c);
  --bg-2: light-dark(#cbdcab, #25381c);
  --text: light-dark(#1f2e14, #eef5f2);
  --muted: light-dark(#28371c, #e4ece7);
  --on-text: light-dark(#f3f8f5, #25381c);
  --lane: #1f2e14;
  --lane-block: #3d5430;
  --wood: #2c2316;
  --felt: #47702b;
  --spark: #dff5b0;
}
[data-palette='vinyl'] {
  --bg: light-dark(#d3dadd, #273035);
  --bg-2: light-dark(#d3dadd, #273035);
  --text: light-dark(#1d2326, #eef5f2);
  --muted: light-dark(#262c2f, #e4ebe9);
  --on-text: light-dark(#f3f8f5, #273035);
  --lane: #1d2326;
  --lane-block: #3f4b52;
  --wood: #1b1c1f;
  --felt: #5a6870;
  --spark: #ffffff;
}

/* The same in every theme. */
[data-palette] {
  --tint: light-dark(color-mix(in srgb, var(--text) 15%, transparent), color-mix(in srgb, var(--text) 13%, transparent));
  --surface: light-dark(rgb(255 255 255 / 42%), rgb(255 255 255 / 10%));
  --picture: 0.13;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --picture: 0.1;
  }
}
:root[data-theme='dark'] {
  --picture: 0.1;
}
```

| Token | Use |
|---|---|
| `bg`, `bg-2` | The start and end of the page's paint |
| `tint` | Quiet buttons, the track behind a choice, song parts that are not playing |
| `surface` | A panel that must stand out from the page |
| `picture` | The opacity of the background pictures |
| `text` | Text, icons, main buttons and whatever is selected |
| `muted` | Less important text |
| `on-text` | Text on a block of `text`, such as a main button |
| `lane`, `lane-block` | The moving lane and its blocks. The same in light and dark |
| `wood` | The neck. The same in light and dark |
| `felt` | The strip at the back of the piano keys |
| `spark` | The falling, rising or twinkling parts of the theme's animation |

Fixed in every theme, in `src/index.css`:

| Token | Value | Use |
|---|---|---|
| `now`, `on-now` | `#ffc53d`, `#14213a` | Play this now |
| `pop-1` to `pop-5` | `#ff8a8f`, `#46d1bf`, `#b9a0ff`, `#7fb0ff`, `#ff8ccb` | Fingers 1 to 5. These are today's dark values, now used everywhere, because fingers are always drawn on a dark ground |
| `on-finger` | `#14110f` | The number on a finger |
| `pearl` | `#f3f8f5` | Finished notes, and text on the lane |
| `inlay` | `#b5c7be` | Inlays |
| `string` | `#cfc6b4` | Strings |
| `fret` | `#bdb8ac` | Fret wires |
| `bone` | `#efe6d2` | The nut, the edges of the neck, and the marks for open and muted strings |
| `key-white`, `key-black` | `#fffdf8`, `#17120f` | Piano keys |
| `ok` | `#5fcb94` | "Right" and "in tune", only on `wood` or `lane` |

Rules:

- **Diagrams always sit on a dark ground**, either `wood` or `lane`. Marigold has a contrast of about 1.5:1 on today's light page and more than 9:1 on every wood here.
- `ok` is too faint on the paint. On a page, show "done" with a tick and the normal text colour.
- The wood and the dark paint are close in lightness. Always draw the bone edge or nut, so the neck keeps its shape.
- `text` and `muted` reach 4.5:1 in light and dark on `bg`, on `bg-2` and at every tenth of the way between them. They also reach it there with a drawing behind, with `tint` or `surface` on top, and with both. The lowest today is 4.7:1. `pearl` reaches it on `lane` and `lane-block`. Fingers, strings, inlays, `spark` and `now` reach 3:1 on every `wood`. Rewrite `scripts/colours.test.ts` to check exactly this.
- Never use `now` or a finger colour for decoration. `spark` must not look like `now`.

### Gradients

- The page is `linear-gradient(160deg, var(--bg), var(--bg-2))`. In a solid theme both colours are the same, so one rule serves every theme.
- The gradient fills the screen and stays still while the page scrolls.
- **Only the page has a gradient.** The theme tiles in Settings show it because they are small pictures of the page. Buttons, panels, text, icons, the neck and the lane are always solid.
- `tint` and `surface` are see-through, so the gradient shows evenly behind them. A panel that covers other content, such as Set up, needs the page gradient behind it.
- For the browser's own toolbar (`theme-color`), use `bg`.

### Background pictures

The drawings are in [theme-art/](theme-art), one SVG each, in a 100 by 100 box. They are our own work. Use these files. Do not redraw them, and do not swap in an icon set or photos.

A `Backdrop` component places the four drawings of the current theme behind the page:

- Drawn in `text`, with `opacity: var(--picture)` set once on the whole `Backdrop`, so overlaps do not get darker. That is 13%, or 10% with the lights down.
- **The main drawing is large**, about 270 px on a phone and 470 px on desktop, low on the right. The second is about half that size, near the top right. The other two are small and fill gaps.
- On a phone, use only as many as fit without sitting behind the open lesson's words. Two or three are enough. Parts may run off the edge of the screen.
- Tilt: electric and acoustic guitar 18°, saxophone 8°, trumpet -14°, metronome -8°, synth and headphones -10°, quavers 10°, bolt and cassette 12°. The rest stand straight.
- It stays still while the page scrolls, takes no taps, and is hidden from screen readers.
- It appears on Learn, All stages, Songs, Tools, Settings, the stage check and the error pages. **It never appears in a lesson or a song**, where nothing may compete with the neck. Those screens keep the paint and the gradient.

The main drawing is also the theme's sign. Draw it at full strength in the Settings tiles.

### Inlays

Drawn in a 24 by 24 box and filled with `inlay`, using `fill-rule="evenodd"`.

```ts
const inlays = {
  dot: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z',
  moon: 'M15 2.5a10 10 0 1 0 6.5 14A8.5 8.5 0 0 1 15 2.5z',
  diamond: 'M12 1.5L20 12 12 22.5 4 12z',
  bolt: 'M14 1.5L5 13.5h5.5L8.5 22.5 19 10h-6z',
  leaf: 'M3 21C2 9 9 2 21 3C22 15 15 22 3 21zM5 19L15 9',
  ring: 'M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0zM8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z',
};
```

### Choosing a theme

- **Each instrument remembers its own theme**, like two real instruments in a room. Replace `palette` in `src/storage/preferences.ts` with `guitarPalette` and `pianoPalette`. `data-palette` on `<html>` is the one for the current instrument. The script in `index.html` must work this out before the first paint.
- **Do not lose a student's choice.** If only the old `palette` is stored, use it for both instruments: `campfire` becomes `folk`, `neon` becomes `synth`, `lounge` becomes `vinyl` and `blossom` becomes `hall`. `sunset` was the old default, so it becomes each instrument's new default.
- Settings shows six tiles in three columns. Each tile has the paint, the main drawing at full strength, a chip of the wood with one inlay, and the name. The chosen tile has a 4 px `text` border, and the others have a thin, fainter one.
- Below the tiles is a piece of neck, or of keyboard, in the chosen theme. Choosing a theme plays its animation there once.
- "Light or dark" becomes **Lights**: Up, Down, Device.

## Type

- **Headings, chord names and lesson numbers:** Anybody, from `@fontsource-variable/anybody` (OFL-1.1, about 57 kB for Latin). Import `wdth.css`, which holds both the weight and the width.
- **Everything else:** Atkinson Hyperlegible Next, as now.

| Use | Weight | Width | Size on a phone |
|---|---|---|---|
| Page heading | 850 | 118% | 31 px |
| Chord being played | 900 | See below | 120 px, or 100 px sideways. 196 px on desktop |
| Open lesson, chord | 900 | 150% for one letter, 105% for two or more | 84 px |
| Open lesson, words | 900 | 108% | 25 px |
| Chord in a list | 850 | 130% | 27 px |
| Body text | 400 to 750 | | 16 px or more. Labels may be 15 px, and the navigation 13 px |

**Chord names keep their height and change their width.** Today a long name shrinks. Use `font-stretch` instead, so every chord can be read from a music stand:

| Letters in the name | Width |
|---|---|
| 1, such as G | 150% |
| 2, such as Em | 78% to 95% |
| 3 or 4, such as Bm7 or D/F# | 65% |
| 5 or more | 50%, and only then a smaller size |

Put this in one `ChordName` component and use it everywhere.

## Shape and layout

- Corners: 14 px for main buttons, 12 px for other buttons and panels, 8 px for small blocks, and a full circle for notes and fingers. The neck and the lane have square corners and run to the edge of the screen.
- No shadows or outlines as decoration, and no gradients except the page's paint. Two exceptions look like real things: the small highlight on a fret wire, and the front edge of a piano key.
- Main button: a block of `text` with `on-text` words, at least 50 px tall, and 60 px or more for Play and Next. Quiet button: a block of `tint`.
- Left-align text. Only the number on a finger, a button's label and a song part are centred.
- Phone navigation has four items: **Learn, Songs, Tools, Settings**. It is a bar in the `lane` colour, with the current page on a `pearl` block. From 768 px wide it becomes a row of links in the header.
- The Guitar and Piano switch stays in the header.

## Parts to build

| Part | Notes |
|---|---|
| `ChordName` | Described above |
| `Neck` | Wood, bone edges, nut, frets, strings and inlays, upright or sideways. Strings can be lit (`now`) or ringing. Left-handed mode flips it. Learn, All stages, lessons, songs and the theme preview all use it |
| `Keys` | The same job for piano, with the `felt` strip at the back of the keys |
| `Lane` | Chord blocks with the beats beneath them, moving past a fixed marker. Replaces `Timeline` together with `StrumPattern` or `PickPattern` in players |
| `Backdrop` | The background pictures |
| `SongParts` | The parts of a song as a strip, each as wide as its number of bars |

`Neck`, `Keys` and `Lane` are drawn as SVG and take data through props, like the other diagrams. They never load content, play sound or count time.

Sideways necks use real fret spacing, so frets get narrower: for five frets, the wires sit at 21.4%, 41.6%, 60.7%, 78.7% and 95.7% of the neck. A finger sits just behind its fret wire, not in the middle.

## Screens

### Learn, at `/`

Shows the stage the student is in, as one piece of neck. This replaces Home and Path.

- **Heading:** the stage's name. Below it: "Stage 2 of 5. Two of seven done." and an **All stages** link. Before the first lesson: "None of seven done."
- **Each lesson is a fret**, from the nut down. The stage check is the last fret and has the double inlay of fret 12. Other unfinished frets have an inlay at 3, 5, 7 and 9.
- **The next lesson's fret is open**, about 196 px tall. The others are about 53 px. An open chord lesson shows the chord's fingers on the strings. Any other lesson shows its number on a pearl note. Beside it: the name, one short line and the button.
- **The button says** "Start" for the very first lesson, "Carry on" for the next one, "Play it again" for a finished one and "Look ahead" for a later one.
- **Pressing a closed fret opens it** and closes the other. Pressing the button starts the lesson. Nothing is locked.
- **Desktop:** the neck runs sideways across the whole screen, with lesson names below it. Above it are the open lesson, very large, and the list of stages.
- **Piano:** each step is a white key, starting at C, with black keys in their true places. Stages 1 and 2 have eight steps, so they make exactly one octave.

Done, next and later must differ by shape: a pearl note with a tick, an open fret, and a bare fret.

Put a note for each finished lesson on these strings, so that a stage draws the shape of a tune. For guitar, step 1 onwards: strings 4, 3, 4, 2, 5, 4, 3, 4, 2, 3, 5, 4.

### Coming back from a lesson

Finishing a lesson returns to Learn at once. Pass the finished lesson's id in the router state, so the page can play the landing once and not again on a reload. Save progress before leaving, as now.

1. The note lands on its fret and its string rings.
2. The count changes, and a screen reader hears it.
3. The next fret opens, and its button has the keyboard focus.

Finishing a stage check does the same, then plays the stage tune and the theme's animation. Below the last fret the next stage appears, with its name, "Stage 3. Eleven lessons, then a check." and **Start stage 3**. If the next stage is not written yet, say "Coming later" and link to Songs. After the last stage, keep today's message about choosing a song.

### All stages, at `/stages`

The whole course on one screen. This replaces scrolling through every lesson.

- One neck holds every step of every stage, with a bone line at the end of each stage. Finished steps are small pearl notes. A pearl ring marks the next one.
- Beside each stage: its number and name, what the student will be able to do, and "Done", "2 of 7 done" or "11 lessons". The current stage is on a block of `text`.
- Pressing a stage opens it on Learn, at `/stages/3`.
- If a student skips ahead, show the notes where they are and leave the gap.
- A stage with no lessons yet is plain wood with no frets, and says "Coming later". Piano stages 3 to 5 look like this today.
- It must fit a 390 by 844 screen without scrolling. Smaller screens may scroll.

Old links still work: `/path` goes to `/`, and `/path#stage-3` goes to `/stages/3`.

### Lesson

- The four phases are buttons across the top: **See, Hear, Slowly, In time**. They replace the progress bar, the "1 of 4" and the label above the heading. Keep the steps in the lesson's own order. Neighbouring steps in the same phase share one button, with a small dot for each step. Some lessons miss a phase out, and two go back to an earlier one (`guitar-1-06` and `piano-1-02`), so a phase may appear twice. The most is five buttons, which must fit at 360 px.
- Then the chord name with the heading and text beside it, the neck across the full width, the tip, and Back and Next.
- Next says what comes next: "Next: hear it", "Next: try it slowly", "Next: play it in time", "Finish".
- **The strings can be played.** Touching or dragging across them sounds each string and makes it ring. Muted strings do nothing. The "Hear it" button stays for keyboard users.
- Every picture, hand, staff and tab sits on `wood` or `lane`.

### Song

In order, on a phone: close, title and **Set up**; the parts of the song; the chord and the next one; the neck; the lane; speed and Play.

- **Song parts:** pressing one repeats it, and pressing it again goes back to the whole song. The current part fills as it plays. Songs with no sections show no strip, and keep today's sentence about practice loops.
- **The chord being played** is the largest thing on the screen. "Next" shows the next name and a small chord box.
- **The neck** shows four frets upright, or five sideways. Fingers slide to the next shape during the last beat. Strings light when they sound.
- **The lane** shows chord blocks, with each beat's number and strum below. The strums follow the chosen rhythm, including up, muted, loud and soft, and picking shows its finger letters. Only the current beat is marigold.
- So marigold is in two places: on the lane for **when**, and on the neck for **where**.
- **Set up** opens a panel with everything in "Make it yours" today: rhythm, drums, key, capo, easier shapes, speed at 50%, 75% or 100%, and the click. On desktop, show these as buttons beside the chord.
- **Sideways phone:** chord, next chord and Play on the left. Parts, neck and lane on the right.
- **Desktop:** the neck runs across the whole screen.
- **Piano:** `Keys` takes the place of the neck. Keep the left-hand bass note.
- Songs that nobody has checked must still say "Not checked yet" beside the title. The pictures leave this out by mistake. Keep the list of what to check and "Learn these first" below the player.

Lessons that play chords or tunes use the same parts, without Set up. Lessons that play a whole song keep it, because their steps ask the student to change the rhythm, the shapes and the speed.

**Full scores:** put the moving strip on `lane`, with notes in `pearl` and the current note in `now`. Nothing else about the score changes.

### Songs

Songs are grouped by how close the student is. The numbers come from `useReadiness`, as now.

| Group | When | Background |
|---|---|---|
| Ready to play | Nothing left to learn | `pearl` with the light theme's `text`, in light and dark |
| One or two things to learn | 1 or 2 left | `surface` |
| Further along the neck | 3 or more left | None, so the page shows |

- Leave out a group that is empty.
- **Chord songs** show their chords. Solid means learned. A dashed outline means still to learn. Say which in the label for screen readers too. An easier shape the student knows counts as learned, as it does now.
- **Melodies** say what to learn in words, such as "Learn the notes on strings 3 and 4".
- Search and the type and stage filters open from the search button. The groups replace "Only songs I am ready for".
- Keep "Not checked yet" in the line under the title.

### Tools, Settings, stage check and the rest

- **Tuner:** the neck's six strings replace the row of string buttons. The string being tuned rings. The meter sits on `lane`, and turns `ok` with a tick when in tune. Words still say which way to turn the peg.
- **Settings:** Theme, Lights, Movement, Guitar diagrams, Your progress, then the notes about working offline and licences.
- **Stage check, error and not-found pages:** the same paint, type and buttons, with nothing new.
- `/lab` shows every new part, and every theme's animation.

## Animation

Movement should feel like strings, wood and keys: quick to start, then settling. Use `--ease-settle`.

| Name | When | What moves | Time |
|---|---|---|---|
| **Ring** | A string is touched, strummed or finished | The string shakes from side to side and dies away | 600 ms |
| **Land** | Coming back from a lesson | The note drops from 1.9 times its size, dips to 0.88, and settles | 300 ms |
| **Open** | A fret opens or closes | The other frets slide apart | 260 ms |
| **Slide** | The last beat before a chord change | Fingers glide to the new shape. Fingers that stay do not move. A finger that is not needed fades | One beat, on the audio clock |
| **Lane** | Music plays | The lane moves steadily past the marker | On the audio clock |
| **Key** | A piano key sounds | Down in 80 ms, up in 120 ms | As now |
| **Stage tune** | A stage check is finished | Each note lights in turn and sounds | 1.5 s at most |
| **Theme animation** | After the stage tune, and when a theme is chosen | See the next table | 2.5 s at most |
| **Backdrop** | A page with pictures opens for the first time in a visit, and when a theme is chosen | The drawings rise 12 px and fade in, 80 ms apart. Then the main drawing makes one small movement, below | 2.5 s at most |
| **Zoom** | Between Learn and All stages | The neck shrinks to the whole course, or grows back | 350 ms |
| **Swap** | Guitar or Piano is pressed | The new paint grows as a circle from the switch, while the neck and keys cross-fade | 350 ms |
| **Repaint** | A theme is chosen | The new paint grows as a circle from the tile | 350 ms |
| **First strum** | Learn opens for the first time in a visit | The strings ring from string 6 to string 1, 60 ms apart | 900 ms |
| **Learned** | Songs opens after a new chord was learned | That chord's dashed outline fills in | 400 ms |
| **Press** | Any button is pressed | Scales to 0.97 | 100 ms |

| Theme | Animation on the neck | Main drawing in the background |
|---|---|---|
| Surf | **Wave.** Each string swings 9 px, 8 px, 5 px, then 3 px in 900 ms. Each starts 110 ms after the one before, from string 6 to string 1 | The guitar rocks 4° and settles |
| Jazz club | **Smoke.** About 11 quavers, 22 to 38 px, drift up and sway in 1.8 s | The saxophone sways 5° twice |
| Concert hall | **Glide.** About 9 quavers glide from the nut along the strings in 1.5 s, 110 ms apart, as if the strings were a staff | The piano lifts 6 px and settles |
| Synthwave | **Level bars.** About 15 bars jump up from the bottom edge of the neck, five times in 1.5 to 1.9 s, and drop away | The sun rises 40 px |
| Campfire | **Fireflies.** About 16 dots, 6 to 12 px, rise and sway in 1.7 s | The guitar rocks 4° and settles |
| Record shop | **Roll.** One record rolls along the neck, one and a half turns in 1.8 s | The record turns once and slows to a stop |

Draw the moving parts in `spark`, behind the fingers and notes. Use `quavers.svg` and `record.svg` for the notes and the record. On piano, the animation plays over the keys. For Wave, the white keys dip in turn instead. For Glide, the notes travel across the keys.

**The stage tune.** On guitar, each note sounds the open string it sits on: D, G, D, B, A, D, G, D for a stage of eight steps. Open strings always sound well together, so this works for any length. On piano, each step sounds its own key, which makes a scale. The gap between notes is 150 ms, or less in a long stage so that the whole tune fits in 1.5 s. Schedule the sounds on the audio clock and light the notes from the same clock. The student has just pressed a button, so sound is allowed.

Rules:

- Animate only `transform` and `opacity`. For **Open** and **Zoom**, do not animate height. Measure first and move things with `transform`, or use the browser's View Transitions where they exist, with a plain fade where they do not.
- Musical time comes only from the audio clock.
- While music plays, only Ring, Slide, Lane and Key may move.
- Nothing loops, and nothing lasts more than five seconds.
- A tap always works at once, even in the middle of an animation. Leaving the page stops it.
- Draw at most 16 moving pieces, and add them only while they move. Keep 60 frames a second on a mid-range phone.
- **With reduced motion:** nothing moves or fades. The background pictures are simply there. Notes appear in place, frets open at once and the paint changes at once. The stage tune still sounds and lights each note. Slide and Lane step from beat to beat, as now.
- Add the `decor` class to everything that is only decoration.

## Words

Keep the rules in DESIGN.md. Also:

- Say "stage", "lesson", "done". Do not say "level", "unlock", "streak" or "score".
- A count is words and numbers the student can use: "Three of seven done".
- A button says what happens next, and keeps that name on the next screen.

## Every pull request

`main` goes live on merge, so the app must look finished after each one. In the first pull request, point the old colour names (`accent`, `blend`, `guitar`, `piano`, `stage-1` to `stage-5`) at `text`, and `on-accent` at `on-text`. Screens that are not rebuilt yet will then still look right. The last pull request removes those names.

- [ ] It matches the mock-up at 390 px and 1440 px, and works at 360 px and on a phone held sideways
- [ ] Checked in all six themes, with the lights up and down, and text is easy to read at both ends of a gradient and over the pictures
- [ ] Works for guitar, piano and left-handed guitar
- [ ] Works by keyboard, with a screen reader's labels, and with reduced motion
- [ ] Touch targets are at least 44 px
- [ ] Progress and settings saved by the live version still work
- [ ] No extra weight on pages that do not need it
- [ ] Tests that describe the old design are updated, not deleted without a replacement
