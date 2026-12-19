<img src="public/favicon.svg" alt="" width="72" height="72">

# Pick & Keys

Learn guitar and piano step by step, with animated diagrams that show you exactly what to play and when.

**Try it: [pickandkeys.vercel.app](https://pickandkeys.vercel.app)**

> **Status: early development.** All five guitar stages and the first two piano stages are ready to try: 56 short lessons, from holding the instrument to playing a set of three songs. There is also a guitar tuner. The songs library has five full scores, three songs of our own and three chord loops to practise, all still to be checked by a person. [The plan](docs/PLAN.md) shows what is done.

## What it will do

- **A guided path for each instrument.** Five stages, from holding the instrument to playing along at full speed. Each stage ends with a short "ready to move on" check.
- **Diagrams that move with the music.** Chord shapes, fretboard, piano keyboard, hand positions and strumming arrows all follow the same beat.
- **A songs library.** Public-domain songs come as full scores. Modern songs come as chord charts: key, capo, sections, chords, strumming and easier versions.
- **Practice tools.** Metronome, slow-down, section looping, transpose and capo help.

## Documentation

| Read this | For |
|---|---|
| [Plan](docs/PLAN.md) | Phases, the list of pull requests and open decisions |
| [Product](docs/PRODUCT.md) | Who it is for, screens, learning paths and scope |
| [Architecture](docs/ARCHITECTURE.md) | Stack, folder structure, data model, audio and timing |
| [Design](docs/DESIGN.md) | Colours, type, diagrams and animation rules |
| [Redesign](docs/REDESIGN.md) | The new design being built, with pictures |
| [Song content](docs/SONG_CONTENT.md) | What can and cannot go in the library, and the song format |
| [Release](docs/RELEASE.md) | Hosting, updates and the phone check |
| [Contributing](CONTRIBUTING.md) | Branches, pull requests and checks |
| [AGENTS.md](AGENTS.md) | Rules for AI assistants working in this repo |

## Starting development

You need Node 24.

```sh
npm install
npm run dev
```

To try it on a phone, run `npm run dev -- --host` and open the "Network" address it prints. The phone must be on the same Wi-Fi.

The checks to run before a pull request are listed in [AGENTS.md](AGENTS.md). The browser tests need `npx playwright install chromium` once.

To build the next plan item with an AI assistant, open the repo in VS Code and paste [docs/prompts/start-development.md](docs/prompts/start-development.md) into your AI assistant. To build the redesign, paste [docs/prompts/redesign.md](docs/prompts/redesign.md) instead. To add a song later, use [docs/prompts/add-song.md](docs/prompts/add-song.md).
