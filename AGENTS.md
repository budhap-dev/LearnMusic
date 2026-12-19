# AGENTS.md: rules for AI assistants in this repo

**What this is:** Pick & Keys, a web app that teaches guitar and piano through a guided path, animated diagrams and a songs library.

**Where things stand:** the tick boxes in `docs/PLAN.md` show which pull requests are done. Check them before starting anything.

## Read first
1. `docs/PLAN.md`: what to build next, and what "done" means for it.
2. The document for the area you are changing: `PRODUCT.md`, `ARCHITECTURE.md`, `DESIGN.md` or `SONG_CONTENT.md` in `docs/`.

For anything a student sees, also read `docs/REDESIGN.md`. It wins over `DESIGN.md` and `PRODUCT.md` until Phase 5 in the plan is finished.

## Workflow
- Never commit or push to `main`. It is protected.
- One plan item = one branch = one pull request. Name branches `feat/…`, `fix/…`, `content/…`, `docs/…` or `chore/…`.
- Before writing code, give a short plan for the pull request and wait for a yes.
- Keep to the scope of that item. Put other ideas under "Later" in `docs/PLAN.md`.
- Tick the item in `docs/PLAN.md` in the same pull request, and update any document the change makes wrong.
- Do not merge. The owner reviews and merges. Branches are squash-merged and deleted.

## Content rules (these are firm)
- Never add lyrics, melodies, riffs, solos, tabs or sheet music from copyrighted songs. This covers code, tests, fixtures, comments and commit messages.
- Never copy content from tab, chord or lyrics sites.
- Modern songs are `chord-chart` only. `full-score` is for public-domain works and original exercises, with the source recorded.
- Do not guess musical facts. If a key, tempo, bar count or chord is not confirmed, leave the song as `draft` and list it under `toVerify`.
- Files a user imports stay on their device. Never upload them or commit them.

## Engineering rules
- TypeScript strict, with no `any`. Validate all content with Zod at build time.
- The audio clock is the only source of musical time. Never drive beats with `setInterval`, `setTimeout` or animation durations.
- Chord shapes, notes and fingerings are data. Diagrams draw that data and never hard-code a shape.
- Music theory lives in `src/music/` as pure, tested functions with no React.
- Animate only `transform` and `opacity`. Respect `prefers-reduced-motion`.
- Colour is never the only signal. Pair it with a number, shape or label.
- Everything works by keyboard and at 360 px wide.
- No accounts, analytics or tracking. Progress is stored on the device.
- Check a dependency's licence before adding it. Do not add GPL libraries. State the size cost in the pull request.

## Before opening a pull request
Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. All must pass.
