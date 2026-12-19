# Contributing

`main` is protected. Every change goes through a pull request.

1. Update `main` and create a branch: `git switch main && git pull && git switch -c feat/chord-diagram`
2. Make one focused change. Pull request items are listed in [docs/PLAN.md](docs/PLAN.md).
3. Run the checks listed in [AGENTS.md](AGENTS.md).
4. Push and open a pull request: `git push -u origin HEAD`
5. Review it, then **squash and merge**. GitHub deletes the remote branch.
6. Tidy up locally: `git switch main && git pull --prune && git branch -D feat/chord-diagram`

## Pull request checklist

Say what changed, which plan item it covers and how to check it. Then confirm:

- [ ] Lint, type check, tests and build pass
- [ ] Works by keyboard, at 360 px wide and with reduced motion
- [ ] No copyrighted lyrics, melody, riff, tab or sheet music
- [ ] Plan item ticked and documents updated
- [ ] Screenshots or a short recording added for visual changes

## Branch names

| Prefix | Use for |
|---|---|
| `feat/` | New features |
| `fix/` | Bug fixes |
| `content/` | Songs and lessons |
| `docs/` | Documentation |
| `chore/` | Tooling and dependencies |

## Protection on `main`

- Changes only through a pull request
- No force pushes and no deletion
- Squash merge only, so history stays in a straight line
- No approvals required, because a sole maintainer cannot approve their own pull request
- The `build` check becomes required once PR 1 adds it (see [docs/PLAN.md](docs/PLAN.md))

## Songs

Read [docs/SONG_CONTENT.md](docs/SONG_CONTENT.md) before adding a song. Pull requests containing copyrighted lyrics, melodies or tabs cannot be accepted.
