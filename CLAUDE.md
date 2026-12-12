# Working rules

This repository is a take-home exercise for Groupe Poncelet. What to build is in `PLAN.md`
(scope, scoring rules, data model, API, frontend, tests, milestones, README). The brief is in
`docs/Cas_pratique.pdf`. Read both before starting.

Keep everything as simple as possible: I must be able to explain every line in the interview.

## How we work (feedback loop)
- For each milestone: write the failing test first, show it fails, write the code, run every
  check, show the output.
- Checks: `npm test`, `npm run lint`, `npm run build` in `api/` and `web/`.
- If the same check fails 3 times, stop and explain what you tried.
- Small steps, no unrelated refactors, never weaken or delete a test to make it pass.
- When a milestone is green: commit with a clear conventional message (`feat: …`, `test: …`,
  `docs: …`). One commit per milestone, so the history reads like the plan. Never push.
- Stay inside the scope of `PLAN.md`. If something is unclear, pick the simplest reasonable option and
  note it for the README.

## Code style
- No comments in the code. Clear names instead.
- Small functions. The scoring logic is a pure function with no database or HTTP inside.
- Same names as the brief where possible (`cible`, `critere`, `score`, `completude`).

## My notes file (not committed)
- Keep `NOTES_AMEL.md` at the root, listed in `.gitignore`. Never commit it.
- After each milestone, update it in simple French:
  - what each new file does, in one or two lines;
  - the path of a request through the code (controller → service → database);
  - why each choice was made;
  - 2 or 3 questions an interviewer could ask about this part, with a short answer.
