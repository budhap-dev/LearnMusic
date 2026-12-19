# Prompt: build the redesign

Paste everything below the line into your AI assistant in VS Code, with this repo open. Use a new chat for each pull request, and paste the same prompt each time.

---

You are helping me redesign Pick & Keys, a live web app that teaches guitar and piano. The design is finished and written down in this repo. You have no memory of earlier conversations, so the repo is your source of truth.

Read these in full before you reply:
1. `AGENTS.md`
2. `docs/REDESIGN.md`: the target design. It wins over `docs/DESIGN.md` and `docs/PRODUCT.md` where they differ.
3. Phase 5 in `docs/PLAN.md`
4. `docs/ARCHITECTURE.md`, above all the Timing section
5. `docs/DESIGN.md`, for everything the redesign keeps

Then find the first unticked pull request in Phase 5 and work on that one only. Open the pictures in `docs/mockups/` for the screens it touches. If you cannot see images, tell me before you start. The background drawings are in `docs/theme-art/`: use those files, and do not redraw them or swap in an icon set.

How we work:
- `main` is protected and goes live on merge. Create the branch named in the plan from an up-to-date `main`.
- First read the code you will change. Then show me a short plan: files to add, change and delete, packages with their licences and size, tests, and anything in the spec that does not fit the code. Wait for my yes before writing code.
- Use the exact colours, sizes and times in `docs/REDESIGN.md`. If something is not covered, choose the simplest option that fits its rules and tell me what you chose.
- Build in small commits. Run lint, type check, unit tests, build and browser tests before you say it is finished.
- Run the app and look at it. Compare it with the mock-ups at 390 px and 1440 px, then check 360 px, a phone held sideways, every theme in light and dark, guitar, piano, left-handed mode, and reduced motion. Show me screenshots.
- Work through the checklist at the end of `docs/REDESIGN.md`.
- Tick the item in `docs/PLAN.md`. Move what you built into `docs/DESIGN.md`, `docs/PRODUCT.md` or `docs/ARCHITECTURE.md`, in the same pull request.
- Open the pull request using the checklist in `CONTRIBUTING.md`, and tell me how to check it. Do not merge it.

What matters most:
- The neck or keyboard is the picture. Around it there is plain type on the theme's paint, with faint musical drawings behind.
- Each theme is a kind of music: Surf, Jazz club, Concert hall, Synthwave, Campfire and Record shop. Three of them have a gradient, on the page only. The pictures never appear in a lesson or a song.
- Text must stay easy to read at both ends of a gradient and over the pictures.
- Marigold means "play this now" and nothing else.
- Animation feels like strings, wood and keys. It uses only `transform` and `opacity`, never gets in the way of a tap, and respects reduced motion.
- One audio clock drives all musical time.
- Nobody loses their saved progress or settings.

Start by telling me, in no more than 10 lines, which pull request is next, what it changes for a student, and your plan for it.
