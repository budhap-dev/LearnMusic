# Design

## The idea: the instrument is the interface

The path is a guitar neck or a piano keyboard, and a finished lesson is a note on it. Playing a song fills the screen with the same neck, only closer. The neck or keyboard is the picture. Around it there is plain type, with faint drawings behind.

## Follow the light

One colour, marigold, always means **play this now**. While music plays it is in two places: on the lane for **when**, and on the neck or keys for **where**. Nothing else in the app uses it, so a student always knows where to look.

**Bright colour belongs to fingers and to "now".** Everything else is the theme's paint, which may be a soft gradient, and its dark ink. Inside a lesson there is one main diagram, few words and plenty of space.

## Logo

A guitar pick with piano keys cut out of it, so one shape stands for both instruments. It is one solid colour and never uses `now`.

The shape is in `src/app/components/Logo.tsx`, `public/favicon.svg` and `public/icon.svg`. The app icon is the pick in the dark ink of Surf on its sea green, the same in every theme. After changing `icon.svg`, run `npm run icons` to redraw the home screen icons.

## Colour

Each theme sets these in `src/themes.css`:

| Token | Use |
|---|---|
| `bg`, `bg-2` | The start and end of the page's paint |
| `tint` | Quiet buttons, and the track behind a choice |
| `surface` | A panel that must stand out from the page |
| `picture` | The opacity of the background drawings: 13%, or 10% with the lights down |
| `text` | Text, icons, main buttons and whatever is selected |
| `muted` | Less important text |
| `on-text` | Text on a block of `text`, such as a main button |
| `lane`, `lane-block` | The dark ground of diagrams, and blocks on it. The same in light and dark |
| `wood` | The neck. The same in light and dark |
| `felt` | The strip at the back of the piano keys, and the instruments in pictures |
| `spark` | The moving parts of the theme's animation, on the neck. On white keys they are `felt`, because `spark` is too pale to see there |

These are the same in every theme, in `src/index.css`:

| Token | Use |
|---|---|
| `now`, `on-now` | Play this now |
| `pop-1` to `pop-5`, `on-finger` | Fingers 1 to 5, and the number on them |
| `pearl` | Finished notes, and text on the lane |
| `inlay`, `string`, `fret`, `bone` | The parts of a neck |
| `key-white`, `key-black` | Piano keys |
| `ok` | "Right" and "in tune", only on `wood` or `lane` |

- **Diagrams always sit on a dark ground.** The neck is `wood` and the keys have their own ground. Give any other diagram the `ground` class, which paints `lane` and swaps the text colours inside it.
- On a page, show "done" with a tick and the normal text colour, because `ok` is too faint there.
- Never use `now` or a finger colour for decoration. `spark` must not look like `now`.
- The browser's own toolbar is `bg`.
- Never put `tint` on top of `surface`. In the dark, text on both together is too faint. So a form field inside a panel has an outline and no fill.

`scripts/colours.test.ts` checks every theme with the lights up and down. `text` and `muted` reach 4.5:1 at every tenth of the gradient, with and without a drawing behind, and with `tint` or `surface` on top. Fingers, strings, inlays, `spark`, `ok` and `now` reach 3:1 on `wood` and `lane`.

### Gradients

- The page is `linear-gradient(160deg, var(--bg), var(--bg-2))`. It fills the screen and stays still while the page scrolls. In a solid theme both colours are the same.
- **Only the page has a gradient**, and the theme tiles in Settings, which are small pictures of it. Everything else is solid.
- A bar that covers other content uses the `paint` class, which draws the same gradient behind it.

### Themes

Each theme is a kind of music and the place it is played. The student picks one in Settings, for each instrument, separately from Lights: Up, Down or Device. Corners, icons, type and layout are the same in all of them.

| Theme | `data-palette` | Paint | Wood | Inlay | Drawings, main one first |
|---|---|---|---|---|---|
| Surf, guitar default | `surf` | Sea green | Rosewood | Dot | Electric guitar, wave, sun, swell |
| Jazz club | `jazz` | Gradient, blue to aqua | Ebony | Moon | Saxophone, trumpet, microphone, moon |
| Concert hall, piano default | `hall` | Gradient, pink to peach | Walnut | Diamond | Grand piano, treble clef, metronome, staff |
| Synthwave | `synth` | Gradient, violet to pink | Purpleheart | Bolt | Striped sun, synth, level bars, bolt |
| Campfire | `folk` | Spring green | Bog oak | Leaf | Acoustic guitar, campfire, pines, quavers |
| Record shop | `vinyl` | Cool grey | Ebony | Ring | Record, headphones, turntable, cassette |

Names, drawings, tilts and inlays are in `src/app/themes.ts`. An inlay is drawn in a box of 24 by 24. `Neck` gets the inlay from the `InlayShape` context, which `Root` sets. Below the theme tiles, Settings shows a piece of the neck or keys in the theme in use. Themes do not use band names, logos or album art.

### Background drawings

`Backdrop` places the theme's four drawings behind the page. The shapes are our own work, in `src/app/drawings.ts`, each in a box of 100 by 100. Do not swap in an icon set or photos.

- The main drawing is large and low on the right. The second is about half its size, near the top right. The other two are small. A phone shows three.
- The opacity is set once on the whole `Backdrop`, so overlaps do not get darker.
- It stays still while the page scrolls, takes no taps, and is hidden from screen readers.
- The drawings rise into place when they are first seen in a visit, and when the theme changes. Then the main one makes one small movement. See "Theme animations" below.
- On the desktop Learn page all four go above the neck.
- It appears on every main page, the stage check and the error pages. **It never appears in a lesson or a song.**

## Type

- **Headings, chord names and lesson numbers:** Anybody
- **Everything else:** Atkinson Hyperlegible Next, chosen because similar characters are easy to tell apart

Both are open source and served from the app. Page headings are 31 px on a phone, weight 850 and width 118%. Body text is at least 16 px. Labels may be 15 px, and the navigation 13 px.

**Chord names keep their height and change their width**, so every chord can be read from a music stand. Use `ChordName`: 150% for one letter, 90% for two, 65% for three or four and 50% for five or more. Only names of seven letters or more are also smaller. In rows and lists, every name is 130% wide.

## Shape

- Corners: 14 px for main buttons, 12 px for other buttons and panels, 8 px for small blocks, and a full circle for fingers.
- No shadows, and no outlines as decoration.
- Main button: `btn btn-primary`, at least 50 px tall, and 60 px or more for Play and Next. Quiet button: `btn btn-quiet`. A panel is `card`, and the one block that matters most is `tile`.
- Left-align text.
- Draw icons with `Icon`: one set of lines, the same in every theme.

## Diagrams

| Diagram | Shows | Rules |
|---|---|---|
| Neck | A piece of guitar neck, upright or sideways | Wood, bone edges or nut, frets, strings and inlays. Strings to play now are `now`. Strings that must not sound are faint. Everything that lies on a neck uses it |
| Chord diagram | One guitar chord, on a neck | Upright, low E is on the left. Numbered fingers, `x` for muted, `o` for open |
| Fretboard | Notes and scales, on a neck | Sideways, with string 1 at the top. Same finger numbers and colours as the chord diagram |
| Keys | Notes and chords | White keys with a front edge, black keys and the `felt` strip behind them. Finger numbers on keys, and `L` and `R` for hands on the felt. Can stand upright, with the low keys at the top |
| Hand | Finger numbering | Guitar: 1 to 4 from the index finger, and p, i, m, a for the plucking hand. Piano: 1 to 5 from the thumb |
| Lane | What to play and when | Blocks move past a fixed marker. Below them is the number of each beat, with what the hand does: arrows for down and up, larger for loud and smaller for soft, a cross for muted, or the letters p, i, m and a. The block being played is `pearl`, and only the current beat is `now`. It counts during the count-in too |
| Chord box | The chord that comes next | Small, in the colour of the text, with no finger numbers. The name is beside it |
| Stage | The lessons of a stage as the frets of a neck, or as white keys from C | See "The Learn page" below |
| Staff | Notes to read | Treble clef, or bass clef for the left hand, with note names when they are being taught |
| Tuner meter | How far a string is from its note | On the lane. "In tune" is in the middle, too low on the left. In tune, the middle turns `ok` and gets a tick. Always paired with words that say which way to turn the peg |
| Note marks | How each note went while the app listened | A box for each note in order, with its name. A tick for matched, `?` for not sure, a turning arrow for try again and a dash for skipped, with a key below and the word for screen readers. The note the app waits on has a border in the colour of the text, because `now` stays on the lane and the neck. No score or total |
| Open strings | The six strings to tune | The top of a neck, upright, with the number and note of each string on its head. The whole string can be pressed (`StringNeck`) |
| Tab | Strings and frets | String 1 at the top, the same way up as the fretboard |

The neck and the keys have square corners. Frets get narrower along the neck, as on a real guitar, and a finger sits just behind its fret wire. The wood and the dark paint are close in lightness, so always draw the nut or the bone edges.

Each finger keeps its own colour in every diagram, always with its number.

Every diagram is SVG, has a text description such as "G major: middle finger on string 6, fret 3…", and has a left-handed version where it applies.

### The Learn page

The path is the instrument. Each lesson is a fret, from the nut down, or a white key. The stage check is the last one. On a phone the neck stands upright with the names beside it. From 1024 px wide it runs across the screen with the names below it.

- **One fret is open:** the next lesson, or the one the student pressed. It is about 196 px tall, and the others are about 53 px. A lesson about one chord shows its fingers there. Any other lesson shows its number on a pearl note.
- **Done, next and later differ by shape.** Done is a pearl note with a tick, or a shaded key, with a tick beside the name. Next is open, or has the word "Next" when another fret is open. Later is a bare fret.
- Finished notes sit on strings 4, 3, 4, 2, 5, 4, 3, 4, 2, 3, 5, 4 in turn, so a stage draws the shape of a tune. The last fret has the double inlay, and frets 3, 5, 7 and 9 have a single one.
- The button says "Start", "Carry on", "Play it again" or "Look ahead". Nothing is locked.
- The frets and keys take their sizes from the names beside them (`useSizes`), so a longer name never drifts away from its fret.

**Coming back from a lesson.** Finishing a lesson returns here at once, with no screen in between. Its fret is still open and bare. The note lands and its string rings, or on a piano the key goes down and the tick beside it lands. Then the count changes, the next fret opens, and its button takes the focus. It plays once, and not again on a reload. Pressing any fret cuts it short.

**The stage tune.** Finishing a stage check then plays the stage as a tune. On a guitar each note sounds the open string it sits on, and on a piano each step sounds its own key. The note and its string, or the key, turn `now` while they are heard. Notes are 150 ms apart, or closer in a long stage, so that the tune fits in 1.5 seconds. The theme's animation follows. Pressing a fret or leaving the page stops both. Where there can be no sound, only the animation plays.

**The end of a stage.** When every lesson and the check are done, all frets are closed. Below the last one is the next stage: its name, how many lessons it has and "Start stage 3". If it is not written yet, it says "Coming later" and leads to Songs.

### All stages

The whole course is one neck, with a line of bone at the end of each stage. Finished steps are small pearl notes and the next one is a pearl ring. A lesson finished ahead of the rest leaves a gap. On a piano each stage starts again at C, with dark notes and a dark ring, because pearl does not show on white keys. A stage that is not written yet is plain wood.

Beside each stage are its number, its name, its `goal` and how far the student is. The current one is on a block of `text`. The whole course fits on a screen of 390 by 844 px.

### A lesson

- **The phases are buttons across the top:** See, Hear, Slowly, In time. They follow the lesson's own order, so a phase may appear twice. Neighbouring steps of one phase share a button, with a dot for each step. The current one is on a block of `text`. Each one leads to its first step, because nothing is locked.
- **The button at the bottom says what comes next:** "Next: hear it", "Next: try it slowly", "Next: play it in time". When the phase stays the same it says "another look", "another listen", "another slow try" or "another go".
- **The chord name stands beside the words.** Then come the neck or keys from edge to edge, the tip, and Back and Next. Everything else keeps to the `column`.
- **The strings can be played.** Touching the neck or dragging across it sounds each string and makes it ring. Muted strings stay silent. The page still scrolls along the strings. Anything a finger can play also has a button, for people who use a keyboard.
- On a phone held sideways the words are on the left and the picture is on the right. The phase buttons move up beside the title.

### Songs

Songs are in bands across the page, one for each group in [PRODUCT.md](PRODUCT.md#unlocking-songs). The closer the group, the lighter its band: `pearl`, then `surface`, then the page itself. The `pearl` class also sets dark ink, because that band is the same with the lights up or down. An empty group is left out.

- **Chords:** a solid block is learned, and a dashed outline is still to learn. The label says which for screen readers.
- **Under the title:** the artist, the capo if there is one, and "Not checked yet". Then anything else to learn, in words.
- **Your own songs** come last, with the button to add a file. They have no stage, so they are not in a band.
- **Words and chords** from a student's file are in a panel below the player. Each chord stands above the word it belongs to and shows the shape being played, so it follows the capo and the key.
- **Search** opens from the button beside the heading. Closing it clears it, so it never hides songs.

### The tuner

The meter is on the lane and the strings are on the neck below it, as in a song. The string being tuned is `now`, and rings each time it is plucked. Pressing a string tunes only that one, and its label turns into a `pearl` block. "Any string" goes back to working it out from the sound. A string that has been in tune keeps a tick. Held sideways, the meter is on the left and the neck on the right.

### Where music plays

`PlayerLayout` has the same places in songs and lessons. On a phone they are, from the top: the title and Set up, the parts of the song, the chord and the next one, the neck or keys, the lane, then speed and Play.

- **A song has the whole screen.** The neck or the keys take the height that is left, so nothing from the title to Play needs scrolling. What to learn first and what nobody has checked come after it. "Not checked yet" beside the title leads there.
- **The chord** is 120 px, 196 px on a computer and up to 100 px on a phone held sideways. A long name is smaller, so that nothing below it moves when the chord changes.
- **The neck** shows four frets upright on a phone, and five sideways from 640 px wide or on a phone held sideways. `useBox` measures the space, and the picture is drawn to fill it.
- **The keys** show the right hand. From 640 px wide the left hand's key is there too, marked `L`. Below that, its name is in words. A melody for both hands works the same way, with the left hand's note and finger in a line under the keys. The lit key shows the finger for that moment, as a key can be played with another finger later on.
- **Song parts** are as wide as their number of bars, and the current one fills as it plays. Pressing one repeats it, and pressing it again goes back to the whole song. A song with no confirmed parts has no strip.
- **With capo** is a switch under the next chord, with the fret beside it. On a computer it is one of the buttons beside the chord. Shapes too far apart for one picture, such as E and C#m, are shown one after the other, with no slide.
- **Set up** holds every other choice. From 1024 px wide the rhythm, drums, capo and key are also beside the chord.
- **With the recording,** the taps take the place of speed and Play: "Tap the beat" with the speed under it, and "Start", which becomes "Back in time". One line above them says what to do next. They answer when the finger goes down, not when it comes up.
- **Held sideways,** the chord, Set up and Play are on the left. The parts, the neck and the lane are on the right.

## Motion

While music plays, animation only explains timing or movement.

Elsewhere, short decoration is welcome: strings that ring, keys that dip. It never runs for more than five seconds, never runs while music plays, and stops with reduced motion. Give it the `decor` class.

| Movement | How it behaves |
|---|---|
| Beat highlight | Appears on the beat and fades across it. Driven by the transport |
| Chord change | Fingers slide from the old shape to the new one, starting one beat early. Fingers that stay put do not move |
| Strum | The arrow lights up and strings ripple in the order they are played |
| String | Shakes from side to side when it rings, and dies away in 600 ms |
| Note landing | Drops from 1.9 times its size, dips to 0.88 and settles, in 300 ms |
| Opening a fret | The other frets, notes and names slide apart in 260 ms, and what is new fades in. Everything takes its new place first and moves from the old one, so a tap always works (`useSlide`) |
| Stage to course, and back | The neck shrinks or grows in 350 ms, so that the stage stays the same piece of neck (`useZoom`) |
| Theme or instrument changes | The new paint grows as a circle from what was pressed, behind the page, in 350 ms (`repaint`). When the instrument changes, the neck and the keys cross-fade too |
| First strum | The strings ring from 6 to 1, 60 ms apart, when Learn first opens in a visit. White keys dip in the same way |
| A chord just learned | Its dashed outline on the Songs page fills in, in 400 ms, the next time the page opens |
| Piano key | Presses down in 80 ms and releases in 120 ms |
| Lane | Moves steadily with the music, with no jumps |
| Page and panel changes | 200 ms fade with a small movement |
| Buttons and cards | Shrink to 0.97 while pressed, in 100 ms |

### Theme animations

Each theme has one animation on the neck or keys, and one small movement of its main drawing. They play when the theme is chosen in Settings, where the piece of neck below the tiles shows them. The one on the neck also plays after a stage tune.

| Theme | On the neck or keys | Main drawing |
|---|---|---|
| Surf | Each string swings in turn, from 6 to 1. White keys dip in turn | The guitar rocks |
| Jazz club | 11 notes drift up and sway | The saxophone sways twice |
| Concert hall | 9 notes glide from the nut along the strings | The piano lifts and settles |
| Synthwave | 15 level bars jump up from the edge with string 6, or from the front of the keys | The sun rises |
| Campfire | 16 fireflies rise and sway | The guitar rocks |
| Record shop | One record rolls along the neck | The record turns once and slows to a stop |

The pieces are in `src/app/components/themeMoves.tsx` and their movement is in `src/index.css`. They lie behind fingers and notes, there are never more than 16, they exist only while they move, and all are gone in 2.5 seconds. `/lab` has a button for each theme.

### Rules

- Animate only `transform` and `opacity`, at 60 frames per second on a mid-range phone.
- Use the duration and distance variables in `src/index.css`. They become zero with reduced motion on.
- **With reduced motion on**, from the device or from Settings: no sliding or rippling. The highlight steps from beat to beat, so the app stays usable.
- Nothing flashes more than three times a second, including at fast tempos.
- A tap always works at once, even in the middle of an animation. Leaving the page stops it.

## Layout

- The main navigation is Learn, Songs, Tools and Settings: a bar at the bottom on phones, and a row of links in the header from 768 px wide.
- Design for a phone first, from 360 px wide. Song and lesson pages also support landscape, because phones sit on music stands. There, the chord and controls move to the left, so the neck and the lane stay in view. Use the `short:` variant in `src/index.css` for this layout.
- Use `px-safe` for side padding at the edge of the screen, so nothing sits under a phone's camera notch.
- Play, tempo and loop stay within thumb reach at the bottom. Touch targets are at least 44 px.
- While a song plays, show only the chord, the parts, the neck or keys, the lane and the controls, and keep the screen awake.
- Space plays and pauses. Arrow keys move between the parts of a song.

## Words

Use short, plain sentences: "Press the strings down close to the fret." Explain a musical term the first time it appears. Never make the student feel slow.

- Say "stage", "lesson" and "done". Do not say "level", "unlock", "streak" or "score" about progress.
- A count is words and numbers the student can use: "Three of seven done".
- A button says what happens next, and keeps that name on the next screen.

## Checking a screen

`main` goes live on merge, so the app must look finished after every pull request. Check a screen that changed:

- [ ] At 360 px, 390 px and 1440 px wide, and on a phone held sideways
- [ ] In all six themes, with the lights up and down. Text is easy to read at both ends of a gradient and over the drawings
- [ ] For guitar, piano and left-handed guitar
- [ ] By keyboard, with a screen reader's labels, and with reduced motion
- [ ] Touch targets are at least 44 px
- [ ] Progress and settings saved by the live version still work
- [ ] No extra weight on pages that do not need it
