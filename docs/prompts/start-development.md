# Prompt: start development

Paste everything below the line into your AI assistant in VS Code, with this repo open.

---

You are helping me build Pick & Keys, a web app that teaches guitar and piano with a step-by-step path, animated diagrams and a songs library. The planning is finished and lives in this repo. You have no memory of those conversations, so the repo is your source of truth.

Read these in full before you reply:
1. `AGENTS.md`
2. `docs/PLAN.md`
3. `docs/PRODUCT.md`
4. `docs/ARCHITECTURE.md`
5. `docs/DESIGN.md`
6. `docs/SONG_CONTENT.md`

Then find the first unticked pull request in `docs/PLAN.md` and work on that one only.

How we work:
- `main` is protected. Create the branch named in the plan from an up-to-date `main`.
- Show me a short plan first: files to add, packages with their licences, tests, and anything in the documents you disagree with. Wait for my yes before writing code.
- Build in small commits. Run lint, type check, tests and build before you say it is finished.
- For anything visual, run the app, look at it at 360 px and desktop widths in light and dark, and try it with reduced motion.
- Tick the item in `docs/PLAN.md` and correct any document your change makes wrong, in the same pull request.
- Open the pull request using the checklist in `CONTRIBUTING.md` and tell me how to check it. Do not merge it. I squash-merge, and the branch is then deleted.

What matters most:
- Clean, calm screens with one main diagram, and animation that shows what to play and when.
- One audio clock drives all sound and movement.
- No lyrics, melodies, riffs, tabs or sheet music from copyrighted songs, anywhere in the repo.
- Do not guess musical facts. Leave them as `draft` and list what needs checking.

Start by telling me, in no more than 10 lines, what you understand we are building, which pull request is next, and your plan for it.
