# Design

## The idea: follow the light

One colour, marigold, always means **play this now**. It moves across the chord timeline, strumming arrows, fretboard and keys on the same beat. Nothing else in the app uses it, so a student always knows where to look.

**Bold outside, calm inside.** Home, the path and the finish screens use large blocks of solid colour, big type and short animations. Inside a lesson there is one main diagram, few words and plenty of space.

Use solid colours, not gradients. Guitar, piano and each stage have their own colour.

## Logo

A guitar pick with piano keys cut out of it, so one shape stands for both instruments. It is one solid colour and never uses `now`.

The shape is in `src/app/components/Logo.tsx`, `public/favicon.svg` and `public/icon.svg`. After changing `icon.svg`, run `npm run icons` to redraw the home screen icons.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#F5F8FB` | `#0F1828` | Page |
| `surface` | `#FFFFFF` | `#1A2639` | Panels |
| `text` | `#14213A` | `#EAF0F8` | Main text |
| `muted` | `#51607A` | `#9DACC4` | Secondary text |
| `guitar` | `#A8480F` | `#F09A5E` | Guitar accents, after copper strings |
| `piano` | `#1D5AB8` | `#7FB0FF` | Piano accents |
| `now` | `#FFC53D` | `#FFC53D` | Play this now. Text on it is always `#14213A` |
| `ok` | `#1B7A4B` | `#5FCB94` | Completed |
| `on-accent` | `#FFFFFF` | `#0F1828` | Text on any solid colour except `now` |
| `pop-1` | `#C42E3F` | `#FF8A8F` | Finger 1, red |
| `pop-2` | `#0A7A70` | `#46D1BF` | Finger 2, teal |
| `pop-3` | `#6A3FD0` | `#B9A0FF` | Finger 3, violet |
| `pop-4` | `#1D5AB8` | `#7FB0FF` | Finger 4, blue |
| `pop-5` | `#AD2A7C` | `#FF8CCB` | Finger 5, pink |

These are CSS variables in `src/index.css`. The text, accent and `ok` colours reach at least 4.5:1 against both `bg` and `surface`. Check any new pair.

`now` does not stand out enough on a light page by itself. Always give it a dark outline or a shape change as well.

### Colour themes

The student picks a theme in Settings, separately from light or dark. The table above shows the default.

| Theme | `data-palette` | Idea |
|---|---|---|
| Copper and ivory (default) | `classic` | Guitar strings and piano keys. |
| Vinyl | `vinyl` | A black record with a red label, and its petrol-blue sleeve. |
| Concert hall | `concert` | Velvet seats, the curtain and the dark above the stage. |
| Jazz club | `jazz` | Late, low light: deep teal walls and a plum spotlight. |
| Festival | `festival` | Posters and stage lights on a summer evening. |

- A theme may change only `bg`, `surface`, `text`, `muted`, `guitar`, `piano` and `on-accent`. The neutral colours in the timeline and the hand are mixed from `text` and `bg`.
- A theme never changes `now`, `ok`, the finger colours or the stage colours, because those carry meaning.
- Every theme has a light and a dark version, uses solid colours, and passes the same contrast checks. `scripts/colours.test.ts` runs them on `src/index.css`.
- Themes take their colours from music, such as an instrument, a stage or a style. They do not use band names, logos or album art.

## Type

- **Headings:** Bricolage Grotesque
- **Text, chord names and numbers:** Atkinson Hyperlegible Next, chosen because similar characters are easy to tell apart

Both are open source and served from the app. Body text is at least 16 px. The current chord name is at least 48 px, so it can be read from a music stand.

## Diagrams

| Diagram | Shows | Rules |
|---|---|---|
| Chord diagram | One guitar chord | Low E on the left, numbered fingers, `x` for muted, `o` for open |
| Fretboard | Notes and scales | Same finger numbers and colours as the chord diagram |
| Keyboard | Notes and chords | Finger numbers on keys, labels `L` and `R` for hands |
| Hand | Finger numbering | Guitar: 1 to 4 from the index finger, and p, i, m, a for the plucking hand. Piano: 1 to 5 from the thumb |
| Strum pattern | One bar | Arrows for down and up, with the count written below. Loud strums have a larger arrow, soft ones a smaller arrow, and muted ones a cross |
| Pick pattern | One bar | String 1 at the top. Letters p, i, m and a show the finger, on the string it plucks, with the count below |
| Timeline | Song progress | Current chord large, next chord visible before it is needed |
| Path map | Five stages, each with a staff that gains a filled note for every finished lesson | Completed, current and upcoming differ by shape as well as colour |
| Staff | Notes to read | Treble clef, with note names when they are being taught |
| Tuner meter | How far a string is from its note | "In tune" is in the middle, too low on the left. Always paired with words that say which way to turn the peg |
| Tab | Strings and frets | String 1 at the top, the same way up as the fretboard |

Each finger keeps its own colour in every diagram, always with its number.

The same colours mark the five stages, always with the stage number: 1 teal, 2 violet, 3 pink, 4 blue, 5 red. A lesson uses its stage colour for its header, buttons and timeline.

Every diagram is SVG, has a text description such as "G major: middle finger on string 6, fret 3…", and has a left-handed version where it applies.

## Motion

While music plays, animation only explains timing or movement.

Elsewhere, short decoration is welcome: strings that ring on Home, keys that dip, notes that pop in. It never runs for more than five seconds, never runs while music plays, and stops with reduced motion. Give it the `decor` class.

| Movement | How it behaves |
|---|---|
| Beat highlight | Appears on the beat and fades across it. Driven by the transport |
| Chord change | Fingers slide from the old shape to the new one, starting one beat early. Fingers that stay put do not move |
| Strum | The arrow lights up and strings ripple in the order they are played |
| Piano key | Presses down in 80 ms and releases in 120 ms |
| Timeline | Moves steadily with the music, with no jumps |
| Page and panel changes | 200 ms fade with a small slide |
| Stage complete | The path draws itself to the next stage, once, in under 1.5 s |

- Animate only `transform` and `opacity`, at 60 frames per second on a mid-range phone.
- Use the duration and distance variables in `src/index.css`. They become zero with reduced motion on.
- **With reduced motion on**, from the device or from Settings: no sliding or rippling. The highlight steps from beat to beat, so the app stays usable.
- Nothing flashes more than three times a second, including at fast tempos.

## Layout

- The main navigation is a bottom bar on phones and a side bar from 768 px wide.
- Design for a phone first, from 360 px wide. Song and lesson pages also support landscape, because phones sit on music stands. There, the count and controls move to the right, so the timeline and diagram stay in view. Use the `short:` variant in `src/index.css` for this layout.
- Use `px-safe` for side padding at the edge of the screen, so nothing sits under a phone's camera notch.
- Play, tempo and loop stay within thumb reach at the bottom. Touch targets are at least 44 px.
- While a song plays, hide everything except the diagram, timeline and controls, and keep the screen awake.
- Space plays and pauses. Arrow keys move between sections.

## Words

Use short, plain sentences: "Press the strings down close to the fret." Explain a musical term the first time it appears. Never make the student feel slow.
