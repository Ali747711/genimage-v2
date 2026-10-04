# genImage v2 — reference-guided product posts

Local, single-operator app: upload a product photo, pick or upload an inspiration image, write a
brief, and the backend prepares a prompt (OpenAI vision model) and generates one finished 4:5 poster
(OpenAI image model). Requirements: [PRD_V2.md](PRD_V2.md); task record: [TODOs_V2.md](TODOs_V2.md).

| Folder | What | Stack |
| --- | --- | --- |
| `backend/` | API, validation, local image storage, PostgreSQL, the two OpenAI calls | NestJS 11, Drizzle + node-postgres, sharp, openai SDK |
| `frontend/` | Dashboard | Vite, React, Tailwind, shadcn/ui |

## Setup

Requires Node 22+, npm and a local PostgreSQL.

```bash
npm --prefix backend install
npm --prefix frontend install
cp backend/.env.example backend/.env   # then fill in DATABASE_URL and the OpenAI values
npm run db:migrate                     # applies backend/drizzle/*.sql to DATABASE_URL (prints the database name first)
```

`backend/.env` is ignored by Git. Variables set in the shell override it. Without valid OpenAI
settings the API still starts: uploads, reads and `/api/config` work, and generation answers
`503 not_configured`.

## Run

```bash
npm run dev            # API on http://127.0.0.1:3001/api + web on http://127.0.0.1:5173
npm run dev:fixture    # same, but the API uses the labeled fake OpenAI client (no paid calls)
```

Or separately: `npm --prefix backend run start:dev` (real API), `npm --prefix backend run start:fixture`
(fixture API) and `npm --prefix frontend run dev`. Vite proxies `/api` to `127.0.0.1:3001` and keeps
the browser's `Origin`; open the app at `http://127.0.0.1:5173` (the API accepts uploads and generations
only from that origin or `http://localhost:5173`).
`Ctrl+C` stops both processes started by `scripts/dev.mjs`.

**Fixture mode** never reads `OPENAI_API_KEY` and never builds an SDK client. It uses the
`genimage_v2_test` database (migrated on start; any other database name is refused) and
`backend/.data-fixture/`. `/api/config` reports `mode: "fixture"`, generations have
`source: "fixture"`, and the output is a 1024×1280 PNG labeled **FIXTURE**. Put `[fixture:slow]`,
`[fixture:refused]`, `[fixture:billing]` or `[fixture:timeout]` in the creative instructions to
rehearse those states.

**Real mode** sends paid requests to OpenAI for every new generation (one prompt call plus one image
call). Reads, previews and downloads never call OpenAI.

## Checks

```bash
npm run check:backend    # tsc, eslint (no --fix), unit tests, e2e tests against genimage_v2_test
npm run check:frontend   # eslint, vitest unit tests, then tsc -b + vite build
```

Backend e2e tests need the `genimage_v2_test` database (set `TEST_DATABASE_URL`, or the tests derive it
from `DATABASE_URL` by swapping the database name). They migrate and truncate it, and refuse to run
against any other database. Do not run them while the fixture API is running; both use that database.

## Limits of this release

- **Local only, no authentication.** The API binds to loopback and refuses other `API_HOST` values.
  POST requests need an `Origin` from `ALLOWED_ORIGINS` (default: the Vite dev server); CORS is off.
- One generation at a time, run inside the API process (no queue or worker). A second request gets
  `409 busy`. If the process stops mid-request, the next start marks it `interrupted` and never replays it.
- No automatic retries of OpenAI calls. A timeout means the outcome (and the charge) is unknown.
- Images live under `backend/.data/` and are never deleted automatically; clean up manually if needed.
- Fixture and real mode use different databases. After switching modes, open a new tab or remove and
  re-add both images: a restored tab can still show a cached fixture image as uploaded, and Generate then
  answers `400 unknown_asset` (no OpenAI call).
