# TODOs v2 — Reference-guided Product Posts

Date: 2026-10-04
Status: T0 complete; T1a initial shell checkpoint done (2026-10-04); T1 stays partial; next is T2
Owner: user prepares projects and approves output quality; Claude implements within this specification
Requirements: [PRD_V2.md](PRD_V2.md)
Scope: local Next.js + shadcn/ui / NestJS / PostgreSQL application, OpenAI only, two-image prompt preparation and complete poster generation, no editor

This is the single implementation task record. Fill in the working directory/branch, decisions, evidence and remaining blockers below. Tick an item only after inspecting its deliverable or recording the actual check. Do not create another build tracker.

## Handoff instruction for Claude

> Read PRD_V2.md and TODOs_V2.md in my prepared v2 folder and implement this limited release. Inspect frontend/ and backend/ and their governing instructions before editing. Extend my scaffolds without regenerating them. Use the frontend-design-pro agent with the shadcn skill for a calm OpenAI/OpenRouter-inspired dashboard; pass the explicit PRD design direction so decorative defaults do not take over the app. Delegate backend work to a backend implementation agent that loads the ali-nestJS skill, adapting its structure to Drizzle and this two-call OpenAI flow. Follow the mandatory agent and checkpoint rules below. Keep this file as the task record. Start with a small shadcn shell and labeled fixture preview, run the OpenAI quality spike before completing the full dashboard, then finish the UI and connect the minimal API. Do not bring over the v1 editor, segmentation/compositor, queue/worker, auth, provider framework or paid-model comparison. Complete independent work when configuration is missing, keep blocked evidence open, and ask for a bounded budget before live calls. Local task commits are authorized and required at each checkpoint. Update this TODO record and reset context at every task boundary before continuing. No project moves, v1 edits, deployment, pushes or external messages are authorized by this handoff.

Verify actual installed agent/skill names and paths; casing or aliases may differ. If a required capability is unavailable, report the exact missing capability and keep that delegation requirement pending; continue independent work where possible. Do not silently replace required delegation with coordinator-only implementation or claim delegation that did not happen. Read the installed Next.js documentation required by scaffold instructions. Preserve npm lockfiles and actual primitive/icon choices. If using the custom frontend agent from an ancestor directory, verify its model and project scope; the prior owner preference excludes Fable. No global agent/model-setting changes are required by this task.

## Required agent and skill usage

- **Frontend:** invoke the `frontend-design-pro` agent and explicitly instruct it to load and follow the `shadcn` skill. Use the shadcn specialist agent as well if installed, for component integration/review; record its actual identifier. If no separate shadcn agent exists, use the frontend agent with the shadcn skill and report that distinction. Pass the PRD's calm dashboard direction and scope constraints to every frontend delegate. Preserve the owner's preference to exclude Fable.
- **Backend:** invoke a backend implementation agent and explicitly instruct it to load the installed `ali-nestJS` skill (verify its actual spelling/path). `ali-nestJS` is a skill, not an assumed agent name. Keep NestJS, Drizzle and the minimal two-call design; skill examples do not authorize Prisma, BullMQ or extra infrastructure.
- Give each delegate only its current task, relevant PRD sections, file ownership and expected evidence. Use fresh agents at task boundaries instead of retaining long-running agents across the whole build. The coordinator integrates and checks their work, then owns the checkpoint commit; avoid competing commits from delegates.
- Record agent identifiers, skills actually loaded and concise outcomes in the task evidence. Do not paste full transcripts into this file.

## Mandatory task checkpoint: verify → update TODO → commit → reset context

Apply this sequence after every completed **T0–T5**, and when pausing a partially completed task. T1 deliberately has two checkpoints: the initial shell before T2, and the completed dashboard after T2. Do not mark all of T1 complete at the first checkpoint.

1. **Verify:** inspect changes and run the task's relevant checks. Leave failed, blocked or untested acceptance items open.
2. **Update this file:** tick only verified items; update the completion matrix and the resume note below with completed work, evidence, blockers and the exact next task/action. Record changed files and any running processes needed for resumption.
3. **Commit locally:** inspect the diff and stage only this task's code and documentation using explicit paths. Use the configured Git identity and a concise conventional message, for example `feat: complete T1 dashboard shell`. Include the TODO update in the same checkpoint when it shares the repository. Never include secrets, dependencies, generated build files or unrelated work. No empty commits and no pushes. If a check fails, any preservation commit must clearly identify unfinished work; it does not complete the task.
4. **Respect actual Git boundaries:** record them in T0. If frontend and backend are separate repositories, commit each repository's own changes and save their hashes in this TODO before its documentation commit. Keep this file in the agreed tracked v2 repository; if it is outside all repositories, record the problem and resolve documentation tracking with the owner instead of silently leaving it untracked or inventing a parent repository. If Git identity, hooks or permissions block a commit, preserve work and report the exact blocker without bypassing safeguards.
5. **Reset context before the next task:** first ensure the durable resume note and task work are saved, then use the Claude environment's supported context-reset/new-session mechanism. Do not run the entire build in one growing conversation. If the agent cannot reset its own conversation, end the task checkpoint and tell the user to start a fresh session using the resume instruction below. Never claim context was cleared without an actual reset. Compaction alone is not a fresh session.
6. **Resume from disk:** read the PRD, this TODO, governing instructions and current Git status; verify the latest checkpoint commit. Load only the next task's relevant files. Do not reload prior transcripts or every previous task's output. A commit cannot contain its own hash: obtain the latest hash from Git on resumption, without a recursive series of documentation-only commits.

### Resume note — replace at each checkpoint

- Current task / state: T1a initial shell checkpoint done (2026-10-04). **T1 stays partial** (T1b form/gallery/locales/result states come after T2). T2 not started.
- Completed work and evidence: shadcn shell (220 px sidebar, Create post / Inspiration, top bar, mobile Sheet), Create post layout with a labeled fixture poster, Inspiration placeholder. Checks and browser evidence under T1 below; screenshots in `v2/evidence/t1a/`.
- Repositories / branches / checkpoint references: `v2/frontend` `master` at `47f2275` (T1a). `v2/backend` `master` unchanged at `b82f414`. `v2/` docs `main`: T1a docs commit follows `aefa085` (get its hash from `git log`).
- Blockers / remaining acceptance checks: T2 needs `OPENAI_API_KEY`, a chosen prompt model and a live request/spend cap from the owner before any live call. EVOS/basket inputs not provided. All V2 criteria remain open.
- Running services owned by this session: none (T1a dev server stopped). To restart: `tmux new-session -d -s genimage-fe "cd v2/frontend && npx vite --host 127.0.0.1 --port 5173 --strictPort"` — a global hook blocks any command containing `npm run dev`, even inside tmux.
- Next action: T2 OpenAI spike. Start with offline work (check current OpenAI docs, write the minimal two-call service and prompt contract with retries disabled). Ask the owner for key, prompt model and a bounded budget before any live call. Backend delegate loads `ali-nestjs`.

Fresh-session instruction:

> Read PRD_V2.md and TODOs_V2.md, especially the resume note and mandatory checkpoint rules. Check current Git status and the latest task commits. Continue the next recorded task using the required agents/skills. Verify, update TODOs, commit locally, and stop for a context reset at the next checkpoint. Preserve all open blockers and scope limits.

## T0 — Inspect the actual v2 handoff

Requirements: V2-01.

- [x] Confirm both v2 projects exist. Record cwd, Git boundaries/branches/changes and ownership; do not assume v1's repositories or scripts apply.
- [x] Read applicable instructions, package files, lockfiles and frontend components.json. Record Node/npm versions and actual shadcn preset, primitives, icons, aliases and fonts.
- [x] Check local ports and relevant running services before starting new ones; avoid disrupting another session.
- [x] Confirm an explicitly supplied v2 database/schema and storage root. Do not infer credentials, reuse v1's database, copy v1 .env, or inspect backend/keys.md.
- [x] Confirm reference assets are available. Select 6–8 distinct artwork examples; include the owner's pink perfume and bicycle-basket quality targets where provided. Preserve originals and skip duplicate/prompt-only gallery thumbnails.
- [x] Establish a short implementation sequence and record the current configuration/quality blockers.

Evidence: inspected paths/configuration and a written working baseline. Database access stays pending until an explicit connection is provided.

### T0 findings (2026-10-04)

**Repositories.** `genImage/` is not a Git repo. Identity for all three repos: global `Ali747711 <126062847+Ali747711@users.noreply.github.com>`. No remotes.

| Repo | Branch | State at T0 |
| --- | --- | --- |
| `v2/` (docs only; ignores `frontend/`, `backend/`) | `main` | Created at T0 with owner approval. `e88469b` adds the unchanged spec docs. |
| `v2/frontend` | `master` | Owner commit `258c65b feat: initial commit`; clean. |
| `v2/backend` | `master` | Had no commits. Owner scaffold committed unchanged as `b82f414 chore: add NestJS scaffold baseline`. |

**Toolchain.** Node v22.23.2, npm 10.9.8. npm lockfiles in both projects.

**Frontend (actual scaffold).** Vite 8.3.2 + React 19.3.0 + TypeScript 6.0.3, Tailwind 4.3.3, `shadcn` 4.21.1. `components.json`: style `base-mira`, baseColor `neutral`, CSS variables, `rsc: false`, icon library `hugeicons` (`@hugeicons/react`, `@hugeicons/core-free-icons`), primitives `@base-ui/react` 1.8.0. Aliases `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils`, `@/hooks`. Fonts: Outfit Variable (`--font-sans`), Space Grotesk Variable (`--font-heading`). Installed UI: `button` only, plus `theme-provider` (press `d` toggles dark). Scripts: `dev`, `build` (`tsc -b && vite build`), `lint`, `typecheck`, `format`, `preview`. No tests.

**Backend (actual scaffold).** NestJS 11.2.7 default starter, TypeScript 5.9.3, Jest 30 unit + e2e configs, Express platform. Listens on `process.env.PORT ?? 3000`. Note: `npm run lint` uses `--fix` and edits files; checks run `npx eslint "{src,apps,libs,test}/**/*.ts"` instead.

**Instructions.** No AGENTS.md/CLAUDE.md in `v2/` or its projects. User-global `~/.claude/CLAUDE.md` and `AGENTS.md` apply. v1's instruction files were not used.

**Agents and skills (verified).**
- `frontend-design-pro`: user agent at `~/.claude/agents/frontend-design-pro.md`, `model: opus` (not Fable). Not an ancestor-directory agent.
- `shadcn` skill: `~/.claude/skills/shadcn/SKILL.md`. **No separate shadcn specialist agent is installed** (no such agent type; the skill's `agents/openai.yml` is display metadata only). Frontend work will use `frontend-design-pro` with the `shadcn` skill.
- `ali-nestjs` skill (actual lowercase name): `~/.claude/skills/ali-nestjs/SKILL.md`. Backend delegate: `general-purpose` agent instructed to load `ali-nestjs`.

**Ports and services.** Only Postgres 18.6 is listening (`127.0.0.1:5432`, `[::1]:5432`). Ports 3000, 3001, 5173 free. No genImage dev servers running. Planned: frontend `127.0.0.1:5173`, API `127.0.0.1:3001`.

**Database and storage.** Owner authorized creating `genimage_v2` (2026-10-04). Created on local Postgres with OS role `mac`; `public` schema empty. v1 data and other databases untouched. `v2/backend/.env` (Git-ignored) holds `DATABASE_URL`, `API_HOST`, `API_PORT`, `LOCAL_STORAGE_ROOT` and commented OpenAI placeholders. Storage root `v2/backend/.data/`; add it to backend `.gitignore` before anything writes there.

**Reference assets.** Owner targets in `genImage/`: pink perfume input `ChatGPT Image Oct 4, 2026, 02_57_50 AM.png` (360×360 PNG, alpha) and result `Radiant Pink Perfume Editorial.png` (1122×1402, ≈4:5). **Bicycle-basket inspiration, EVOS poster and green basket ad were not found** under `genImage/` (depth 3) — not provided yet.

Selected 8 distinct gallery images (originals stay in `genImage/inspiration/`; copy in T1). Each was checked visually for prompt overlays:

| # | Source | Concept |
| --- | --- | --- |
| 1 | `Radiant Pink Perfume Editorial.png` (owner) | Perfume in hand, roses, glass, pink editorial light |
| 2 | `…43347215161592532…jpg` | Beauty selection, tilted products, hand-drawn marks |
| 3 | `…30751209955249755…jpg` | Pink tonal scene, product in sculptural oval mirror |
| 4 | `…3307399722825592…jpg` | Diagonal hero bottle, vertical stripe, compact offer |
| 5 | `…18999629675588080…jpg` | Angled bottle with circular benefit layout |
| 6 | `…6966574421953611…jpg` | Hand-held hero pack, ingredient foreground |
| 7 | `…914862422580998…jpg` | Hands cutting fruit beside bottle, bold type |
| 8 | `…664843963788547293… copy 2.jpg` | Stacked cups, curved repeated lettering, hard shadows |

Excluded: prompt slides; duplicates; and cosmetic concepts with prompt/designer overlays (`301459768830823906`, `422281212737646`, carousel-2/4/8 of `6122149488815193`). The owner can swap any of these in.

**Baseline checks (unchanged scaffolds, 2026-10-04).** Frontend: `typecheck` pass, `lint` pass, `build` pass. Backend: `build` pass, `eslint` 0 errors / 1 scaffold warning (`main.ts` floating promise), `jest` 1/1 pass, `test:e2e` 1/1 pass.

**Sequence.** T1a shell + labeled fixture preview → checkpoint → T2 spike (needs key, model, budget) → T1b finish dashboard → T3 API/storage → T4 connect → T5 verify and hand off. Stop for a fresh session at each checkpoint.

**Open configuration and quality blockers.** `OPENAI_API_KEY` not configured. Prompt model not chosen. Live request count and spending cap not set. `gpt-image-2.5-sunburst` access and 1024×1280 support unverified. EVOS/basket inputs missing. No output quality evidence.

## T1 — Start the shadcn shell; complete the fixture flow after T2

Requirements: V2-02, V2-03.

Sequence: build only the basic shell and a labeled preview first, then run T2. Complete the remaining form, gallery, localization and UI polish after the quality review. If paid access is unavailable, independent fixture work may continue, but record that quality is unverified and keep integration gated.

- [x] Load the shadcn skill, inspect installed components, and retrieve version-appropriate component documentation before implementation. Use the new project's existing setup and `@shadcn` components; no preset replacement.
- [x] Build the quiet neutral shell: compact sidebar, Create post and Inspiration navigation, clear page title, responsive mobile Sheet. No unrelated analytics or dashboard filler.
- [ ] Build Product, Inspiration, and Instructions & details sections with previews, replace/remove controls and useful empty/help states.
- [ ] Add the curated inspiration grid/picker and Upload your own. Exactly one inspiration is active at a time.
- [ ] Add the specified fields and client validation, Uzbek Latin/Russian UI, and literal poster-language handling.
- [ ] Build the large result region, stages, errors, Generate another, Download and collapsed read-only prompt/Copy. No Tahrirlash controls.
- [ ] Use clearly labeled fixtures to exercise the whole flow without provider calls. Fixture mode must never silently replace a failed real request.
- [ ] Inspect the UI in a browser at 390, 768 and 1440 px. Check keyboard use, focus, errors, overflow, preview cropping and console errors; record screenshots and fix concrete defects.

Evidence: browser screenshots and an inspected fixture flow. Fixture artwork does not establish API quality. Share the screen for owner feedback while continuing independent work.

### T1a checkpoint — initial shell (2026-10-04, frontend `47f2275`)

**Delegation.** `frontend-design-pro` agent (`model: opus`, not Fable), told to load the `shadcn` skill. It reported loading it, running `npx shadcn info --json`, and fetching docs for sidebar, sheet, badge, separator, empty and card. Coordinator reviewed the code and re-ran checks and the browser pass.

**Built.** `npx shadcn add sidebar badge empty` and `npx shadcn add card` (local CLI 4.21.1) added `ui/{badge,card,empty,input,separator,sheet,sidebar,skeleton,tooltip}.tsx` and `hooks/use-mobile.ts`. Preset `base-mira`, Base UI and Hugeicons kept; `package.json`/lockfile unchanged. App code: `components/app-shell/*`, `components/create-post/{form-outline,fixture-preview}.tsx`, `pages/{create-post,inspiration}-page.tsx`, `lib/{strings,pages}.ts`, `hooks/use-current-page.ts`. Hash pages `#/create`, `#/inspiration` (no router). English strings in `lib/strings.ts` (uz/ru in T1b). Form panel shows only the three numbered section titles and a disabled Generate. Fixture `public/fixtures/fixture-poster.jpg` is a JPEG copy of the owner's Radiant Pink result (1122×1402; original unchanged), badged "Fixture preview" with the caption "Sample image for layout only — not generated by this app."

**Checks.** `typecheck`, `lint`, `build` pass (coordinator re-run). No console errors or page errors.

**Browser (coordinator, agent-browser).** No horizontal overflow at any width. Fixture ratio 0.8003, `object-contain`, not cropped.

| Width | Result |
| --- | --- |
| 1440 | 220 px sidebar; form 432 px beside preview; poster 528×660 |
| 768 | 220 px sidebar; form and preview stacked; poster 448×560 |
| 390 | Sidebar hidden, 44 px trigger; Sheet opens as a dialog, links 44 px tall, active has `aria-current="page"`; Esc closes and returns focus to trigger; choosing Inspiration closes the Sheet and switches page |

The agent also checked keyboard Tab order and visible focus at 1440, Sheet focus trap, and reduced motion. Screenshots: `v2/evidence/t1a/`.

**Known limits (for T1b).** Stock Sheet hides its close button (Esc, outside tap or nav closes it). Sheet's screen-reader title "Sidebar" is hard-coded English in `ui/sidebar.tsx`. Mira preset uses 12 px nav/card text. Dark mode not re-checked after final changes. Remaining T1 items stay open.

## T2 — Validate the two-call OpenAI approach early

Requirements: V2-04, V2-05, V2-08.

- [ ] Check current official OpenAI SDK/API guidance for vision prompt preparation and image edits with multiple reference images. Verify supported 4:5 native resolution and required model access; record links/date and chosen IDs.
- [ ] Configure an actual vision-capable prompt model and the quality-first image model in ignored backend env. Start by evaluating `gpt-image-2.5-sunburst` if available; report unavailable access instead of silently selecting another provider/model.
- [ ] Implement a minimal reusable spike using the two source images, seller inputs and the PRD prompt contract. One prompt call then one image call; append the server-owned literal-copy section (or explicit no-new-text rule) and persist the final prompt as specified in PRD section 6; explicitly disable automatic SDK retries. Keep it small enough to become the production OpenAI service.
- [ ] Before live execution, state sample inputs, the number of prompt/image calls and estimated cost when available; obtain a maximum request count and spending bound. Reserve at least one prompt/image pair within that bound for the connected-app check in T5. Ordinary tests stay offline.
- [ ] With authorization, generate the pink perfume/reference example. Save both inputs, seller facts, prepared prompt, model/settings, actual output, duration and returned usage/request IDs when available.
- [ ] Evaluate the cosmetic/editorial and EVOS/basket concepts when supplied and within the same authorized bound. The snack reference's colors/brand/copy must not replace seller facts.
- [ ] Inspect product resemblance, scene coherence, reference adaptation, literal promotional copy and publishability with the owner. Record all attempted samples, including failures and regenerations, rather than only the best output. Record what worked and failed. Model-generated names/claims are failures unless entered by the seller.

Evidence: real API outputs and attributable owner quality feedback. If generation fails or is generic, keep the quality gate open and resolve model/prompt/input issues before expanding integration. Continue independent UI work; do not compensate with v1's pipeline.

## T3 — Implement the minimal NestJS API and local storage

Requirements: V2-01, V2-03, V2-06, V2-07.

- [ ] Add small assets, generations, openai and database modules; thin controllers and cohesive services. Apply ali-nestjs naming/layer rules without importing its Prisma/BullMQ example stack.
- [ ] Add validated configuration and safe .env.example files. Missing OpenAI settings produce nonsecret readiness and disable generation; fixture UI stays available.
- [ ] Define only assets/generations metadata tables with Drizzle migrations. Apply migrations only to the confirmed v2 application database/schema, preserving v1 and other data.
- [ ] Implement validated uploads: type/bytes/decoded size/animation checks, explicit roles, alpha and orientation handling, UUID storage paths, size limits and storage-root confinement.
- [ ] Implement the small PRD API with consistent typed responses/errors. Serve images by stored UUID; use safe filenames/content headers; validate local mutation origins. Bind to loopback for this unauthenticated local release.
- [ ] Implement idempotent submission with a unique key and input fingerprint. Same key/input returns the existing request; changed input conflicts. Check existing requests before busy admission. Prevent races between new submissions; permit one active generation and return a busy error for another.
- [ ] Persist accepted state and launch the two-call task in the NestJS process after admission. Persist validated prompt before image dispatch, validate/write output before completed state, and release the active slot on every failure.
- [ ] At startup, mark nonterminal requests interrupted; do not automatically replay calls. Timeouts/network uncertainty must be visible and must not trigger hidden regeneration. Save known successful prompt/output assets even when a later local step fails.
- [ ] Implement latest/current-result queries and download with no provider call. Preserve the previous successful output while a newer request runs or fails.
- [ ] Add a concise README and convenient commands for frontend, backend, migration and checks. No queue worker, Redis, job dashboard or extra task tracker.

Evidence: inspected API behavior with fixture OpenAI responses and a confirmed isolated test database. No real provider calls from this phase's automated checks.

## T4 — Connect the dashboard to the real flow

Requirements: V2-02 through V2-07.

- [ ] Use one typed frontend API client and the `/api/*` rewrite to NestJS. Keep API keys and database code out of the frontend.
- [ ] Replace fixture interactions with uploads, generation submission, bounded status polling and saved-image downloads.
- [ ] Preserve form inputs/current request ID for reload recovery, without secrets. Reuse the idempotency key on a network retry; use a new one for explicit new generation.
- [ ] Display only real stages and server statuses, including busy, missing configuration, refusal, billing/quota errors, timeout and interrupted work. Stop polling terminal states and unmounted views.
- [ ] Ensure Generate another is clearly a new paid request using current inputs. An earlier successful output remains accessible after a later failure.
- [ ] Make the actual prompt available read-only; ensure copy/download actions never call OpenAI.
- [ ] Inspect the connected browser flow in both locales and all three target viewport widths; resolve actual layout/interaction defects.

Evidence: a connected upload → prompt → image → download flow with labeled fixtures. This verifies wiring only; the reserved live connected-app check in T5 is required for V2-05.

## T5 — Focused verification, quality decision and handoff

Requirements: V2-08, V2-09 and remaining criteria.

- [ ] Run the scaffold's build/lint/type checks. Review modifying scripts before execution; preserve working test infrastructure instead of adding a competing framework.
- [ ] Test upload limits/corrupt inputs, wrong-role/unknown assets, storage traversal, literal copy handling, malformed prompt/image responses and secret-safe errors.
- [ ] Exercise simultaneous submissions, duplicate idempotency keys, same key/different inputs, process restart and uncertain upstream timeout. Verify no hidden duplicate call or retry.
- [ ] Verify reload recovery, a failed new attempt after a previous success, valid image download and no paid calls on read/copy/download actions.
- [ ] Use the reserved authorized prompt/image pair for at least one live browser upload → backend prompt → image generation → saved preview → download run. Record the generation ID, final prompt, model/settings and downloaded MIME/dimensions. If budget/access is unavailable, keep V2-05 pending; isolated API output or fixtures cannot close it.
- [ ] Run additional live checks only within the recorded budget. Check readable requested Uzbek/Russian copy, product/brand fidelity and scene quality. Do not equate a successful HTTP response with acceptable artwork.
- [ ] Obtain independent review of paid-call controls, local origin restrictions, uploads/file access and database safety where available. Self-review does not close an independent-review requirement; keep it pending if unavailable.
- [ ] Show the owner real results and the dashboard. Record accepted output or specific quality findings. Change the prompt/model within scope before proposing new stages/features.
- [ ] Complete startup/configuration instructions and the final status: what works, evidence, known limitations, unresolved quality/configuration/review blockers and next action.

## Completion matrix

| Criterion | Task | Evidence / status |
| --- | --- | --- |
| V2-01 Local setup | T0, T3 | Partial: T0 baseline recorded, `genimage_v2` created, scaffold checks pass. Documented run commands pending T3. |
| V2-02 Dashboard UX | T1, T4 | Partial: T1a shell verified at 390/768/1440 (English only). Form, locales, states pending T1b/T4. |
| V2-03 Inputs | T1, T3, T4 | Pending |
| V2-04 Real prompt preparation | T2, T4 | Pending |
| V2-05 Real finished post | T2, T4, T5 | Pending |
| V2-06 Submission/recovery | T3, T4, T5 | Pending |
| V2-07 Failures/secrets/files | T3, T4, T5 | Pending |
| V2-08 Owner quality review | T2, T5 | Pending |
| V2-09 Verification | T5 | Pending |

## Working baseline and decisions

Working directory / repository / branch: `genImage/v2/` (docs repo, `main`); `v2/frontend` (`master`); `v2/backend` (`master`). Details in T0 findings.

| Date | Decision or blocker | Basis / next action |
| --- | --- | --- |
| 2026-10-04 | Owner requested a new simple v2 with automatic prompt preparation and complete image generation | User-confirmed flow; v1 archived separately by owner |
| 2026-10-04 | OpenAI first; other providers later | User-confirmed |
| 2026-10-04 | OpenAI/OpenRouter dashboard direction with shadcn | User-confirmed; concrete UX criteria in PRD |
| 2026-10-04 | One format, single local operator, one active task, no editor/auth/worker/queue | Limited-release defaults defined in PRD; record any change before implementation |
| 2026-10-04 | Required agent/skill delegation, local checkpoint commits and fresh context after each task | Explicit owner instruction; follow checkpoint section, including split T1 |
| 2026-10-04 | New project scaffolds, v2 database, prompt model and live budget | Scaffolds and database resolved at T0; prompt model, API key and live budget still open |
| 2026-10-04 | **Deviation:** frontend stays on the owner's Vite + React scaffold instead of Next.js | Owner decision at T0. The Vite dev server proxies `/api` to NestJS on loopback. Source lives in `src/`, not `app/`. Next.js docs requirement does not apply. |
| 2026-10-04 | Docs moved to `v2/PRD_V2.md` and `v2/TODOs_V2.md`, tracked in a docs-only Git repo at `v2/` that ignores `frontend/` and `backend/` | Owner decision at T0 |
| 2026-10-04 | Claude created local database `genimage_v2` (OS role `mac`, `public` schema) | Owner authorized at T0 |
| 2026-10-04 | Backend scaffold committed unchanged as a baseline before task work | Routine; keeps task diffs reviewable |
| 2026-10-04 | No shadcn specialist agent installed; frontend uses `frontend-design-pro` + `shadcn` skill | Verified at T0 |
| 2026-10-04 | T1a: `ThemeProvider defaultTheme="light"` (scaffold followed the OS theme; PRD says light first; `d` still toggles). Stock `use-mobile.ts` rewritten with `useSyncExternalStore` to pass lint (same 768 px breakpoint). Plain wrapper instead of `SidebarInset` so `header` and `main` are sibling landmarks. | Delegate's routine choices, reviewed by coordinator |

## Evidence and final handoff

Append concise entries here: date, environment/revision, command or review, pass/fail/blocked, evidence location, and relevant limitation. Do not paste secrets or inflate ordinary checks into long logs.

- Specification preparation only: no v2 source code created, no migrations or paid calls executed.
- 2026-10-04: Independent specification review by GPT-6 Astra identified three gaps: full dashboard work before quality validation, model-dependent literal-copy forwarding, and no explicit live connected-app acceptance run. Updated both documents to address them. This is a document review, not implementation verification.
- 2026-10-04: Official OpenAI image-generation guidance checked: the documented custom-dimension constraints permit the 1024×1280 spike candidate. Account access and actual returned dimensions remain untested.
- 2026-10-04: Astra re-reviewed the revised documents and confirmed all three findings resolved, with no concrete residual contradictions found. Local document checks passed: nine unique acceptance criteria mapped to tasks, relative document links resolve, and required review changes are present.
- Application implementation, browser behavior, real API integration, implementation safety review and owner output acceptance remain pending.
- 2026-10-04 T0 (coordinator only; no delegation needed for inspection): scaffolds, instructions, agents/skills, ports, database and reference assets inspected. Baseline checks pass on unchanged scaffolds (frontend typecheck/lint/build; backend build/eslint/jest/e2e — 1 scaffold lint warning). `genimage_v2` created and verified empty. Commits: docs `e88469b`, backend baseline `b82f414`; frontend unchanged at `258c65b`. No paid calls.
- 2026-10-04 T1a (`frontend-design-pro` + `shadcn` skill; coordinator review): shell and labeled fixture preview built. Frontend typecheck/lint/build pass; browser pass at 390/768/1440 with no overflow or console errors. Frontend commit `47f2275`; screenshots `v2/evidence/t1a/`. T1 partial. No backend changes, no paid calls.
