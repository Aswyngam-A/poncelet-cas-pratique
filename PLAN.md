# Plan: scoring acquisition targets

Take-home exercise for Groupe Poncelet (full-stack TypeScript position). The brief is in
`docs/Cas_pratique.pdf`. Deadline: today, 23:59. Time budget: about 6 hours.

## Stack
- Monorepo: `api/` (NestJS + Drizzle ORM + PostgreSQL), `web/` (Next.js App Router, TypeScript)
- Drizzle: schema in TypeScript (`api/src/db/schema.ts`), migrations with drizzle-kit, the
  database client exposed to NestJS as a simple provider. Use JSONB columns for the stored
  calculation data. Queries stay close to SQL.
- TypeScript strict everywhere, no `any`
- Tests: Jest (NestJS default) for unit and e2e (supertest)
- Swagger with `@nestjs/swagger`, served at `/docs`
- Docker Compose: `postgres`, `api`, `web`. The whole project starts with one command:
  `docker compose up --build`

## Scoring rules (exact)
| Critère | Poids | Correspond si |
|---|---|---|
| chiffre_affaires | 30 | 500 000 ≤ valeur ≤ 2 000 000 |
| effectif | 20 | 5 ≤ valeur ≤ 30 |
| naf | 25 | commence par `62` ou `63` |
| region | 15 | égal à `Grand Est` |
| resultat_net | 10 | > 0 |

- Weights and thresholds live in a `parametres` table, seeded with the values above, editable
  through the API. Nothing is hardcoded in the scoring function.
- Each criterion has one status: `correspond`, `ne_correspond_pas`, `inconnu`, `indisponible`.
  - `inconnu`: the value is empty and the registry was not asked or had no value.
  - `indisponible`: the value is empty and the registry was down at the last attempt.
- `inconnu` and `indisponible` are both removed from the calculation.
- score = sum of weights of `correspond` ÷ sum of weights of known criteria × 100
- completude = sum of weights of known criteria ÷ sum of all weights × 100
- If no criterion is known: score is `null`, completude is 0.
- If at least one criterion is `indisponible`, the result says so (`incompletPour: "source_indisponible"`).
- Display format: `84 % calculé sur 71 % des critères` (round to the nearest integer).
  All unknown: `Score non calculable (0 % des critères connus)`.
- Addition (does not change the official score): a range from the worst case to the best case.
  - scoreMin = sum of weights of `correspond` ÷ sum of all weights × 100
    (every unknown or unavailable criterion turns out not to match)
  - scoreMax = (sum of weights of `correspond` + sum of weights of `inconnu` and `indisponible`)
    ÷ sum of all weights × 100 (every unknown criterion turns out to match)
  - When completude is 100, scoreMin = scoreMax = score.
  - Example: Delta Info → score 100, completude 70, range 70 to 100.
- Reliability label from completude: `élevée` (≥ 80), `moyenne` (50 to 79), `faible` (< 50).
  The two thresholds are stored in the `parametres` table, like the weights.
- Sorting: by score descending, then by completude descending. Score `null` goes last.

## Data model
- `Cible`: siren (id), nom, entite, chiffreAffaires, effectif, naf, region, resultatNet.
  For each value the registry can fill (effectif, resultatNet): its origin (`csv` or
  `registre`) and the date it was obtained. Plus the registry status of the last attempt
  (`non_tente`, `ok`, `indisponible`).
- `Parametre`: critere, poids, and its threshold fields.
- `Calcul`: id, siren, createdAt, `entrees` (JSON of the values used), `parametres` (JSON copy of
  the weights and thresholds used), `resultat` (JSON). Replaying a calculation runs the same pure
  function on the stored `entrees` and `parametres`, so it gives the same result even after the
  weights change.

- The list shows each cible's latest stored `Calcul`. A first `Calcul` is stored for every cible
  right after the import. Changing a weight never changes existing calculations: "Recalculer"
  (or an enrichment) stores a new one.

## Import
- The CSV from the brief is in `api/data/cibles.csv`. It is imported at startup if the table is
  empty. Empty cells become `null`, never 0.

## Permissions
- Two fixed users, sent in the `Authorization: Bearer <token>` header:
  `token-horus` → entity Horus, `token-strong` → entity Strong.
- A guard reads the token and puts the entity on the request. Missing or wrong token → 401.
- Every service query filters by the user's entity. A cible of another entity → 403, on every
  route (read, enrich, recalculate).

## Registry (external source)
- A small module in the same API: `GET /registre/:siren` returns effectif and resultatNet from a
  fixed fake list.
- It fails when `?panne=true` is passed, or randomly with the rate set in
  `REGISTRE_TAUX_PANNE` (default 0).
- Enrichment only fills empty values, records origin `registre` and the date.
- The client calls it with a short timeout. Any error → the empty criteria become
  `indisponible`, the rest of the request still succeeds. A registry failure never returns 500.

## API (all documented in Swagger)
- `GET /cibles`: the user's cibles with score, completude, scoreMin, scoreMax, reliability and
  display text, sorted by score then completude
- `GET /cibles/:siren`: one cible with each criterion, its status, value, origin and date
- `PATCH /parametres/:critere`: change a weight or threshold
- `POST /cibles/:siren/enrichir`: call the registry
- `POST /cibles/:siren/recalculer`: compute and store a new `Calcul`
- `GET /calculs/:id/rejouer`: replay a stored calculation and return its result

## Frontend
- One page: a user switch (Horus / Strong), a table of cibles sorted by score then completude.
- The score must read at a glance, without mental arithmetic. Each row shows:
  - the score in large type (`100 %`);
  - a small bar showing the range from scoreMin to scoreMax, with the score marked on it, and
    the text `entre 70 et 100 %`;
  - a reliability badge (`Fiabilité élevée / moyenne / faible`), with text, never colour alone;
  - the official sentence from the brief, smaller: `100 % calculé sur 70 % des critères`.
- Click a row → a side panel with each criterion: status, value, origin (CSV or registre + date).
  Buttons "Enrichir" and "Recalculer".
- Plain CSS, clean and readable. No UI library.

## Tests (required by the brief)
- Scoring unit tests: all match, none match, partial unknown with renormalised weights,
  all unknown (score null, completude 0), unavailable criteria, display text, the range
  (scoreMin and scoreMax, including Delta Info: 70 to 100), reliability label, sorting.
- Replay: change a weight, replay an old calculation, same result as before.
- e2e: user Horus asks for a Strong cible → 403 (read and recalculate).
- e2e: registry down → enrich returns 200, criteria are `indisponible`, the list still works.

## Milestones
| # | Milestone | Budget |
|---|---|---|
| M0 | Monorepo, NestJS, Next.js, Drizzle, Docker Compose with Postgres, `.gitignore` with `NOTES_AMEL.md` | 30 min |
| M1 | Pure scoring function + its unit tests | 45 min |
| M2 | Drizzle schema and migrations, CSV import, parametres, calcul storage, replay + test | 60 min |
| M3 | Token guard, entity filtering, 403 e2e test | 30 min |
| M4 | Fake registry, enrichment, failure handling + e2e test | 45 min |
| M5 | Remaining routes and Swagger | 20 min |
| M6 | Next.js table and side panel | 60 min |
| M7 | One-command Docker run checked from a clean clone, README | 40 min |

## README (in French)
- Lancer le projet : `docker compose up --build`, URLs of the app, the API and Swagger, the two
  tokens.
- Lancer les tests.
- Choix techniques: Drizzle (close to SQL, schema in TypeScript), the range and reliability
  label added next to the official score (and why: a score on 40 % of the criteria must not
  look as solid as one on 100 %), the pure scoring function, how replay works, where permissions are
  checked, how a registry failure is contained.
- Ce que je ferais avec plus de temps.
- Méthode de travail: I designed the model, the rules and the architecture; code written with
  Claude Code, tests first, every change reviewed.
- Questions bonus, answered in a few lines each:
  - 50 000 cibles: a job queue (pg-boss or BullMQ) with workers, rate limiting and retries with
    backoff, enrichment in batches outside the API request, progress tracked per cible.
  - AI activity classification: stored as a separate suggestion with its own status
    (`proposee`, `validee`, `rejetee`), source and date; it never enters the score until a
    human validates it; every validation is traced.

