# Working rules for this repo

These rules are strict. They come from the owner of the project.

## 1. Use the skills, every time
Before any design, copy, structure, motion or 3D work, load the skills for that stage with the Skill tool, or read `.claude/skills/<name>/SKILL.md` if it is not listed. Work without them does not count as done. Start each piece of work by naming the skills in use, and end it by saying what each one changed.

| Stage | Skills that must be used |
|---|---|
| Research and critique | `ui-research`, `impeccable` (critique) |
| Information architecture | `site-architecture`, `impeccable` (shape) |
| Copywriting | `copywriting`, then `taste-copywriting`, then `stop-slop`, then `copy-editing` |
| Art direction and visual design | `impeccable`, `design-taste-frontend`, `frontend-design` if available |
| Motion and interaction | `emil-design-eng`, `choreograph`, the `gsap-*` skill for the job, `apple-design` or `gestures` for touch and drag |
| 3D | `threejs-fundamentals`, plus the `threejs-*` skill for the job |
| Before showing anything | `impeccable` (audit and polish), `improve-animations`, `break-ui`, `fix-layout-shift`, `mobile-native` |

If two skills disagree, the owner's brief wins, then `impeccable`.

## 2. No assumptions and no inventions
- Never invent facts, products, clients, numbers, quotes or results. Use only what the owner has said or what a named source shows, and say which.
- If a missing fact would change the design, ask for it. One question at a time.

## 3. Work like a top agency
- Bring one recommendation with the reasons. Do not hand over a list of options to choose from.
- Do the work. Do not give the owner tasks that can be done here.
- Do not start a new stage until the owner has approved the last one.
- Test every line and every screen: if it would still work with a competitor's logo on it, it goes.

## 4. Repo habits
- This repo is public. Nothing confidential goes in it.
- Merge to `main` only when the owner says so: merging publishes the site.
- Versions 1 to 4 of the Zyeta homepage are parked. The Zyeta DX website is a separate project and does not reuse their style.
