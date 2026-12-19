# LearnMusic

Learn guitar and piano step by step, with animated diagrams that show you exactly what to play and when.

> **Status: planning.** This repo holds the plan and documentation only. No app code has been written yet.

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
| [Song content](docs/SONG_CONTENT.md) | What can and cannot go in the library, and the song format |
| [Contributing](CONTRIBUTING.md) | Branches, pull requests and checks |
| [AGENTS.md](AGENTS.md) | Rules for AI assistants working in this repo |

## Starting development

Open the repo in VS Code and paste [docs/prompts/start-development.md](docs/prompts/start-development.md) into your AI assistant. To add a song later, use [docs/prompts/add-song.md](docs/prompts/add-song.md).
