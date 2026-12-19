# Design

> **This is changing.** The new design is in [REDESIGN.md](REDESIGN.md), and Phase 5 in [PLAN.md](PLAN.md) builds it. Where the two differ, REDESIGN.md wins. This file describes what is live now.

## The idea: follow the light

One colour, marigold, always means **play this now**. It moves across the chord timeline, strumming arrows, fretboard and keys on the same beat. Nothing else in the app uses it, so a student always knows where to look.

**Bold outside, calm inside.** Home, the path and the finish screens use large blocks of solid colour, big type and short animations. Inside a lesson there is one main diagram, few words and plenty of space.

Guitar, piano and each stage have their own colour in every theme. Gradients and glows belong to headers, buttons and the theme pictures. Diagrams use solid colours only.

## Logo

A guitar pick with piano keys cut out of it, so one shape stands for both instruments. It is one solid colour and never uses `now`.

The shape is in `src/app/components/Logo.tsx`, `public/favicon.svg` and `public/icon.svg`. After changing `icon.svg`, run `npm run icons` to redraw the home screen icons.

## Colour

| Token | Use | Same in every theme? |
|---|---|---|
| `bg`, `bg-2` | Page, and the colour it fades to | No |
| `surface` | Panels | No |
| `text`, `muted` | Main and secondary text | No |
| `guitar`, `piano` | The instrument's accent | No |
| `stage-1` to `stage-5` | The stage's accent, always with its number | No |
| `blend` | The colour an accent fades to in headers and buttons | No |
| `on-accent` | Text on any accent colour | No |
| `scene-1` to `scene-4` | The theme's picture. Never text | No |
| `now` | Play this now. `#FFC53D`, and text on it is always `#14213A` | Yes |
| `ok` | Completed. `#1B7A4B` light, `#5FCB94` dark | Yes |
| `pop-1` to `pop-5` | Fingers: 1 red, 2 teal, 3 violet, 4 blue, 5 pink | Yes |

The fixed colours are in `src/index.css`, and the rest are in `src/themes.css`. Text and accent colours reach at least 4.5:1 against `bg`, `bg-2` and `surface`, and `on-accent` reaches it along the whole fade from an accent to `blend`. `scripts/colours.test.ts` checks this for every theme, light and dark.

`now` does not stand out enough on a light page by itself. Always give it a dark outline or a shape change as well.

### Themes

The student picks a theme in Settings, separately from light or dark. A theme changes the whole look: colours, button and card shapes, icons, pictures and how things arrive on the page.

| Theme | `data-palette` | Colours | Buttons and cards | Icons | Picture |
|---|---|---|---|---|---|
| Sunset stage (default) | `sunset` | Coral, plum and peach | Round, with a soft shadow | Solid, with the detail cut out | The sun rises between two stage lights |
| Neon synth | `neon` | Hot pink, cyan and indigo | Square, with glowing outlines | Thin double lines | Equaliser bars jump beside a striped sun |
| Vinyl lounge | `lounge` | Terracotta, teal and cream | Thick outlines and a solid shadow | Bold, with an offset tint | A record spins up and the arm drops |
| Campfire | `campfire` | Forest green, wood and cream | Guitar-pick curves with a stitched edge | Drawn twice by hand | A fire flickers and sparks rise |
| Blossom | `blossom` | Rose, jade and lilac | Petal corners and fine borders | Fine lines with a small flower | Petals fall from a branch |

- A theme never changes `now`, `ok` or the finger colours, because those carry meaning. It never changes a diagram's shape or size.
- Build every button, card and bar from the classes in `src/themes.css`, such as `btn`, `card`, `tile`, `hero` and `bar`, so that all themes reach it. Use the corner variables, such as `rounded-(--r-field)`, for anything else.
- Draw icons with `Icon`. Each one is a single set of shapes that every theme draws in its own way.
- A theme's picture (`Scene`) appears on Home, on the finish screens, in Settings and, very faintly, behind the main pages. It never appears on a lesson or song screen.
- Every theme has a light and a dark version and passes the same checks.
- Themes take their ideas from music and the places it is played. They do not use band names, logos or album art.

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

Each theme has its own five stage colours, always shown with the stage number. A lesson uses its stage colour for its header, buttons and timeline.

Every diagram is SVG, has a text description such as "G major: middle finger on string 6, fret 3…", and has a left-handed version where it applies.

## Motion

While music plays, animation only explains timing or movement.

Elsewhere, short decoration is welcome: strings that ring on Home, keys that dip, the theme's picture. It never runs for more than five seconds, never runs while music plays, and stops with reduced motion. Give it the `decor` class.

| Movement | How it behaves |
|---|---|
| Beat highlight | Appears on the beat and fades across it. Driven by the transport |
| Chord change | Fingers slide from the old shape to the new one, starting one beat early. Fingers that stay put do not move |
| Strum | The arrow lights up and strings ripple in the order they are played |
| Piano key | Presses down in 80 ms and releases in 120 ms |
| Timeline | Moves steadily with the music, with no jumps |
| Page and panel changes | 200 ms fade with a small movement, which each theme sets |
| Buttons and cards | A small movement when pointed at and pressed, which each theme sets |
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
