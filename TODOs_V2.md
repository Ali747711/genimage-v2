# TODOs v2 — Reference-guided Product Posts

Date: 2026-10-04
Status: **T0–T5 complete (2026-10-04). Limited release implemented, verified and handed off locally.** **T6 (owner-requested hybrid dashboard redesign) implemented, verified and independently reviewed (frontend `26f22af`); owner review pending.** T5: live connected-app run `abcc502c-e5dd-493b-8cb8-511093a08130` (PNG 1024×1280) accepted by the owner; the dashboard and uz/ru wording were approved by the owner; independent review PASS. The EVOS packaging-text defect stays recorded (not approved for publication). Nothing pushed or deployed.
Owner: user prepares projects and approves output quality; Claude implements within this specification
Requirements: [PRD_V2.md](PRD_V2.md)
Scope: local Vite + React + shadcn/ui / NestJS / PostgreSQL application, OpenAI only, two-image prompt preparation and complete poster generation, no editor

This is the single implementation task record. Fill in the working directory/branch, decisions, evidence and remaining blockers below. Tick an item only after inspecting its deliverable or recording the actual check. Do not create another build tracker.

## Handoff instruction for Claude

> Read PRD_V2.md and TODOs_V2.md in my prepared v2 folder and implement this limited release. Inspect frontend/ and backend/ and their governing instructions before editing. Extend my scaffolds without regenerating them. Use the frontend-design-pro agent with the shadcn skill for a calm OpenAI/OpenRouter-inspired dashboard; pass the explicit PRD design direction so decorative defaults do not take over the app. Delegate backend work to a backend implementation agent that loads the ali-nestJS skill, adapting its structure to Drizzle and this two-call OpenAI flow. Follow the mandatory agent and checkpoint rules below. Keep this file as the task record. Start with a small shadcn shell and labeled fixture preview, run the OpenAI quality spike before completing the full dashboard, then finish the UI and connect the minimal API. Do not bring over the v1 editor, segmentation/compositor, queue/worker, auth, provider framework or paid-model comparison. Complete independent work when configuration is missing, keep blocked evidence open, and ask for a bounded budget before live calls. Local task commits are authorized and required at each checkpoint. Update this TODO record and reset context at every task boundary before continuing. No project moves, v1 edits, deployment, pushes or external messages are authorized by this handoff.

Verify actual installed agent/skill names and paths; casing or aliases may differ. If a required capability is unavailable, report the exact missing capability and keep that delegation requirement pending; continue independent work where possible. Do not silently replace required delegation with coordinator-only implementation or claim delegation that did not happen. Read version-appropriate Vite/React documentation when needed; the recorded owner scaffold decision supersedes the earlier Next.js assumption. Preserve npm lockfiles and actual primitive/icon choices. If using the custom frontend agent from an ancestor directory, verify its model and project scope; the prior owner preference excludes Fable. No global agent/model-setting changes are required by this task.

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

- Current task / state: **T6 (hybrid dashboard redesign) implemented, verified and independently reviewed; waiting for the owner's review** (the only open T6 item). T0–T5 are done. The prompt model is now `gpt-6-astra` (post-T5 owner request). Frontend `master` is at `26f22af` (T6). The owner's dev servers were stopped for T6 testing and are not running.
- Completed work and evidence: T6 under "T6 checkpoint" (screenshots and scripts in `evidence/t6/`). T5 under "T5 checkpoint" (`evidence/t5/`). The final T5 status is under "Evidence and final handoff"; the post-T5 Astra runs are logged there too.
- Repositories / branches / checkpoint references: `v2/backend` `master` at `93376f2` (unchanged in T5). `v2/frontend` `master` at `26f22af` (T6; `aabaae9` was the T5 favicon). `v2/` docs `main`: the T6 checkpoint commit follows `4c8eb46` (T6 plan). No remotes; nothing pushed.
- Budget: **all recorded live budget is used.** After T5 there were 3 more paid runs: two by the owner, and one by Claude on the owner's explicit request (`0b9614ae`, ≈$0.12). The first owner bound (≤2 prompt / ≤3 image / ≤$1.50) is fully used: 2 prompt + 3 image calls, ≈$0.18. The EVOS bound is fully used (≈$0.062). All five live generations so far cost ≈$0.24 (estimated from the returned usage; the invoice is unverified). **Any further live call needs a new owner bound.**
- Open items (none block this release):
  - The EVOS packaging-fidelity defect (invented "NATURAL FOODS" text) is kept for a later prompt improvement. Nothing is scheduled, and a fix needs a new live bound.
  - The perfume sample facts are placeholders, so the outputs are quality evidence, not posts for a real product.
  - One Russian poster has been generated live (`0b9614ae`); its copy was exact, but the product name was split over two lines.
  - The other limits are listed in the final handoff.
- Running services: **none.** The coordinator's T6 fixture stack (`t6c-api`, `t6c-web`) was stopped. The owner's API and Vite were stopped for T6 testing with the owner's approval (about 16:55); the owner restarts them. The old stray Vite on :5174 is no longer running.
  - API port 3001; web `http://127.0.0.1:5173`. Use `127.0.0.1`.
  - Start servers in tmux with direct commands (a global hook blocks command text containing the npm dev-script phrase): `node scripts/dev.mjs` (real) or `node scripts/dev.mjs --fixture`.
  - Real mode sends a paid request on every Generate. Do not run backend e2e tests while the fixture API is running (they share `genimage_v2_test`).
  - The Playwright plugin browser keeps `sessionStorage` between sessions. Clear it, or remove and re-add the images, after switching between fixture and real mode.
- Next action: **the owner reviews the T7 outputs** (`genImage/results/t7-prompt-v2-v3-comparison.md`) and answers the open T7 questions. T6 owner review stays deferred. Previously: the owner reviews the T6 redesign (start the app with `node scripts/dev.mjs` or the owner's own commands) and the two new strings. Record the feedback in T6 and tick its last item, or fix within T6. Other follow-ups are for the owner to request: the packaging-fidelity prompt improvement (needs a new bound) and the items under "Known limitations". Pushing, deployment and external messages remain unauthorized.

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

### Owner addition — upload components (2026-10-04)

The owner authorized adding `react-dropzone` and official shadcn `Attachment` while the backend delegate builds T2 offline. This is a limited frontend checkpoint, not completion of T1 or T2. The owner reports that the general-purpose backend agent loading `ali-nestjs` is building the OpenAI service, prompt contract, tests, and dry-run-first CLI/run ledger, with no live calls; its checks and results remain subject to coordinator review.

- [x] Delegate the upload addition to `frontend-design-pro` with the `shadcn` skill; assign only `frontend/` files and preserve the backend delegate's work. Confirm existing package/component changes before installing anything, as the owner may already have added them.
- [x] Add/use `react-dropzone` and official `Attachment` with the actual Base UI/shadcn preset. Record installed versions and compatibility findings; preserve npm lockfile, Hugeicons and existing tokens.
- [x] Implement separate product/inspiration selectors with image preview, filename, replace/remove controls, accessible picker, single-file restrictions and clear errors. Preserve one active inspiration; selection or removal must not call OpenAI. Clean up temporary object URLs.
- [x] Use labeled fixture upload states until the API is connected; never represent file selection as a completed server upload. Keep server validation requirements unchanged.
- [x] Check keyboard selection, valid/invalid selection, replacement/removal, preview layout and absence of provider calls; run frontend typecheck/lint/build. Record evidence and commit the frontend checkpoint locally. Coordinator updates this record from the latest disk version; do not reset the coordinating session while the backend delegate is still working. Save both delegates' progress before the next context reset.

- [x] Load the shadcn skill, inspect installed components, and retrieve version-appropriate component documentation before implementation. Use the new project's existing setup and `@shadcn` components; no preset replacement.
- [x] Build the quiet neutral shell: compact sidebar, Create post and Inspiration navigation, clear page title, responsive mobile Sheet. No unrelated analytics or dashboard filler.
- [x] Build Product, Inspiration, and Instructions & details sections with previews, replace/remove controls and useful empty/help states.
- [x] Add the curated inspiration grid/picker and Upload your own. Exactly one inspiration is active at a time.
- [x] Add the specified fields and client validation, Uzbek Latin/Russian UI, and literal poster-language handling. (Wording is model-written; owner review open.)
- [x] Build the large result region, stages, errors, Generate another, Download and collapsed read-only prompt/Copy. No Tahrirlash controls.
- [x] Use clearly labeled fixtures to exercise the whole flow without provider calls. Fixture mode must never silently replace a failed real request.
- [x] Inspect the UI in a browser at 390, 768 and 1440 px. Check keyboard use, focus, errors, overflow, preview cropping and console errors; record screenshots and fix concrete defects.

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

### Upload checkpoint (2026-10-04, frontend `a82d788`)

**Before install.** Neither `react-dropzone` nor Attachment was present (checked `package.json`, lockfile, `src/components/ui/`). `npx shadcn view attachment` / `add --dry-run`: base-mira registry item exists; creates only `ui/attachment.tsx`, skips identical `button.tsx`; its `cn` dependency was already installed (0.4.0); `shimmer` and `scroll-fade-x` come from `shadcn/tailwind.css`; `scrollbar-none` (AttachmentGroup only) is undefined.

**Delegation.** `frontend-design-pro` (`model: opus`, not Fable), told to load `shadcn`; it reported loading it, running `shadcn info --json` and reading the base Attachment docs. Coordinator reviewed code, re-ran checks and did its own browser pass.

**Installed.** `react-dropzone@20.1.2` (adds `attr-accept`, `file-selector`). `npx shadcn add attachment` (CLI 4.21.1) created only `src/components/ui/attachment.tsx`; preset, `components.json` and CSS unchanged. Compatibility: works as shipped with Base UI; overrides by className only — full-width vertical layout, `object-contain` instead of the cropping `object-cover`, and full `text-destructive` for error text (stock `/80` measured 4.11:1, below AA). AttachmentGroup not used. With a validator, react-dropzone 20 never reports `isDragAccept`, so the drag highlight uses `isDragActive && !isDragReject`. `npm audit` reports a high `braces` advisory from the existing `shadcn` CLI chain, not react-dropzone.

**Built.** `lib/image-probe.ts` (header sniffing: format, dimensions, APNG/animated WebP), `lib/image-file.ts` (limits, validator, decode check, error mapping), `hooks/use-image-slot.ts` (`UploadState`, single slot with `{source:'upload'} | {source:'gallery'}` union for exactly one inspiration; owns object URLs), `create-post/{image-dropzone,image-attachments}.tsx`; `form-outline.tsx` steps 1–2 now hold selectors; step 3 stays an outline; Generate stays disabled. Selections use Attachment `state="idle"` with a "Local preview · not uploaded" badge; no simulated upload states.

**Checks (coordinator re-run).** `typecheck`, `lint`, `build` pass. No `fetch`/XHR/`console`/`any` in new code.

**Browser (coordinator, Playwright MCP, fetch/XHR and object-URL hooks).** 1440: product PNG and mirror JPEG selected via the native chooser; previews uncropped (`object-fit: contain`) with format/size/dimensions. Replace inspiration → only the stripe JPEG remains; old URL revoked. `corrupt.png` via Replace → "can't be opened as an image … Your current image is unchanged." Remove → focus returns to the drop area; URL revoked. Keyboard Enter on the focused drop area opened the chooser; `tiny.gif` → "Unsupported file type", linked by `aria-describedby`. `too-big.jpg` (11,000,004 B) → "This file is 10.5 MB. The limit is 10 MB per image." Rejected files created no object URLs. 390 and 768: no horizontal overflow; previews `contain`; actions 32 px tall. Zero fetch/XHR calls; no non-static network requests; no console warnings or errors. The delegate also verified a two-file drop, unmount cleanup (5 created / 5 revoked) and Space activation. Screenshots: `v2/evidence/t1-uploads/` (delegate `01`–`10`, coordinator `coord-01`, `coord-02`).

**Not verified / limits.** Real OS drag-and-drop, screen-reader speech, dark theme, Safari/Firefox, APNG/animated WebP/>30 MP fixtures; no unit tests (no frontend test framework). Client limits use binary units (10 MiB = 10,485,760 B; 20 MiB combined) — **T3 must use the same byte units server-side**. The combined 20 MiB check cannot trigger while each file is ≤10 MiB. Strings are English only (uz/ru in T1b). Remaining T1 items stay open.

### T1b checkpoint — dashboard with fixtures (2026-10-04, frontend `fe56e3e`)

**Delegation.** `frontend-design-pro` (`model: opus`, not Fable), told to load `shadcn`. It reported loading it, running `shadcn info --json`, and reading the docs for field, textarea, toggle-group, dialog, alert, collapsible, spinner and radio-group. The coordinator reviewed the code, sent one fix (failure kinds, below), reran the checks and did its own browser pass. No separate shadcn agent exists (T0).

**Installed.** `npx shadcn add` (CLI 4.21.1) created `ui/{alert,collapsible,dialog,field,label,radio-group,spinner,textarea,toggle,toggle-group}.tsx`. `package.json` and the lockfile are unchanged. There are two small edits to generated files: `ui/spinner.tsx` (a registry type error on `strokeWidth`) and `ui/sidebar.tsx` (optional localized Sheet title/description props).

**Built.**
- **Step 3 fields** (`post-brief.ts`, `brief-fields.tsx`): length limits are counted in code points, 120 / 1,500 / 400 / 1,500. Required fields are trimmed, so whitespace-only text counts as empty. A non-blocking warning appears when the exact text's script does not match the poster language. There is no `<form>` element, so pressing Enter never starts a paid generation. There is no `maxLength`: a counter and an error ask the seller to shorten the text instead of cutting it silently.
- **Gallery** (`lib/inspiration-gallery.ts`, `components/inspiration/*`): 8 byte-identical copies in `public/inspiration/`. Pick #6 was replaced by the plinth lineup (`…1688918607620566…`); the coordinator re-checked all 8 for prompt overlays. #3 has a designer credit inside the artwork, which was accepted because the T2 run already used it. The grid and dialog keep each image's real aspect ratio. A gallery pick and an upload replace each other in the one inspiration slot.
- **State** (`create-post-provider.tsx`): lifted above the page switch, so moving between Create post and Inspiration keeps images, text and the result.
- **Locales** (`lib/i18n/{uz,ru}.ts`): Uzbek Latin by default, switched in the sidebar. Both files share one type, so a missing key fails the type check. `<html lang>` is `uz-Latn` or `ru`. English UI strings were removed.
- **Result region** (`components/result/*`, `lib/generation/{types,view}.ts`):
  - States: empty, active (three stages, plus a 1 s timer counted from `startedAt`), completed, failed, interrupted, busy and not configured.
  - A previous success stays visible and downloadable after a later failure or interruption.
  - Completed results show Download, Generate another, a collapsed read-only prompt with Copy, and a metadata line.
  - The paid-API notice sits beside Generate. A ref guard blocks double clicks.
- **Fixture driver** (`lib/generation/fixture-client.ts`):
  - It implements the `GenerationClient` interface. One import line in `create-post-provider.tsx` selects it, and there is no fallback path.
  - Every record has `source:"fixture"` and shows the badge "Test namunasi" / "Тестовый образец".
  - A dev-only state switcher is gated by `import.meta.env.DEV` and is absent from `dist`.

**Coordinator fix.** The delegate's failure kinds did not match the backend. `FailureKind` is now `configuration | billing_or_quota | rate_limit | refused | invalid_output | timeout | network | upstream | storage | unknown`, with uz/ru messages for each and fixture scenarios for timeout, refused and billing. `mayChargeAgain` keeps the backend meaning: this attempt may already have been billed.

**Checks (coordinator re-run after the fix).** `npx tsc -p tsconfig.app.json --noEmit` pass; `npm run lint` pass; `npm run build` pass (warning: 528 kB JS chunk, over Vite's 500 kB advisory). No `console`, `any`, `fetch`, XHR or storage APIs in the new code.
- **Correction to earlier records:** `npm run typecheck` checks nothing, because the root `tsconfig.json` has `"files": []` (this is in the original scaffold). The earlier "typecheck pass" entries (T0, T1a, upload) therefore showed only that the script ran. The real type checks were the builds' `tsc -b` runs, which did pass. Use `npx tsc -p tsconfig.app.json --noEmit` from now on. The scaffold script was left unchanged.

**Browser.**
- **Delegate (Playwright, 53 screenshots):** 1440/768/390 in uz and ru.
  - Validation and focus on the first invalid field; over-limit text; both mismatch warnings.
  - Gallery dialog by keyboard; Esc returns focus.
  - Inspiration page → Use → Create post keeps the pick; pick ↔ upload replacement.
  - Every result state, and a full fixture run.
  - Download saves the static file; Copy works.
  - Mobile Sheet ("Menyu" / "Меню"), with 44 px targets except the dev switcher.
  - Reduced motion; 0 fetch/XHR; no overflow; 0 console errors on fresh loads.
  - It fixed 13 defects, including a sticky panel clipping the result, a weak focus ring, a top-bar z-index problem, 32 px phone buttons and a red-tinted invalid field.
- **Coordinator (Playwright plugin browser, fresh load):**
  - 1440 uz: the owner's perfume PNG as product, the mirror gallery pick, Cyrillic exact text → the Uzbek mismatch warning shows and generation is not blocked. The fixture run went through the stages to completed; the image is 1122×1402 shown at 477×596 with `object-fit: contain`. 0 fetch / 0 XHR; no overflow.
  - 390 ru: failure after a success keeps the previous image and Download; the only buttons under 44 px are the dev switcher's.
  - 768 ru: the Inspiration page keeps the pick across pages.
  - 0 console errors or warnings on fresh loads. The only logged error was the delegate's earlier hot-reload `useCreatePost` error, which has an HMR-stamped URL.
  - Screenshots: `coord-02`…`coord-06`, and the delegate's `fix-768-{uz-failed-refused,ru-failed-billing}.png`.

**Not verified / limits.**
- Real screen-reader speech, Safari/Firefox, dark theme, real OS drag-and-drop and iOS were not checked.
- No frontend unit tests: there is no frontend test framework. The pure functions in `post-brief.ts` and `generation/view.ts` are ready for tests.
- **Russian text uses a fallback font.** Outfit and Space Grotesk have no Cyrillic, so Russian falls back to the system sans-serif. Adding a Cyrillic-capable font is an owner decision.
- The UI language is not remembered across a reload.
- **The uz/ru wording was written by the model** and needs owner review. Choices to check: "Ilhom" / "Референсы" for Inspiration, "Yaratish" / "Сгенерировать", "Test namunasi" / "Тестовый образец", "tahririy", and "editorial-сцена".
- `perfume-roses.png` is the 1.87 MB original.
- The dev switcher labels are English (dev only).

**For T3/T4.**
- Server limits must match the client: binary MiB, code-point counts, and trimmed required fields.
- The backend must resolve the gallery ids (`perfume-roses`, `beauty-flat-lay`, `oval-mirror`, `diagonal-bottle`, `circular-benefits`, `plinth-lineup`, `fruit-cutting`, `stacked-cups`) to its own copies of those files, and may serve the metadata from `GET /api/config`.
- Safe errors use the failure kinds above, plus `stage`, `outcomeUnknown` and `mayChargeAgain`.
- The T4 client implements `GenerationClient` (`mode:"api"`, `readiness` from `/api/config`):
  - Upload, then POST with an idempotency key, then poll about every 2 s.
  - Map 409 busy to `refused/busy` and 503 to `not_configured`.
  - Fill `startedAt`, `durationMs`, the final prompt, `settings`, `output` and `error`.
  - Seed state from `/api/generations/latest`.

## T2 — Validate the two-call OpenAI approach early

Requirements: V2-04, V2-05, V2-08.

- [x] Check current official OpenAI SDK/API guidance for vision prompt preparation and image edits with multiple reference images. Verify supported 4:5 native resolution and required model access; record links/date and chosen IDs.
- [x] Configure an actual vision-capable prompt model and the quality-first image model in ignored backend env. Start by evaluating `gpt-image-2.5-sunburst` if available; report unavailable access instead of silently selecting another provider/model.
- [x] Implement a minimal reusable spike using the two source images, seller inputs and the PRD prompt contract. One prompt call then one image call; append the server-owned literal-copy section (or explicit no-new-text rule) and persist the final prompt as specified in PRD section 6; explicitly disable automatic SDK retries. Keep it small enough to become the production OpenAI service.
- [x] Read PRD section 4.1 and inspect the local playground's direct multi-image request and preview/metadata patterns. Preserve the active backend delegate's work; integrate only applicable patterns after review. Do not replace the scaffold or add masks, model selectors, batches, browser-storage history or streaming.
- [x] Prepare a manual-prompt baseline from the owner's successful playground test and compare it with the automatic prompt using identical inputs/model/settings. Within the existing authorized budget, allocate one prompt-preparation call and two image calls for an initial pair, plus the reserved connected-app run. Record every attempt, prompt, settings, returned usage, duration, output and owner feedback. If the existing budget does not cover this, keep the comparison pending and obtain an adjusted bound before running it. No live calls are authorized by this documentation update.
- [x] Before live execution, state sample inputs, the number of prompt/image calls and estimated cost when available; obtain a maximum request count and spending bound. Reserve at least one prompt/image pair within that bound for the connected-app check in T5. Ordinary tests stay offline.
- [x] With authorization, generate the pink perfume/reference example. Save both inputs, seller facts, prepared prompt, model/settings, actual output, duration and returned usage/request IDs when available.
- [x] Evaluate the cosmetic/editorial and EVOS/basket concepts when supplied and within the same authorized bound. The snack reference's colors/brand/copy must not replace seller facts. (EVOS run `20261004T042440Z-evos`. Reviewed with a documented defect: invented "NATURAL FOODS" packaging text, so it is not approved for publication. The review is a Codex visual review relayed by the owner, not owner acceptance.)
- [x] Inspect product resemblance, scene coherence, reference adaptation, literal promotional copy and publishability with the owner. Record all attempted samples, including failures and regenerations, rather than only the best output. Record what worked and failed. Model-generated names/claims are failures unless entered by the seller.

Evidence: real API outputs and attributable owner quality feedback. If generation fails or is generic, keep the quality gate open and resolve model/prompt/input issues before expanding integration. Continue independent UI work; do not compensate with v1's pipeline.

### T2 offline checkpoint (2026-10-04, backend `70aa942`) — no live calls

**Docs checked 2026-10-04 (item 1: docs part done; model access open).**
- [Image generation guide](https://developers.openai.com/api/docs/guides/image-generation): `images.edit` takes an `image` array (`toFile`); response `data[0].b64_json`. Custom size rules: multiples of 16, ratio 1:3–3:1, edge ≤3840, 655,360–8,294,400 px → `1024x1280` is allowed. High-quality complex prompts "may take up to 2 minutes".
- [Image prompting guide](https://developers.openai.com/api/docs/guides/image-prompting): Sunburst for quality/precise editing, Flare for speed; number and assign roles to reference images; put exact copy in quotes and ask for no extra text.
- [gpt-image-2.5-sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.5-sunburst): `v1/images/edits` supported; quality `low|medium|high|xhigh|max|auto`; snapshot `gpt-image-2.5-sunburst-2026-09-08`; Tier 1 limit 5 images/min.
- [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna): text+image input, Responses and Chat Completions, structured outputs, reasoning `none`…`max` (default medium).
- **Model access, accepted size and returned dimensions remain untested** until the first live call.

**Configuration (item 2).** The owner set these in ignored `v2/backend/.env` (observed 2026-10-04; key present, value not displayed): `OPENAI_PROMPT_MODEL=gpt-6-luna`, `OPENAI_IMAGE_MODEL=gpt-image-2.5-sunburst`, `OPENAI_IMAGE_SIZE=1024x1280`, `OPENAI_IMAGE_QUALITY=high`, `OPENAI_TIMEOUT_MS` empty (default 300000). Dry run reports READY.

**Delegation.** `general-purpose` agent; it reported loading `ali-nestjs` and used its naming/layout (`src/openai/` module/service; pure logic under `src/libs/`) without its Prisma/BullMQ/GraphQL/Mongoose stack. Independent review: fresh `code-reviewer` agent. Coordinator re-ran all checks and read the paid-call paths.

**Built (item 3).** Deps `openai@7.27.0`, `zod@4.6.5`, `sharp@0.35.5`; `.data/` ignored.
- `OpenAIService.preparePrompt`: one `responses.create` call with `zodTextFormat` strict output, both images as data URLs (product first), local zod validation. Refusal, `incomplete` status or invalid output → typed error, so no image call can follow. `responses.parse` was not used because it loses the request ID and typed errors on failure.
- `OpenAIService.generateImage`: one `images.edit` call, images `[product, inspiration]`, configured size/quality, `n: 1`, `background: opaque`, `output_format: png`. Decodes and validates the output with sharp; reports a size mismatch instead of cropping.
- Client `maxRetries: 0`, and `maxRetries: 0` + timeout passed on every request.
- Prompt contract `prompt-contract.v1` (PRD §6). `assembleFinalPrompt` appends the exact copy verbatim between `<<<EXACT_COPY` / `EXACT_COPY>>>` markers, or a no-new-text rule when empty. Deviation: the prompt model sees the exact copy as numbered lines marked "layout planning only, do not reproduce" so it can plan hierarchy and warn about language mismatch.
- `OpenAICallError`: stage, kind, `outcomeUnknown`, `mayChargeAgain`, request ID, HTTP status/code; never upstream messages or headers.
- `scripts/openai-spike.ts` (`npm run spike:openai`): dry run by default (does not read the key, construct a client or touch the network). `--live --max-runs N` takes an exclusive `ledger.lock`, checks the cap against `ledger.jsonl`, writes an `attempt` line before each provider call and an outcome line after, saves inputs, seller input, settings, prepared prompt, `final-prompt.txt` (before the image call), output and `run.json`. Never retries. Stale locks are never auto-deleted.
- Not wired into AppModule yet; nothing loads `.env` into Nest (T3).

**Checks (coordinator re-run).** `npm run build` pass; `tsc --noEmit` pass; eslint 0 errors (1 existing scaffold warning, `main.ts:8`); `jest` 19 suites / 209 tests pass (delegate-reported coverage before the lock fix: 97.6% statements, 94.6% branches); `test:e2e` 1/1. Dry run on the DRAFT sample: exit 0, "OpenAI client: not constructed", "OPENAI_API_KEY: not read", no ledger or run folder created — `v2/evidence/t2/dry-run-output.txt`.

**Independent review.** Fresh `code-reviewer`, offline only. One HIGH finding: the run-cap check was not atomic, so two concurrent `--live` runs could both pass. Fixed by the delegate with an exclusive lock held from before the ledger read until the run ends (10 new tests); coordinator re-ran all checks. Reviewer found retries, call counts, ledger ordering, verbatim copy, secrets, error mapping and output validation sound. This review covers the offline spike only; T5's independent review of the connected app is still required.

**Live-run proposal (needs owner approval; not authorized).**
- Rates (pricing and model pages, read 2026-10-04): Luna $0.10/M input, $0.50/M output (image-input rate not listed separately). Sunburst $5/M text input, $8/M image input, $30/M image output.
- Output tokens per image are **not officially documented**. A community-posted gpt-image-2 formula (GPT Image 2.5 reportedly shares its token range) gives 6,119 tokens at 1024×1280 for the top quality → ≈$0.18. **Unverified.** Per-run estimate ≲$0.25 (prompt call ≲$0.01). Actual cost is known only from returned `usage`; the SDK marks image `usage` as gpt-image-1 only, so it may be absent (then cost is unknown).
- Calls needed: auto run on the sample (1 prompt + 1 image); manual-prompt baseline (1 image, same inputs and settings); reserved T5 connected-app run (1 prompt + 1 image); one spare pair for a failure or regeneration. **Proposed bound: ≤3 prompt calls, ≤4 image calls, ≤$2.00 total.**
- The CLI has no manual-prompt (image-only) mode yet. Add it under the same ledger/lock/cap before the baseline run.

**PRD 4.1 check after integration (2026-10-04).** The delegates' work was committed before the coordinator read the owner's 4.1 and T2/T4 changes; it was then re-checked against them:
- Playground `47f6f95` (working tree has the noted modified lockfile), `src/app/api/images/route.ts`, read-only: its non-streaming edit call is `images.edit({ model, prompt, image: File[], n, size, quality, output_format, background, moderation })` — the same direct shape as `70aa942`. It sends `moderation: 'auto'`, which matches the API default, so there is no behavioural gap. Its client keeps the SDK's default retries (2) and default timeout. **Do not borrow that**: v2 keeps `maxRetries: 0` per PRD 9.2. Its streaming path is not used.
- Backend `70aa942`: non-streaming SDK types only; no pricing table or cost calculation; usage stored as returned, or null (unknown, not zero); per-call duration recorded.
- Frontend `a82d788`: no streaming, masks, model selector or browser-storage history (the only `localStorage` is the scaffold's theme preference). Uncropped previews match 4.1.
- No code change needed for 4.1 now. Still open: preview/timer (`image-output.tsx`) and metadata (`page.tsx`) patterns for T1b/T4; the manual-prompt baseline mode.

**PRD 4.1 preview/metadata inspection (2026-10-04, read-only, playground `47f6f95`).**
- `src/components/image-output.tsx`: `ElapsedTimer` re-renders every 100 ms from a client `startTime` and shows `N.Ns` with `tabular-nums`; output uses `max-h-full max-w-full object-contain` (uncropped); loading state shows spinner + label + timer; empty state is a single line of text. **Adopt for T1b/T4:** the timer and `contain` preview, but take the start time from the server's request/stage timestamps so a reload shows the real elapsed time, and use a coarser tick (1 s is enough). **Do not adopt:** streaming previews, grid/carousel, Send to Edit, the blurred-base-image edit state.
- `src/app/page.tsx`: each result stores `{timestamp, durationMs, model, quality, background, moderation, output_format, prompt, mode, costDetails}` in `localStorage` history; `durationMs` is measured in the browser around the whole request. **Adopt for T4:** a compact metadata line (model, size, quality, format, duration) next to the collapsed prompt, read from the server generation record (per-call server durations). **Do not adopt:** `localStorage` history, `calculateApiCost` hardcoded pricing (PRD 4.1), clearing the previous image at the start of a new request (`setLatestImageBatch(null)` — v2 keeps the last success), or showing raw `err.message`/upstream `result.error` text (v2 shows mapped safe errors).
- PRD 4.1 inspection is now complete. No v2 code change from it yet; the items above are inputs to T1b/T4.

**Owner decisions for the live spike (2026-10-04, this session).**
- **Live bound approved: ≤2 prompt calls, ≤3 image calls, ≤$1.50 total** (owner chose the smaller option; no spare pair). Allocation: spike auto run 1 prompt + 1 image; manual baseline 1 image; **reserved for T5 connected-app run: 1 prompt + 1 image.** Spike CLI caps therefore: `--max-prompt-calls 1 --max-image-calls 2`. A failed or regenerated spike call consumes the T5 reserve only with new owner approval.
- **Seller sample confirmed as is** by the owner: `v2/evidence/t2/samples/pink-perfume-mirror.draft.json` (sha256 `e0ae7b03…5428`); its placeholder name/copy are accepted for the spike.
- **Manual baseline:** `v2/evidence/t2/samples/manual-prompt.txt` (2,917 bytes, sha256 `5c9b15ce…98ce`) was written by Codex and is untested (`manual-prompt-note.md`). The owner **accepted it as the replacement baseline** for their earlier playground prompt. Record it as a Codex-authored, owner-accepted baseline, not a proven playground prompt. Same two images and image settings as the auto run.

### T2 live spike (2026-10-04, backend `4ed0f6a`)

**Manual-prompt mode (before any live call).** Delegate: `general-purpose` agent; it reported loading `ali-nestjs` (naming/layout only; no Prisma/BullMQ/GraphQL/Mongoose). Added `--manual-prompt <file>` (one `images.edit` call, prompt sent verbatim, no copy section, `manual-prompt.txt` + `final-prompt.txt` written before the call; prompt limit 32,000 chars from the openai 7.27.0 `images.d.ts` comment, not confirmed live). Replaced `--max-runs` with `--max-prompt-calls`/`--max-image-calls`, counted from ledger attempt lines across all runs and modes; the old prompt-only count would have let image-only runs bypass the cap. Independent review: fresh `code-reviewer`, **PASS** (0 critical/high/medium); one LOW note — caps are per `--out` folder, so every live run used the same `../evidence/t2/runs`. Coordinator re-run: build pass, `tsc --noEmit` pass, eslint 0 errors (old `main.ts:8` warning), jest 22 suites / 255 tests, e2e 1/1. Manual dry run: no key read, no client, no files; SHA-256 matches the file (`v2/evidence/t2/dry-run-manual-output.txt`).

**Live runs.** Both used the confirmed sample, identical input bytes and identical `settings.json` (Luna reasoning medium, image detail high; Sunburst `1024x1280`, quality high, png, opaque, n=1, retries 0, timeout 300 s). Console output: `v2/evidence/t2/live-{auto,manual}-console.txt`. No failures, no retries, lock released.

| Run | Calls | Request IDs | Duration | Returned usage | Output |
| --- | --- | --- | --- | --- | --- |
| `20261003T204028Z-auto` | prompt + image | `req_f38dcc21…7242` (prompt), `req_1b6be5b1…8487` (image) | 12.4 s + 33.4 s | prompt: 1,786 in (1,783 cache-write) / 910 out (289 reasoning); image: 731 text + 1,361 image in / 1,510 image out | PNG 1024×1280, ratio 0.8, RGB |
| `20261003T204153Z-manual` | image only | `req_b65f9319…e4d7` | 29.1 s | 563 text + 1,361 image in / 1,510 image out | PNG 1024×1280, ratio 0.8, RGB |

**Model access verified:** `gpt-6-luna` and `gpt-image-2.5-sunburst` both accepted; `1024x1280` accepted and returned at that size; image `usage` is returned (the SDK note said gpt-image-1 only). **Estimated cost ≈ $0.12** (auto ≈ $0.0605: prompt $0.0006 + image $0.0598; manual ≈ $0.0590), computed in Python from the returned usage and the rates recorded in the live-run proposal (pricing pages read 2026-10-04). Unverified: Luna cache-write pricing (billed here as normal input), and the actual invoice. Image output was 1,510 tokens, far below the unverified 6,119 community estimate.

**Prompt model result (auto).** Strict output validated; `warnings: []`; concept summary: a single pink bottle and its reflection replace the inspiration's product on a soft pink set in warm window light. The generation prompt refers to the copy only as "copy line 1/2", forbids image-2 branding and extra products, and the server appended the exact copy verbatim (`final-prompt.txt`, 3,569 bytes).

**Coordinator observations — not owner acceptance.**
- Auto: bottle shape, cap, collar rings and dip tube match image 1; the collar reads silver rather than image 1's rose-tinted metal. Both copy lines are exact and readable, laid out as two lines. It added unrequested props (roses, petals, a gypsophila vase), which fit the brief's mood. The reflection sits centred in the mirror while the bottle stands left of it, so the mirror geometry is questionable. No image-2 branding.
- Manual: similar bottle fidelity; minimal props; both copy lines exact, but "Rose Eau de Parfum" wraps onto two lines and a thin divider rule was added (the manual prompt did not require exact line breaks). Reflection placement is more plausible. No image-2 branding.
- Both are directional evidence from one pair (PRD 4.1); neither shows a clear quality failure. **Owner review is required** for V2-08 and the auto-vs-manual preference.

**Owner quality feedback (2026-10-04, pasted into the coordinating session after reviewing both outputs).**
- **Both look good enough to publish visually. The owner prefers the automatic result** for this advertisement: the bottle is more prominent, the headline stays on one line, and the flowers make the scene richer. The manual version feels more restrained and luxurious with stronger negative space, but the product is smaller.
- Product: both keep the bottle's shape, cap, metallic neck and internal tube; no major packaging distortion or invented label.
- Copy: both render "Rose Eau de Parfum" and "20% chegirma" correctly; the manual version wraps the name onto two lines without changing the wording.
- Mirror reflections look plausible at normal viewing size; not treated as verified photographic accuracy.
- The automatic version's roses suggest a rose fragrance, which is fine only if it matches the real product.
- **Caveat from the owner:** confirm the product name and the 20% discount are real. Coordinator answer: **they are not.** They are placeholders drafted for the spike; the owner confirmed them only for this test. These outputs are quality evidence, not publishable posts for a real product.

**T2 outcome.** The quality gate passes for the perfume/cosmetics concept: the owner accepts the composition and prefers the automatic prompt, so no prompt-template revision is needed before T1b. Generation variability means this one pair is directional, not proof of consistent quality. Still open: the EVOS/basket concept (inputs not supplied; a further live call needs a new bound).

**Open in T2 (updated after owner review).** Only the EVOS/basket concept remains (inputs not supplied; needs a new bound). Owner review and the auto-vs-manual preference are recorded above. Resolved this session: model access, real output, PRD 4.1 inspection, manual baseline, owner bound, sample confirmation. Product image is only 360×360, which may limit fidelity. Undici gives up after about 300 s without response headers whatever the timeout; a longer wait needs a custom Agent. Gallery pick #6 (`…6966574421953611…`) has a visible "Prompt:" text overlay, which contradicts T0's exclusion rule; replace it in T1b.

### T2 EVOS/basket inputs (2026-10-04, during T3) — approved; run below

**Inputs supplied by the owner** in `genImage/` (originals unchanged):

| File | Role | Format |
| --- | --- | --- |
| `images.jpeg` (EVOS "Lavash Time Combo") | Product input | JPEG 335×597 |
| `From Klickpin.com- 952370652479242171-pin-id-952370652479242171.jpg` (TAALI yellow basket) | Inspiration | JPEG 736×1308 |
| `Double Seti Velosiped Savati.png` (owner's green basket ad) | Quality target only; never sent | PNG 1122×1402 |

**Seller facts and bound (owner-confirmed, this session).**
- Name: "Double Seti". Details: "2 ta wrap, 2 ta kartoshka, 2 ta Pepsi, 2 ta sous." No price.
- Exact copy, two lines: `EVOS YANGILIK! Double Seti` / `2 TA WRAP + 2 TA KARTOSHKA + 2 TA PEPSI + 2 TA SOUS`.
- Instruction: use the bicycle-basket composition with EVOS green brand colours and the full set in the basket. Language: uz.
- Saved as `evidence/t2/samples/evos-double-seti-basket.json`.
- New bound: **≤1 prompt + ≤1 image call, ≤$0.50**, separate from the T5 reserve.

**Dry run** (2026-10-04, backend `93376f2`, `evidence/t2/dry-run-evos-output.txt`):
- READY. No client was constructed and the key was not read.
- Seller input is valid, with 2 copy lines.
- Planned calls: 1 prompt + 1 image. No run folder or ledger write.

**Risks to check in review.**
- Image 1 shows one of each item, so "2 of each" relies on the brief.
- The owner's target shows sauce names that are not in the input; invented names count as failures.
- The 335×597 input may limit EVOS packaging fidelity.
- TAALI branding and the input's 35 000 / 55 000 prices must not appear.
- The run is deferred to a fresh session by the checkpoint rule; see the resume note.

### T2 EVOS/basket live run (2026-10-04, backend `93376f2`, no code change)

**Run.** Coordinator ran the resume-note command once: `--live --max-prompt-calls 2 --max-image-calls 3` on `evos-double-seti-basket.json`. The ledger cap check read 1 prompt / 2 image attempts before the run. Exit 0, no retry, lock released. The ledger now has 2 prompt + 3 image attempts. Console: `evidence/t2/live-evos-console.txt`. Folder: `evidence/t2/runs/20261004T042440Z-evos/`. Input sha256 values match the originals in `genImage/`.

| Call | Request ID | Duration | Returned usage |
| --- | --- | --- | --- |
| Prompt (`gpt-6-luna`, reasoning medium, detail high) | `req_3f84a99e…64b0` | 11.0 s | 2,540 in (2,537 cache-write) / 1,028 out (426 reasoning) |
| Image (`gpt-image-2.5-sunburst`, 1024x1280, high, png, opaque) | `req_9786ab5b…02a1` | 35.4 s | 743 text + 1,519 image in / 1,510 image out |

- Output: PNG 1024×1280, RGB, no alpha, 2,251,126 B (checked with `file` and `sips`).
- **Estimated cost ≈ $0.062** (prompt $0.0008 + image $0.0612). Python, from the returned usage and the rates in the T2 live-run proposal. This is within the ≤$0.50 EVOS bound. All four live calls so far ≈ $0.18. The invoice and the Luna cache-write rate are unverified.
- Prompt model: strict output validated. One warning: "Image 1 contains previous promotional copy and pricing; exclude them from the new advertisement." Its concept summary describes an EVOS-green bicycle basket holding the full set. The generation prompt names 2 of each item and refers to copy only as "copy line 1/2". The server appended the copy verbatim (`final-prompt.txt`, 3,398 B).

**Coordinator check against the risks above — not owner acceptance.** The output was compared with image 1 and the owner's target `Double Seti Velosiped Savati.png`, using 1:1 crops.
- Pass: exactly 2 wraps, 2 fries cartons, 2 Pepsi cups and 2 sauce cups.
- Pass: both copy lines are exact and readable. Line 1 shows "Double Seti" in a lighter green; the wording is unchanged.
- Pass: no TAALI branding, and no 35 000 / 55 000 prices. No sauce names were invented: both cups read "KETCHUP", which matches the cup in image 1.
- **Fail (packaging text):** the fries cartons and sauce cups read "EVOS® NATURAL FOODS". Image 1's carton has a different small Uzbek line under "EVOS". "Natural Foods" is invented packaging text that reads as a claim. The sauce cups also have garbled fine print.
- Reference adaptation: it keeps the bicycle basket with a gingham lining. It drops image 2's flat colour backdrop, hard bicycle shadow and handlebar view with hands, and uses a front view against a sunlit green wall instead. The owner's target keeps those cues. This follows the prompt model's own choice ("slightly elevated, front-facing view").
- Wraps, Pepsi cups and carton shapes match image 1 closely, despite the 335×597 input.

**Review (2026-10-04): a Codex visual review, pasted into the coordinating session by the owner in reply to the request for feedback. It is not owner acceptance.**
- The concept and generation approach are acceptable for T2. The owner's target `Double Seti Velosiped Savati.png` is preferred for composition and advertising impact: a larger title, a vivid green background, an angled arrangement and the rider's viewpoint. The new output feels more like a conventional product photograph.
- It keeps the requested quantities and headline copy, and the food looks appetizing.
- **The invented "NATURAL FOODS" packaging text is a material brand-fidelity error.** It is clearly readable and could be read as a product claim, so it **prevents approval for publication**. The fine print on the sauce labels is also garbled.
- Outcome: the evaluation item is closed as reviewed, with a documented defect. The packaging-fidelity issue is kept for a later prompt improvement; no change is scheduled yet (see decisions).

## T3 — Implement the minimal NestJS API and local storage

Requirements: V2-01, V2-03, V2-06, V2-07.

- [x] Add small assets, generations, openai and database modules; thin controllers and cohesive services. Apply ali-nestjs naming/layer rules without importing its Prisma/BullMQ example stack.
- [x] Add validated configuration and safe .env.example files. Missing OpenAI settings produce nonsecret readiness and disable generation; fixture UI stays available.
- [x] Define only assets/generations metadata tables with Drizzle migrations. Apply migrations only to the confirmed v2 application database/schema, preserving v1 and other data.
- [x] Implement validated uploads: type/bytes/decoded size/animation checks, explicit roles, alpha and orientation handling, UUID storage paths, size limits and storage-root confinement.
- [x] Implement the small PRD API with consistent typed responses/errors. Serve images by stored UUID; use safe filenames/content headers; validate local mutation origins. Bind to loopback for this unauthenticated local release.
- [x] Implement idempotent submission with a unique key and input fingerprint. Same key/input returns the existing request; changed input conflicts. Check existing requests before busy admission. Prevent races between new submissions; permit one active generation and return a busy error for another.
- [x] Persist accepted state and launch the two-call task in the NestJS process after admission. Persist validated prompt before image dispatch, validate/write output before completed state, and release the active slot on every failure.
- [x] At startup, mark nonterminal requests interrupted; do not automatically replay calls. Timeouts/network uncertainty must be visible and must not trigger hidden regeneration. Save known successful prompt/output assets even when a later local step fails.
- [x] Implement latest/current-result queries and download with no provider call. Preserve the previous successful output while a newer request runs or fails.
- [x] Add a concise README and convenient commands for frontend, backend, migration and checks. No queue worker, Redis, job dashboard or extra task tracker.

Evidence: inspected API behavior with fixture OpenAI responses and a confirmed isolated test database. No real provider calls from this phase's automated checks.

### T3 checkpoint — minimal API and storage (2026-10-04, backend `93376f2`)

**Delegation.** `general-purpose` agent; it reported loading `ali-nestjs` and reading its REST/tooling references, using only the naming/layering rules (one domain per folder, thin controllers, repositories as the only table readers, `*.client.ts` for storage, pure logic/DTOs/enums/types under `src/libs/`). No Prisma, BullMQ, GraphQL or Mongoose. `OpenAIService` and the prompt contract are unchanged. Independent review: fresh `code-reviewer`, read-only, **PASS**. The coordinator re-ran every check and did its own fixture and real-mode smoke tests.

**Test database.** On the owner's choice in this session, the coordinator created the empty local database `genimage_v2_test` (OS role `mac`). Test helpers, e2e tests and fixture mode refuse any other database name. v1's `genimage_test` is untouched.

**Built.**
- **Dependencies:** `drizzle-orm` 0.45.3 and `pg` 8.23.1; dev `drizzle-kit` 0.31.11, `@types/pg`, `@types/multer`. Multer comes with `@nestjs/platform-express`. `npm audit`: 4 moderate, dev-only (drizzle-kit → esbuild ≤0.24.2); the suggested fix downgrades drizzle-kit, so it was not applied.
- **Modules:** `database`, `assets`, `generations`, `public-config`, `fixture`, `http`, plus the existing `openai`. Shared code is under `src/libs/`. The scaffold hello-world controller was removed.
- **Schema:**
  - Tables `assets` and `generations`, plus `drizzle.__drizzle_migrations`. Migration `drizzle/0000_init.sql`.
  - Unique indexes: `generations_idempotency_key_uq`, `generations_single_active_uq` (one active row at most) and `assets_gallery_file_uq`.
  - Check constraints on gallery and output source, and on positive sizes.
  - Per-call request IDs, returned usage (null when absent) and durations.
- **Config:** zod-validated. `.env` names are allowlisted and the process environment wins. Refuses a non-loopback `API_HOST`. New `ALLOWED_ORIGINS` (loopback origins only; default `http://127.0.0.1:5173,http://localhost:5173`). `.env.example` contains no real values.
- **Uploads:**
  - Memory multer with limits. Server-side sniffing allows JPEG/PNG/static WebP only, ≤10 MiB, ≤30 MP.
  - Animated WebP and APNG are rejected; a new `acTL` check was needed because libvips reads only the first frame. Corrupt files are rejected.
  - Alpha is kept. EXIF orientation is normalized only when needed, otherwise the bytes are stored unchanged.
  - Files are written temp → rename, stored under UUID paths, and checked for root containment lexically on write and by `realpath` on read.
- **Gallery:** `backend/gallery/` holds the 8 files, sha256-identical to the frontend copies. A gallery pick becomes an `inspiration` asset (source `gallery`, deduplicated by sha256), so every generation references asset IDs.
- **Generations:**
  - Admission order: validate → idempotent replay (same fingerprint) or 409 → readiness 503 → busy 409 → insert. It runs under an in-process serial lock and is backed by the unique indexes.
  - The task runs in-process after the 202. The prompt is saved before the image call. Output is validated, then written, then the request is marked completed.
  - Safe error `{stage, kind, outcomeUnknown, mayChargeAgain, message}`. The slot is released on every outcome. No retries (`maxRetries: 0`).
  - At startup, unfinished rows are marked `interrupted` (kind `unknown`, outcome unknown, may have been charged); nothing is replayed.
- **Fixture mode:**
  - `src/main.fixture.ts` (`npm run start:fixture`). It reads only non-OpenAI env names and never the key.
  - It forces `genimage_v2_test` (migrated on start, name-guarded) and stores files in `.data-fixture/` (ignored).
  - A fake client runs inside the real `OpenAIService`. Output is a 1024×1280 PNG labeled "FIXTURE — Local test output, not generated by OpenAI".
  - `mode: fixture` and `source: fixture`. Markers `[fixture:slow|refused|billing|timeout]` in the creative instructions select a scenario.
  - `main.ts` never imports fixture code.
- **Commands and docs:** backend scripts `db:migrate`, `db:generate`, `start:fixture`, `start:fixture:prod`, `test:e2e:cov`, `check`. Docs repo: `README.md`, a scripts-only `package.json` and `scripts/dev.mjs` (starts both processes; `--fixture`; Ctrl+C stops both; no dependencies).

**Checks (coordinator re-run, backend `93376f2` working tree before commit).**
- `npm run build` pass. `npx tsc --noEmit` pass. `npx eslint "{src,apps,libs,test,scripts}/**/*.ts"`: 0 errors, 0 warnings (the old `main.ts` warning is gone).
- `npx jest`: 41 suites / 356 tests. `npm run test:e2e` (against `genimage_v2_test`): 6 suites / 73 tests.
- Delegate-reported coverage: new services, repositories and controllers 91–100%; all source 87.6% in the e2e coverage run.
- The e2e tests cover every upload, admission, flow, failure, startup, download and secret case in the T3 brief, including concurrent submissions, the DB single-active index, symlink escape and code-point limits (120 vs 121 Cyrillic letters, emoji).

**Coordinator smoke tests (2026-10-04).**
- **Fixture API on 127.0.0.1:3001.** `/api/config` returned `ready`, `fixture`, binary-MiB limits, code-point text limits and 8 gallery entries.
  - Product upload of the 360×360 perfume PNG → 201. Generation with gallery `oval-mirror` → 202. Same key again → 200 with the same id.
  - Same key with changed input → 409 `idempotency_conflict`. A new key while active → 409 `busy`.
  - The run passed through `preparing_prompt` → `generating_image` → `completed` in 4.3 s.
  - The view has `source: fixture`, settings, output 1024×1280 and a fixture warning; the final prompt ends with the verbatim `EXACT_COPY` block.
  - Download: `attachment; filename="genimage-20261004-041743-42954790.png"`, `nosniff`, PNG 1024×1280, visibly labeled FIXTURE.
  - `latest` and `latestSuccessful` both returned this run.
- **Rejections:**
  - Missing, `null` and foreign Origin → 403.
  - A fake GIF sent as `image/png` → 400 `unsupported_format`.
  - `..%2F..%2F.env` → 400 `invalid_id`; `/assets/../../.env` → 404.
  - Unknown UUID → 404. A product asset sent as the inspiration → 400 `wrong_asset_role`.
- **Restart:** a `[fixture:slow]` run was killed mid-prompt. After restart it was `interrupted` with `outcomeUnknown: true`, the prompt stayed empty and nothing was replayed.
- **Migration and real mode:** `npm run db:migrate` applied `0000_init` to **`genimage_v2`** (2 tables, 1 migration row, 0 rows). Real mode (`node dist/main.js`) connected to `genimage_v2` and `/api/config` returned `ready`/`api`; **only GETs were sent**. No `sk-` string appeared in the responses or the log. All servers stopped.

**Independent review (fresh `code-reviewer`, read-only): PASS, 0 critical/high/medium.** It checked paid-call controls, uploads and file access, Origin handling (case, suffix spoofing, `null`), secrets and errors, and database guards. LOW notes, accepted:
1. `assertCombinedInputSize` in `libs/image/image-inspection.ts` (from T2) is unused by the app; the combined check is in `GenerationsService`.
2. GETs have no Origin check, so a DNS-rebinding page could read the operator's non-secret data (seller text, images). This is accepted for the loopback-only release.
3. The gallery find-then-insert is safe only because one process runs; a second process could produce a generic 500.

Coordinator LOW notes:
- If recording a failure in the database itself fails, the row stays active and new requests get `busy` until a restart marks it interrupted.
- The field message reads "Expected a inspiration image" (grammar, cosmetic).

**Deviations, accepted by the coordinator.**
- The gallery lives in `backend/gallery/` (not `assets/inspiration/`).
- New env name `ALLOWED_ORIGINS`.
- Oversize upload → 413 (not 400).
- An idempotent replay → 200 with the current status.
- An APNG check was added; it applies to generated output too.
- Fixture mode migrates the test database on start.
- Interrupted → kind `unknown`, `mayChargeAgain: true`.
- If a later step fails after the output file is saved, `output_asset_id` is kept but the view shows `output: null`, because download is for completed results only.
- EXIF rotation re-encodes once (JPEG/WebP quality 95, PNG lossless).

**For T4.**
- **Request body:** `{ productAssetId, inspiration: { assetId } | { galleryId }, seller: { productName, productDetails?, exactText?, creativeInstructions, posterLanguage } }`. The frontend `offerDetails` maps to `productDetails`.
- **Headers:** `Idempotency-Key` is 16–128 characters of `[A-Za-z0-9_-]`; JSON only.
- **Responses:** errors are `{ error: { code, message, fields? } }`. 503 `not_configured` → readiness; 409 `busy` → refused/busy; 409 `idempotency_conflict`; 413 `file_too_large`.
- **Generation view:** matches the frontend `Generation` type, plus `inputs`, `conceptSummary`, `warnings`, `createdAt`, `updatedAt` and `completedAt`. Show `warnings` with the result.
- **Readiness and labels:** `/api/config` `mode: fixture` must show a visible fixture label in the UI.
- **Proxy:** the Vite proxy must keep the browser's `Origin` (the backend checks it exactly).

**Not verified / limits.**
- The root `dev.mjs` was only tested in fixture mode (by the delegate).
- No live calls were made in T3.
- No browser has used the API yet (T4).
- The DNS-rebinding GET exposure is accepted, see above.
- Old uploads are never cleaned up (manual, per PRD).

## T4 — Connect the dashboard to the real flow

Requirements: V2-02 through V2-07.

- [x] Use one typed frontend API client and the Vite development-server `/api/*` proxy to NestJS on loopback. Keep API keys and database code out of the frontend.
- [x] Replace fixture interactions with uploads, generation submission, bounded status polling and saved-image downloads.
- [x] Preserve form inputs/current request ID for reload recovery, without secrets. Reuse the idempotency key on a network retry; use a new one for explicit new generation.
- [x] Display only real stages and server statuses, including busy, missing configuration, refusal, billing/quota errors, timeout and interrupted work. Stop polling terminal states and unmounted views.
- [x] Ensure Generate another is clearly a new paid request using current inputs. An earlier successful output remains accessible after a later failure.
- [x] Make the actual prompt available read-only; ensure copy/download actions never call OpenAI.
- [x] Adapt the playground's useful preview/timer patterns to the existing stack: large uncropped output, actual elapsed time, collapsed final prompt/settings metadata and understandable errors. Preserve the previous completed output during a new request or failure. Retain polling; do not introduce partial-image streaming.
- [x] Inspect the connected browser flow in both locales and all three target viewport widths; resolve actual layout/interaction defects.

Evidence: a connected upload → prompt → image → download flow with labeled fixtures. This verifies wiring only; the reserved live connected-app check in T5 is required for V2-05.

### T4 checkpoint — connected dashboard (2026-10-04, frontend `868749b`)

**Delegation.** `frontend-design-pro` (`model: opus`, not Fable), told to load `shadcn`.
- It reported loading the skill, running `shadcn info --json`, and reading the alert, button, badge, skeleton, empty, spinner and Attachment docs. It added no shadcn components.
- A Mac shutdown at about 14:17 interrupted the run. The coordinator resumed the same agent; its work was intact on disk. It re-read its last file, restarted the servers and re-ran every check.
- Independent review: a fresh `code-reviewer`, read-only (details below).
- The coordinator re-ran every check and did its own browser pass.
- **Fixture API only. No live calls in T4.**

**Built (frontend only).**
- **Proxy:** `vite.config.ts` proxies `/api` to `http://127.0.0.1:3001` with no `changeOrigin`, so the browser's `Origin` reaches the backend. A real browser upload returned 201; a curl POST through `:5173` with no Origin returned 403.
- **One client:** `src/lib/api/` (`client`, `http`, `schemas`, `generation-request`, `upload-errors`).
  - Responses are validated with `zod/mini`.
  - URLs must be same-origin `/api/...`, and a download URL must be that generation's own route.
  - Server `error.message` text is never shown.
  - `GenerationClient` is now `loadConfig` / `loadLatest` / `getGeneration` / `submit` / `uploadAsset`, and `apiClient` is its only implementation. **The frontend fixture client, the dev switcher and `public/fixtures/fixture-poster.jpg` were removed.** Fixture runs now come only from the labeled backend fixture mode.
- **Uploads:** an image is uploaded when it is selected (`POST /api/assets` with its role), and Attachment shows real uploading, uploaded and error states.
  - Any rejection restores the previous image or gallery pick and shows a localized reason.
  - Replacing or removing an image aborts its upload.
  - Generate stays disabled while an upload is running.
- **Submit and poll** (`lib/generation/{state,submission,poller,recovery}.ts`, `hooks/use-generation.ts`):
  - Each Generate creates a fresh `crypto.randomUUID()` key. The pending `{key, body}` is saved before the POST.
  - It is cleared on a definite answer: 2xx, 4xx, or 503 `not_configured`.
  - It is kept as **unconfirmed** on a network error, a 5xx, or an unreadable 2xx. Unconfirmed offers **Resend** (same key and body) and **Discard** (clears the entry, then GETs config and latest only). **While unconfirmed, Generate, Generate another and Try again are disabled.** Nothing is ever resent automatically.
  - Polling runs every 2 s, one request at a time, only while the status is active. It stops on a terminal status or unmount. After 5 failed reads it shows "lost" with a GET-only Reconnect.
- **Reload recovery:**
  - `sessionStorage` key `genimage.v2.form` holds the brief, the uploaded asset metadata or gallery id, and the pending submission. It holds no bytes, `blob:` URLs or secrets.
  - On load, `/api/config` and `/api/generations/latest` decide what is shown. A stored pending entry is dropped when latest matches its body.
  - **Deviation:** the current generation ID is not stored, because `/latest` covers the single-operator case (removed after review).
- **Labels and results:**
  - The sidebar shows connection, readiness and mode. Fixture mode replaces the paid notice with free local-test wording.
  - The result shows: the server-timed elapsed counter; an uncropped `object-contain` preview; Download from the server `downloadUrl`; a collapsed read-only final prompt with Copy; a metadata line (model · size · quality · format · server duration); and an advisory "Model notes" alert with `conceptSummary` and `warnings`.
  - A failed request's notes and prompt appear above "Previous result".
- **i18n:** new uz/ru strings for connection, unconfirmed, rejection reasons, notes and mode. They were written by the model and **need owner review**, notably "Qayta yuborish" / "Отправить повторно", "Bekor qilish" / "Сбросить", "Model eslatmalari" / "Заметки модели" and "Server rejimi: test namunalari".
- **Tests:** added Vitest (`test`, `test:coverage`), 10 files beside the modules. The root `check:frontend` now runs them.
- **Dependencies:** `zod` 4.6.5; dev `vitest` 5.0.3 and `@vitest/coverage-v8` 5.0.3. `npm audit`: 7 high, all from the pre-existing `shadcn` CLI chain.
- **Not part of T4:** the favicon change (`index.html` → `/picture.png`, plus new `public/picture.png`, about 13:50). The delegate reports it did not make it. It is left uncommitted pending the owner.

**Checks (coordinator re-run after the review fixes).**
- `npx tsc -p tsconfig.app.json --noEmit` and `-p tsconfig.node.json`: pass.
- `npm run lint`: pass.
- `npm run build`: pass. The bundle is 585 kB (186.7 kB gzip); Vite's >500 kB advisory was already there at 528 kB.
- `npx vitest run --coverage`: **10 files, 111 tests.** Coverage on `src/lib/{api,generation,session}`: 99.56% statements, 98.87% branches.
- No `console` and no `any` outside tests. Root `npm run check:frontend`: pass.

**Browser — delegate** (standalone Playwright with system Chrome; scripts in `evidence/t4/scripts/`; about 90 screenshots in `evidence/t4/`):
- **Main flow** at 1440/768/390 in uz and ru: a real upload (201); a gallery pick sends no request.
  - **A double click sends 1 POST (202).** All three stages show, then completed.
  - **The download is a PNG, 1024×1280.** Copy matches the shown prompt.
  - **Read, copy and download send 0 POSTs.** No overflow.
- **Reload mid-run:** 0 POSTs after the reload, and polling resumed.
- **Failures:** refused, billing and timeout after a success keep the previous image downloadable. Busy returns 409 with a notice.
- **Real outages:** API down at load, or stopped mid-run, then restarted → interrupted, with 0 POSTs.
- **Mocked, labeled as such:** not configured (`/api/config` and a 503 POST); API-mode paid wording; 400 field errors.
- **Injected:** a lost POST response → unconfirmed → Resend reuses the key and gets a 200 replay (no second server request); a send aborted before reaching the server survives a reload with 0 POSTs. **After the review fix:** Generate is blocked while unconfirmed; Discard sends 0 POSTs and only GETs config, latest and assets; a reload with a matching terminal latest shows no stale notice.
- **Upload rejection:** every corrupt file the delegate could make is rejected by the client's decode check before upload. The server's real 400 `corrupt` was therefore injected, and the UI keeps the previous image.
- **Keyboard:** focus goes to the result heading on generate; Resend and Reconnect are reachable with a visible focus ring.

**Browser — coordinator** (Playwright plugin browser, fresh load from `about:blank`; screenshots `coord-01…03`):
- **1440 uz:** the page seeded from `/latest` (the interrupted run with the earlier success kept).
  - Real product upload (201, "Yuklandi") plus the `oval-mirror` pick → **a double click sent 1 POST (202)**.
  - The session snapshot has form data and IDs only.
  - **A reload mid-run sent 0 POSTs.** The timer continued from the server time, the run completed with a 1024×1280 `contain` preview, and the form text came back.
  - Download fetch: 200, `image/png`, sent as an attachment, 1024×1280. Copy matched the shown prompt, including the verbatim `EXACT_COPY` block. 0 POSTs.
- **390 ru:** `[fixture:billing]` after a success sent 1 POST and showed a localized alert with stage and charge wording. The previous image stays visible and downloadable. No targets under 44 px, no overflow.
- **768 ru:** no overflow.
- After the fixes, Generate is enabled after a failure. A fresh load had 0 console errors or warnings; earlier `useLocale`/`useCreatePost` errors appeared only after hot reloads in a long-open tab.
- The coordinator's finding (failed-request notes shown below "Previous result") was fixed by the delegate.

**Independent review (fresh `code-reviewer`, read-only): PASS with 1 HIGH, 2 MEDIUM, 1 LOW.**
- **HIGH:** Generate stayed enabled while a submission was unconfirmed. A fresh-key click could pay twice if the lost POST had already finished. **Fixed:** the gate lives in the pure `canGenerate`; Discard was added; tests added.
- **MEDIUM:** reload cleared a pending entry only on an active match. **Fixed:** it is also cleared on a terminal match (`recovery.ts`, tested).
- **MEDIUM:** there are no hook-level tests (`use-generation`, `use-image-slot`, `use-session-recovery`); the logic they call is unit-tested and the browser runs cover the hooks. **Accepted as a limit** (no jsdom/RTL added).
- **LOW:** the unused `generationId` in the session snapshot. **Removed.**
- **Re-verification (same reviewer, read-only, after the fixes): PASS, no outstanding issues.** It found no remaining route to a fresh-key POST while unconfirmed. It traced the Inspiration page, keyboard activation (Base UI `useButton` honours `disabled`), the window between Discard and the refresh, reconnect-to-unreachable, and a reload with a non-matching latest (Discard is always available, so the operator is never stuck). It also confirmed the new tests check behaviour. vitest 111/111; tsc clean.

**Not verified / limits.**
- No real-mode run (no live calls). Not-configured was mocked only.
- No server-only upload rejection is reachable from a browser, because the client decode check rejects those files first.
- A restored image whose asset was deleted on the server shows a broken preview until it is replaced; Generate then gets a localized 400 `unknown_asset`.
- The client keeps its own copies of the upload limits (equal to the server's) rather than reading them from `/api/config`.
- Not checked: Safari, Firefox, screen-reader speech, OS drag-and-drop.
- Already open: the UI language resets on reload, and Russian uses a fallback font.

## T5 — Focused verification, quality decision and handoff

Requirements: V2-08, V2-09 and remaining criteria.

- [x] Run the scaffold's build/lint/type checks. Review modifying scripts before execution; preserve working test infrastructure instead of adding a competing framework.
- [x] Test upload limits/corrupt inputs, wrong-role/unknown assets, storage traversal, literal copy handling, malformed prompt/image responses and secret-safe errors. (Existing T3 e2e and unit tests; mapping below.)
- [x] Exercise simultaneous submissions, duplicate idempotency keys, same key/different inputs, process restart and uncertain upstream timeout. Verify no hidden duplicate call or retry. (Existing T3 e2e and T4 browser runs; mapping below.)
- [x] Verify reload recovery, a failed new attempt after a previous success, valid image download and no paid calls on read/copy/download actions. (Live run, plus T4 for the failure after a success.)
- [x] Use the reserved authorized prompt/image pair for at least one live browser upload → backend prompt → image generation → saved preview → download run. Record the generation ID, final prompt, model/settings and downloaded MIME/dimensions. If budget/access is unavailable, keep V2-05 pending; isolated API output or fixtures cannot close it.
- [x] Run additional live checks only within the recorded budget. Check readable requested Uzbek/Russian copy, product/brand fidelity and scene quality. Do not equate a successful HTTP response with acceptable artwork. (No additional calls: the budget is used up. The Uzbek copy, fidelity and scene of the live run were checked. **No Russian poster has been generated live**; this is listed under limitations.)
- [x] Obtain independent review of paid-call controls, local origin restrictions, uploads/file access and database safety where available. Self-review does not close an independent-review requirement; keep it pending if unavailable.
- [x] Show the owner real results and the dashboard. Record accepted output or specific quality findings. Change the prompt/model within scope before proposing new stages/features.
- [x] Complete startup/configuration instructions and the final status: what works, evidence, known limitations, unresolved quality/configuration/review blockers and next action.

### T5 checkpoint — verification, live run and handoff (2026-10-04, frontend `aabaae9`, backend `93376f2`)

**Delegation.** No implementation delegate was needed: T5 added no product code. Independent review: a fresh `code-reviewer`, read-only. The coordinator ran the gates, the live run and the browser checks. The coordinator made the one-attribute favicon `type` fix (`image/svg+xml` → `image/png`) itself, without a frontend delegate. It was an owner-requested fix to the owner's own change and needed no design work.

**Gates (coordinator, 2026-10-04 15:03).** The scripts were read first; they do not modify files (no `--fix`).
- Backend `npm run check`: `tsc --noEmit`, eslint 0/0, jest 41 suites / 356 tests, e2e 6 suites / 73 tests on `genimage_v2_test`. All pass.
- Root `npm run check:frontend`: lint pass, vitest 10 files / 111 tests, `tsc -b` + vite build pass (585 kB chunk advisory, as before). `npx tsc -p tsconfig.app.json` and `-p tsconfig.node.json`: pass.
- After the favicon fix, the frontend build was rerun: it passes, and `dist/index.html` has `type="image/png"`.

**Items 2–4: existing evidence.** No new focused checks were needed.
- Uploads, limits, corrupt, animated/APNG, traversal and symlink escape: `test/assets.e2e-spec.ts`. Wrong-role, unknown, malformed and output-role IDs: `generations-admission.e2e-spec.ts`.
- Literal copy: `prompt-contract.spec.ts`, plus the flow e2e test that checks the verbatim `EXACT_COPY` block.
- Malformed prompt output (not JSON, schema violation, truncated, refusal) and malformed image output (no data, non-image base64): the OpenAI service specs and `prompt-response.spec.ts`. The flow e2e test also covers "invalid prompt output". Secret safety: the flow e2e test "never exposes the API key".
- Concurrent submissions, same key replay, same key with changed input, busy, and the DB single-active index: admission e2e. Restart → interrupted with no replay: `startup.e2e-spec.ts`. Image timeout → outcome unknown with no retry: flow e2e. `maxRetries: 0`: service specs.
- Failure after a success keeps the previous image: T4 browser (refused, billing, timeout).
- Reload, download and no paid calls on read, copy or download: the live run below.

**Independent review (fresh `code-reviewer`, read-only): PASS, no CRITICAL/HIGH/MEDIUM.** It covered paid-call controls end to end, origin restrictions, uploads and file access, database safety, and secrets/errors. It ran tsc in both projects, jest 356 and vitest 111. It found only the LOW notes already accepted in T3 and said nothing should block the paid run.

**New LOW (coordinator): stale browser session across modes.** The plugin browser restored a T4 fixture session: a fixture-database product asset and `[fixture:billing]` in the instructions. In real mode that asset returns 404, but the browser showed it from its `immutable` HTTP cache as "Yuklandi". Generate would get `400 unknown_asset` before any provider call, so nothing would be charged. **Accepted:** a README note was added. The coordinator cleared `sessionStorage` before the run.

**Live connected-app run (V2-04, V2-05).** This used the reserved T5 pair under the owner's first bound.
- Real mode: `node dist/main.js` on `genimage_v2`, which had 0 assets and 0 generations before the run. Vite was on `127.0.0.1:5173`. The Playwright plugin browser was at 1440 px, in uz.
- **Inputs** were the owner-confirmed T2 perfume sample:
  - Product: the owner's 360×360 PNG (`evidence/t5/inputs/product-perfume.png`, sha256 `d634f76d…`). It was uploaded through the browser (201) and stored byte-identical.
  - Inspiration: gallery `oval-mirror`. It is byte-identical to the T2 sample inspiration (`d569c434…`), and choosing it sent no request.
  - Brief: name "Rose Eau de Parfum"; details "Pink glass perfume bottle with a silver spray collar and a clear square cap."; exact copy `Rose Eau de Parfum` / `20% chegirma`; the T2 mirror instruction; poster language uz.
- **One Generate click → 1 POST (202)**, generation **`abcc502c-e5dd-493b-8cb8-511093a08130`**. Idempotency key `f1f979a4-…`. No retry.
- **A reload during `generating_image` sent 0 POSTs.** Polling resumed. The timer continued from the server time (23 s) and the form came back. The database still had 1 generation.
- Stages: prompt 9.3 s (`gpt-6-luna`, `req_550dd103…6ed3`); image 30.9 s (`gpt-image-2.5-sunburst`, 1024x1280, high, png, opaque, n=1, retries 0, timeout 300 s, `req_a3356624…6e45fe`). Completed in **40.3 s**. The server log has one "completed" line and no warnings or errors.
- **Returned usage:**
  - Prompt: 1,786 in (1,783 cache-write) / 897 out (347 reasoning).
  - Image: 681 text + 1,361 image in / 1,510 image out.
  - **Estimated cost ≈ $0.060** (prompt $0.0006 + image $0.0596), computed in Python with the T2 rates (pricing pages read 2026-10-04). The invoice is unverified.
- **Prompt:** strict output was validated, with `warnings: []`. Concept: "A refined pink fragrance editorial adapts the inspiration's oval-mirror composition…".
  - The final prompt is 3,321 characters (`evidence/t5/final-prompt.txt`). It ends with the verbatim `EXACT_COPY` block.
  - The prompt model refers to the copy only as "copy line 1/2". It forbids image-2 products, logos, slogans, prices and brand names, and it separates product identity (image 1) from the styling (image 2).
  - The prompt shown in the UI and the one copied with Copy both equal the stored final prompt.
- **Preview:** 1024×1280 shown at 557×696 with `object-fit: contain`. The metadata line reads `gpt-image-2.5-sunburst · 1024×1280 · high · PNG · 40 s`, and the model notes are shown.
- **Download** (page `fetch` and `curl`):
  - 200, `image/png`, `attachment; filename="genimage-20261004-060932-abcc502c.png"`, `nosniff`, `no-store`.
  - 1,525,349 B. PNG IHDR and the decoded size are both **1024×1280 (ratio 0.8)**: RGB, no alpha (`file`, `sips`).
  - sha256 `6429a686…` equals the stored output `backend/.data/outputs/85ac934d-….png`.
- **Read, Copy and Download sent GETs only.** Polling stopped at completion.
- **390 px ru:** no overflow, preview `contain` (332×415), no main targets under 44 px, `lang="ru"`.
- 0 console errors or warnings. No `sk-` string in the saved API log, view, prompt or `dev.mjs` log.
- Evidence: `evidence/t5/` (`live-01…05` screenshots, `generation-view.json`, `final-prompt.txt`, `downloads/`, `api-real-console.txt`).

**Coordinator observations — not owner acceptance.** Both copy lines are exact and readable. "Rose Eau de Parfum" wraps onto two lines and a thin divider rule was added; the wording is unchanged. The bottle's shape, cap, silver collar, dip tube and clear base match image 1, and no label was invented. The added roses, petals and gypsophila fit the brief's mood. No Amul branding or strawberry from image 2 appears. **As in the T2 auto run, the reflection sits centred and front-facing in the mirror while the bottle stands to its left**, so the mirror geometry is not physically accurate.

**Owner decisions (2026-10-04, answers to the coordinator's multiple-choice questions in this session):**
- **Live result: accepted** for V2-08.
- **Dashboard and uz/ru wording: approved as is.**
- **Favicon: kept, with the type fixed** → frontend `aabaae9`.
- **Russian font: keep the system fallback** for this release.

**`dev.mjs` in real mode (V2-01).** `node scripts/dev.mjs` in tmux started the API (`nest start --watch`, api mode, `genimage_v2`) and Vite on 5173. Through the proxy, `/api/config` returned `ready`/`api` and `/latest` returned the live run, still completed after the restart. GETs only. One Ctrl+C stopped both processes, and both ports were free afterwards. Log: `evidence/t5/dev-mjs-real-console.txt`.

**README.** Added the note about switching between fixture and real mode. The setup, run, check and limit sections were otherwise already complete.

## T6 — Hybrid dashboard redesign (owner request after T5, 2026-10-04)

Status: **owner review deferred by the owner (2026-10-04: "design improvements later").** The implementation is verified and independently reviewed (PASS); frontend commit `26f22af`. Owner / working directory: coordinator in `v2/`; the delegate edited `v2/frontend/` only. Frontend `master` from `aabaae9`.

**Request.** Load the shadcn skill and redesign the whole dashboard design and layout, in the style of the [Meta AI image generator](https://www.meta.ai/ai-image-generator/) and the [OpenRouter models page](https://openrouter.ai/models?variant=free) ("real app like dashboards and layouts"). Fable may be used for design work. References captured at 1440 px: `evidence/t6/references/`.

**Owner decisions (2026-10-04, answers in this session):**
- **Hybrid layout.** OpenRouter-style app chrome: a top bar with the nav, OpenAI status and UZ|RU, plus a compact left input panel with collapsible Product / Inspiration / Details sections and toolbar actions. Meta-style creative core: a large 4:5 result canvas and a pill composer for the creative instructions, with image chips and a send button.
- **No history.** The PRD scope stays unchanged.
- **Light theme only. Keep Outfit and Space Grotesk**; Russian keeps the fallback font.
- **The coordinator may stop the owner's dev servers for testing.** The owner's API (3001) and Vite (5173) were stopped with SIGTERM at about 16:55; no generation was active. The owner restarts them afterwards.
- **Fable allowed:** the earlier "exclude Fable" preference is lifted for this design work.

**Out of scope.** Backend and API changes; new features (history, prompt presets, search); changing the generation, paid-call, session or upload logic; a preset switch or a font change; the prompt-template improvements (`PROMPT_IMPROVEMENT_LESSONS.md` is untracked, not part of T6).

**Plan.**
1. Delegate to `frontend-design-pro` on Fable with the shadcn skill: a presentation-layer rewrite in `frontend/src/` only. Keep `src/lib/**` and the hooks' behaviour.
2. The coordinator reviews the diff and reruns the gates.
3. The coordinator runs a browser pass on the fixture API.
4. A fresh independent review checks paid-call gating, accessibility and regressions.
5. Fix findings, commit the frontend, update this file and commit the docs.

**Rollback.** Revert the T6 frontend commit; there are no backend or data changes.

**Definition of Done.**
- [x] Hybrid layout at 1440 / 768 / 390 in uz and ru: no horizontal overflow, uncropped 4:5 preview, mobile navigation in a Sheet, 44 px touch targets on phones — screenshots in `evidence/t6/`.
- [x] Every existing state still renders and works on the fixture API. The states are: empty, uploading/uploaded/rejected, active stages with the server timer, completed (Download, Generate another, prompt with Copy, metadata, model notes), failed / refused / billing / timeout with the previous success kept, busy, interrupted, unreachable, lost, unconfirmed (Resend/Discard), not configured (mocked), and the fixture label.
- [x] Paid-call controls unchanged: a double click sends 1 POST; Generate is blocked while unconfirmed; a reload mid-run sends 0 POSTs; read/copy/download send 0 POSTs; there is no Enter-to-submit path into a paid call.
- [x] Accessibility: labelled fields, focus on the first invalid field, visible focus, keyboard file pickers, announced errors, reduced motion, `html lang`.
- [x] New strings exist in both uz and ru and are flagged for owner wording review.
- [x] `npm run check:frontend` and `tsc -p tsconfig.app.json` / `tsconfig.node.json` pass; vitest has no fewer passing tests than 111.
- [x] Fresh independent review with no unresolved CRITICAL/HIGH findings.
- [ ] Owner review of the redesign (pending until shown).

### T6 checkpoint — hybrid redesign (2026-10-04, frontend `26f22af`)

**Delegation.** `frontend-design-pro` on **Fable** (model override; the owner allowed Fable for this work), told to load `shadcn`. It reported loading the skill, running `shadcn info --json` and `shadcn docs input-group dropdown-menu collapsible sheet tooltip`, and fetching the input-group and dropdown-menu docs. The coordinator sent it one finding (the composer on the fold) and the two review findings; it fixed all three in a resumed run. Independent review: a fresh `code-reviewer`, read-only, before and after the fixes.

**Built (frontend only; 51 files, +2,593 / −2,040).**
- **Chrome.**
  - New `app-shell/{app-nav,status-pill,language-toggle,mobile-menu}` and a rewritten `app-topbar`/`app-shell`.
  - Top bar: logo and wordmark, Create post / Inspiration with `aria-current`, a status pill (readiness + mode) and UZ|RU. Below md, the navigation, status and language move into a Sheet.
  - Removed: `app-sidebar`, `ui/sidebar`, `hooks/use-mobile`, and `theme-provider` (light only; it also held a `d`-key dark toggle).
- **Create post.**
  - DOM order is header → input panel → stage. At lg+ named grid areas put a sticky 21 rem panel on the left spanning both rows.
  - The panel has three Collapsible sections (`input-panel`, `panel-section`, `panel-state`), each with a number/check badge and a summary. The first-invalid focus opens a collapsed section first; this is the one-line provider change.
  - Header: an h1, context, fixture badge, toolbar (Download / Generate another or Try again with the paid hint) and a metadata row with dividers (`result-header`, `result-toolbar`, `result-meta`).
  - Stage: a 4:5 canvas sized from the viewport (`result-canvas`, `result-stage`, `result-alerts`, `result-details`).
  - Pill composer (`composer`, `composer-chips`, `composer-menu`, `send-button`): image chips, an auto-grow instructions textarea, a `+` menu (gallery / upload / replace), the paid or fixture notice, and a round send button that is the only Generate action.
- **Inspiration:** a row-major masonry grid (new `hooks/use-masonry.ts`, ResizeObserver: measured row spans + `grid-column-start = i % columns + 1`). Real aspect ratios, a selected ring and badges, a floating "Use this inspiration" bar and an upload card. The same grid is used in the gallery Dialog.
- **shadcn:** `npx shadcn add input-group dropdown-menu` (local CLI 4.21.1) created two files and skipped three identical ones. The preset, fonts and `package.json` are unchanged.
- **Tokens (`index.css`):** primary and ring are now blue; `--success`/`--warning` dot tokens; the `.dark` block was removed. Contrast reviewed: primary-foreground on primary ≈ 5.03:1 and `text-primary` on background ≈ 5.26:1 (AA).
- **Logic:** no change in `src/lib/**` or in the four frozen hooks (`git diff --stat` shows only the 2 i18n keys and the removed `use-mobile`).
- **New strings (owner wording review):** `composer.attachments` "Tanlangan rasmlar" / "Выбранные изображения"; `composer.addImage` "Rasm qo‘shish yoki almashtirish" / "Добавить или заменить изображение".

**Checks (coordinator re-run on the final code).** `npx tsc -p tsconfig.app.json` and `-p tsconfig.node.json` clean; root `npm run check:frontend`: lint pass, vitest **10 files / 111 tests**, build pass (JS 610.9 kB, up from 585 kB; the >500 kB advisory already existed). No `console`/`any`; the largest file is 361 lines.

**Browser — delegate** (standalone Playwright + system Chrome, fixture API only; scripts in `evidence/t6/scripts/`; about 120 screenshots in `evidence/t6/`):
- Main flow at 1440 uz, 768 ru and 390 ru: upload 201; a gallery pick sends 0 requests; **a double click on send → 1 POST**; stages and timer; completed; download 200 `image/png` 1024×1280; Copy equals the prompt; **read/copy/download 0 POSTs**; no overflow; 0 console errors.
- **Enter in the composer or a field → 0 POSTs; there is no `<form>`.** **A reload mid-run → 0 POSTs.**
- Refused, billing and timeout keep the previous poster downloadable. Busy and interrupted also checked.
- Mocked and labeled: not configured, a 503 POST, 400 fields. Injected: unconfirmed → Resend (same key, 200 replay) / Discard (GETs only); unreachable and lost → Reconnect.
- Keyboard: first-invalid focus opens the collapsed section; chips, the `+` menu and the gallery work by keyboard; Space on send gives 1 POST.
- 390: Sheet navigation, all targets ≥44 px.
- After the fixes: the composer is fully visible at 1440×900 and 1280×800 (send-button bottom 848/900 and 748/800 in uz completed; 863 and 773 in ru). Heading order is h1 → h2 → h3×3 → h2. Gallery tiles are row-major on the page and in the dialog; Right from tile 1 → tile 2.

**Browser — coordinator** (Playwright plugin browser, fresh loads; `coord-01…06`):
- 1440 uz: Enter in the composer sent 0 POSTs; **a double click on send sent 1 POST (202)**; active stages, chips with checks and the previous result shown.
- 390 ru: `lang="ru"`, no overflow, **no target under 44 px**, Sheet menu with status and language.
- 1440 ru Inspiration: masonry and the selected state.
- After the fixes: send-button bottom 848/900, headings h1 → h2 → h3×3 → h2, gallery tiles in row-major DOM order.
- Coordinator finding (the composer on the fold at 1440×900) was fixed by the delegate.

**Independent review (fresh `code-reviewer`, read-only): PASS with 2 MEDIUM, both fixed; re-verification PASS with no findings.**
- **Paid-call safety PASS.** Base UI `useButton` checks `disabled` before `onClick`/keyboard handlers even with `focusableWhenDisabled` (read in `node_modules`). There is no `<form>` or textarea key handler. The notice wording is mode-correct.
- **State coverage PASS.** Every responsibility of the deleted components was traced to its new file.
- **MEDIUM 1 — heading order** (the h1 came after four h2s): **fixed**. The header now comes first in the DOM and section titles are h3.
- **MEDIUM 2 — gallery arrow keys vs the visual order of the CSS-columns masonry: fixed** with the row-major grid. Base UI RadioGroup moves linearly, so Down behaves like Right.
- `use-masonry` re-check: no feedback loop (tiles use `self-start`), the observer is disconnected on cleanup, and there is no SSR concern.

**Not verified / limits.**
- No real-mode (paid) run of the redesign; not configured and 400 fields were mocked only.
- Not every state was captured in all 6 width × locale combinations.
- Safari auto-grow fallback, Firefox, screen-reader speech and OS drag-and-drop were not checked.
- The native file dialog opened from the `+` menu cannot be observed headless; the menu item shares its code with the Replace buttons, which were tested.
- The bundle grew by 26 kB.
- The owner's dev servers stay stopped until the owner restarts them.

## T7 — Prompt contract v2 for better outputs (owner request, 2026-10-04)

Status: **implemented, reviewed and live-tested (v3, backend `f5f0a65`); owner preference pending.** Coordinator in `v2/`; the backend delegate edited `v2/backend/` only. Backend `master` from `93376f2`. T6 owner review is **deferred by the owner** ("design improvements later").

**Request.** Improve the prompt preparation so the app generates better advertisements. Inputs: [PROMPT_IMPROVEMENT_LESSONS.md](PROMPT_IMPROVEMENT_LESSONS.md) (owner/Codex guidance; tracked as a T7 input on the owner's decision), the post-T5 run comparisons (`genImage/results/`), the Codex results review, and the EVOS packaging defect.

**Owner decisions (2026-10-04, answers in this session):**
- **Line breaks: wrapping is allowed.** Words, order, spelling, numbers and punctuation stay exact. A long copy line may wrap to fit the layout, but copy lines are never merged or reordered and words are never split. This resolves the open decision in the lessons file (§6) and the v1 contradiction between the generated prompt and the server's copy section.
- **Prompt model for the test: Luna** (`gpt-6-luna`). The image model and settings stay fixed (Sunburst, 1024x1280, high, png), so only the template changes.
- **Paid bound: 3 app runs, ≤ $0.40**: one v2 run each on the inputs that already have a v1 Luna baseline. Lavash: `101b1fc6`. EVOS basket: spike run `20261004T042440Z-evos`. Perfume mirror: `abcc502c`. One Generate each, no retries.
- **Track `PROMPT_IMPROVEMENT_LESSONS.md` unchanged** in the docs repo.

**In scope.** The server-owned prompt template and copy sections in `backend/src/libs/openai/prompt-contract.ts` (version bump to `prompt-contract.v2`), plus their tests. The ignored `.env` prompt model goes back to Luna.

**Out of scope.** New stages (judges, editing, compositing), a schema change to the structured output, image-model or settings changes, frontend changes, and model selectors.

**Plan.**
1. Backend delegate (`general-purpose` + `ali-nestjs`): write v2 instructions and the copy-section wording; update the tests; no live calls.
2. The coordinator reviews the template text and reruns the backend gates.
3. Independent review of the wording for contradictions and test coverage.
4. Commit the backend.
5. Switch `.env` to Luna and run the 3 app runs (fixed inputs and briefs, as in the baselines).
6. Save the outputs and a v1-vs-v2 comparison to `genImage/results/`.
7. Owner review; update this file and commit.

**Rollback.** Revert the backend commit (the template version is stamped on every run).

**Definition of Done.**
- [x] `prompt-contract.v2` covers (now v3):
  - art direction in the lessons-file order (hero → composition → material interaction → supporting elements → palette → lighting → typography), stated concretely;
  - keeping the reference's defining features;
  - purposeful scene detail instead of blanket minimalism;
  - hero and count protection;
  - no invented packaging text or claims;
  - confirmed ingredients only;
  - a designed typography treatment;
  - the wrapping rule in both the prompt instructions and the server copy section.
  The exact copy is still appended verbatim.
- [x] The backend gates pass (tsc, eslint, jest, e2e); tests cover the v2 rules and the verbatim copy.
- [x] The independent review finds no unresolved contradictions or HIGH findings.
- [x] 3 live v2 runs within the bound (≤ $0.40), each with its generation ID, final prompt, usage and cost recorded; outputs and the v1/v2 comparison saved in `genImage/results/`. Caveat: run 1 used `max` image quality, so the lavash pair is confounded and v3 is not checked live on lavash.
- [ ] Owner preference recorded per input (v1 vs v2), with defects listed and not dismissed.

### T7 checkpoint — prompt contract v3 (2026-10-04, backend `f5f0a65`)

**Delegation.** `general-purpose` agent; it reported loading `ali-nestjs` (naming and layering only). Independent review: a fresh `code-reviewer`, read-only, three passes:
- v2: PASS with 1 HIGH, 2 MEDIUM and 1 LOW, all fixed;
- re-check: PASS;
- v3 change: PASS.

**Built.** `backend/src/libs/openai/prompt-contract.ts` and its spec only; the two spike specs now use the version constant.
- **v2** (`df12e59`):
  - analyse image 2's 2–4 defining features first;
  - concrete art direction in the lessons-file order, with two examples marked "examples only";
  - purposeful detail instead of blanket minimalism;
  - hero, count and combo identity protection;
  - packaging text kept only as printed, and unreadable micro-print never replaced with new legible words;
  - confirmed facts only;
  - a designed typography treatment;
  - one shared `COPY_WRAPPING_RULE` in both the instructions and the exact-copy section ("same line breaks" removed);
  - legibility scoped to the promotional copy;
  - one packaging sentence in each copy section.
- **v3** (`f5f0a65`): supporting details must never look like extra menu items, sides, portions, drinks or dips; ingredients appear only as part of the product; decoration is non-food only; step 9 adds "no extra food portions, sides, drinks or products beyond the offer".
- Instructions are 7,363 characters (test ceiling 7,500). The schema, service, config and fixture client are unchanged.

**Checks (coordinator re-run).** tsc, eslint 0/0, jest 41 suites / 391 tests, e2e 6 / 73, build pass.

**Live runs** (app, real mode, Luna, briefs and inputs as the v1 baselines; `evidence/t7/briefs.json`, `evidence/t7/inputs/`):

| Run | Template | Quality | Time | Est. cost |
| --- | --- | --- | --- | --- |
| `30825b56` lavash | v2 | **max** | 106 s | $0.208 |
| `4006a7e7` EVOS | v3 | high | 52 s | $0.064 |
| `67a01428` perfume | v3 | high | 42 s | $0.062 |

Total ≈ **$0.333** of $0.40. Final prompts are in `evidence/t7/`; outputs and the comparison are in `genImage/results/t7-*` and `results/t7-prompt-v2-v3-comparison.md`.

**Coordinator observations (not owner acceptance).**
- **EVOS: clearly better than v1.** It keeps the rider viewpoint with hands on the handlebars and the flat green backdrop. **No invented packaging text**: the cartons read only "EVOS®" and the sauce micro-print stays unreadable. The counts (2 of each) and the exact copy are correct.
- **Perfume: mixed.** Better typography and a more plausible reflection placement, but a sparser scene than v1 (no roses).
- **Lavash v2: confounded by `max`.** It is richer, but added side fries and a sauce dish (fixed by v3; not live-checked on lavash).

**Open for the owner:**
- preference per input;
- `max` vs `high` (about 3× image cost);
- whether confirmed-flavour garnish is allowed for single products;
- whether to push props when the brief names a mood.

**Running service owned by this session:** tmux `t7-api` (real API, v3, `high`) on 3001, serving the owner's Vite on 5173. The owner's own API is stopped. Stop it with `tmux kill-session -t t7-api` before restarting your own.

## Completion matrix

| Criterion | Task | Evidence / status |
| --- | --- | --- |
| V2-01 Local setup | T0, T3, T5 | **Done.** T0 baseline; T3 README, root and backend commands, `.env.example`, migrations applied to `genimage_v2`, fixture mode on `genimage_v2_test` (backend `93376f2`). T5: the real API and Vite ran together for the live run, and root `node scripts/dev.mjs` in real mode started both on `genimage_v2` and stopped both with Ctrl+C (GET-only). v1 untouched. |
| V2-02 Dashboard UX | T1, T4, T5 | **Done.** Fixture dashboard (T1b) and the connected dashboard (T4) verified at 390/768/1440 in uz and ru, with real server states from the fixture API; not-configured mocked. T5 live: 1440 uz and 390 ru with the real result (no overflow, uncropped preview, 44 px targets). **Owner approved the dashboard and the uz/ru wording as is (T5).** Russian uses the system fallback font (owner decision). |
| V2-03 Inputs | T1, T3, T4, T5 | **Done.** Client selectors (T1); server validation (T3 e2e + curl): type sniffing, 10 MiB, 30 MP, animated/APNG, corrupt, wrong-role/unknown/output-role IDs, unknown gallery id, combined 20 MiB; T4 browser uploads and rejections. T5 live: real upload (201, stored byte-identical) and gallery pick. |
| V2-04 Real prompt preparation | T2, T4, T5 | **Done.** A live prompt call through the app (`abcc502c…`, `req_550dd103…`) used both images and the seller data; the validated output was saved; the final prompt keeps the copy verbatim and separates product identity from reference styling. |
| V2-05 Real finished post | T2, T4, T5 | **Done.** Live browser run `abcc502c-e5dd-493b-8cb8-511093a08130`: upload → prompt → image → saved → previewed → downloaded `image/png` **1024×1280** (ratio 0.8), byte-identical to the stored output. |
| V2-06 Submission/recovery | T3, T4, T5 | **Done.** T3 e2e + restart checks (idempotent replay/conflict, busy, DB single-active index, concurrent submissions, interrupted with no replay); T4 browser (double click → 1 POST, Resend with the same key, Generate blocked while unconfirmed). T5 live: one click → 1 POST; a reload mid-run → 0 POSTs, polling resumed, still 1 generation. |
| V2-07 Failures/secrets/files | T3, T4, T5 | **Done.** Safe error envelope and failure kinds, the key absent from responses and logs, storage containment including symlink escape, UUID-only serving with `nosniff` (T3); localized failure states and no server error text shown (T4). T5: independent review PASS; no `sk-` string in the live logs, view or prompt; download headers `attachment`, `nosniff`, `no-store`. |
| V2-08 Owner quality review | T2, T5 | **Done.** Owner accepted the perfume composition (T2, auto preferred) and **accepted the live connected-app result `abcc502c…` (T5)**. The seller facts are placeholders. EVOS evaluated (`20261004T042440Z-evos`): concept acceptable, but the invented "NATURAL FOODS" packaging text blocks publication. This is recorded as a defect, not passed. |
| V2-09 Verification | T5 | **Done.** Build, lint, type checks and focused failure-path tests pass (backend 356 unit + 73 e2e; frontend 111). Browser evidence (T1/T4/T5), live API evidence (T2 spike, EVOS, T5 app run) and quality feedback (T2, EVOS review, T5 owner) are recorded separately. |

## Working baseline and decisions

Working directory / repository / branch: `genImage/v2/` (docs repo, `main`); `v2/frontend` (`master`); `v2/backend` (`master`). Details in T0 findings.

| Date | Decision or blocker | Basis / next action |
| --- | --- | --- |
| 2026-10-04 | Owner requested a new simple v2 with automatic prompt preparation and complete image generation | User-confirmed flow; v1 archived separately by owner |
| 2026-10-04 | OpenAI first; other providers later | User-confirmed |
| 2026-10-04 | OpenAI/OpenRouter dashboard direction with shadcn | User-confirmed; concrete UX criteria in PRD |
| 2026-10-04 | One format, single local operator, one active task, no editor/auth/worker/queue | Limited-release defaults defined in PRD; record any change before implementation |
| 2026-10-04 | Required agent/skill delegation, local checkpoint commits and fresh context after each task | Explicit owner instruction; follow checkpoint section, including split T1 |
| 2026-10-04 | New project scaffolds, v2 database, prompt model and live budget | Scaffolds and database resolved at T0. Owner set the API key and models in `.env` (`gpt-6-luna`, `gpt-image-2.5-sunburst`, 1024x1280, high), observed in T2. Live budget still open. |
| 2026-10-04 | **Deviation:** frontend stays on the owner's Vite + React scaffold instead of Next.js | Owner decision at T0. The Vite dev server proxies `/api` to NestJS on loopback. Source lives in `src/`, not `app/`. Next.js docs requirement does not apply. |
| 2026-10-04 | Adopt playground patterns and a manual-versus-automatic prompt baseline; align PRD with Vite scaffold | Owner accepted source-review recommendations. Follow PRD 4.1; preserve ongoing T2 work and existing quality/budget gates. |
| 2026-10-04 | Docs moved to `v2/PRD_V2.md` and `v2/TODOs_V2.md`, tracked in a docs-only Git repo at `v2/` that ignores `frontend/` and `backend/` | Owner decision at T0 |
| 2026-10-04 | Claude created local database `genimage_v2` (OS role `mac`, `public` schema) | Owner authorized at T0 |
| 2026-10-04 | Backend scaffold committed unchanged as a baseline before task work | Routine; keeps task diffs reviewable |
| 2026-10-04 | No shadcn specialist agent installed; frontend uses `frontend-design-pro` + `shadcn` skill | Verified at T0 |
| 2026-10-04 | T1a: `ThemeProvider defaultTheme="light"` (scaffold followed the OS theme; PRD says light first; `d` still toggles). Stock `use-mobile.ts` rewritten with `useSyncExternalStore` to pass lint (same 768 px breakpoint). Plain wrapper instead of `SidebarInset` so `header` and `main` are sibling landmarks. | Delegate's routine choices, reviewed by coordinator |
| 2026-10-04 | T2 prompt call uses `responses.create` + `zodTextFormat` + local zod validation, not `responses.parse` | `parse` drops the request ID and typed errors on failure. Delegate choice, reviewed by coordinator |
| 2026-10-04 | Spike CLI reads only allowlisted `.env` names; dry run never parses the key line. Live runs need `--live --max-runs`, an exclusive lock and an append-only ledger | Paid-call control; lock added after the independent review finding |
| 2026-10-04 | Prompt model sees the exact copy as numbered "layout planning only" lines; the server still appends the verbatim copy | Lets it plan hierarchy and warn about language mismatch. Small deviation from PRD §6 wording; revisit if prompts start repeating the copy |
| 2026-10-04 | Client upload limits use binary units (10 MiB per file, 20 MiB combined) | T3 server limits must match |
| 2026-10-04 | Live bound ≤2 prompt / ≤3 image calls / ≤$1.50; spike uses 1 prompt + 2 image, T5 keeps 1 prompt + 1 image | Owner answer in this session; further live calls need a new bound |
| 2026-10-04 | Draft seller sample confirmed as is; Codex-written `manual-prompt.txt` accepted as the replacement manual baseline | Owner answers in this session |
| 2026-10-04 | Owner accepts the perfume composition visually and prefers the automatic prompt; no template revision before T1b | Owner feedback pasted in this session; sample facts remain placeholders |
| 2026-10-04 | Spike caps count prompt and image attempts separately (`--max-prompt-calls`, `--max-image-calls`), replacing `--max-runs` | Image-only runs would otherwise bypass the cap; reviewed PASS |
| 2026-10-04 | Gallery pick #6 replaced by the plinth lineup (`…1688918607620566…`); all 8 picks re-checked for prompt overlays | #6 had a "Prompt:" overlay (found in T2). Owner can swap any pick |
| 2026-10-04 | T1b UI: Uzbek Latin default, Russian second, no English UI; form inputs stay editable during a run (changes apply to the next generation); no `<form>`/Enter submit; no `maxLength` truncation | Delegate's routine choices, reviewed by coordinator; wording pending owner review |
| 2026-10-04 | Frontend `FailureKind` = backend `OpenAIErrorKind` + `storage` + `unknown` | Coordinator fix in T1b so T4 can show billing/refusal/timeout/configuration errors (V2-07) |
| 2026-10-04 | Frontend type check is `npx tsc -p tsconfig.app.json --noEmit`; the scaffold's `npm run typecheck` checks no files | Found in T1b; earlier "typecheck pass" records were no-ops (builds still type-checked) |
| 2026-10-04 | Open: Cyrillic-capable font for Russian (Outfit/Space Grotesk lack Cyrillic; system fallback today) | Owner decision; changes the scaffold font setup |
| 2026-10-04 | Created local test database `genimage_v2_test` for e2e tests and fixture mode; app data stays in `genimage_v2` | Owner choice in the T3 session (over a schema inside `genimage_v2` or no DB tests) |
| 2026-10-04 | EVOS/basket run: owner-confirmed seller facts (no price) and a separate bound ≤1 prompt + ≤1 image, ≤$0.50 | Owner answer in the T3 session; run deferred to the next fresh session by the checkpoint rule |
| 2026-10-04 | T3 API keeps the backend `SellerInput` names (`productDetails`); T4 maps the frontend `offerDetails` | Avoids renaming the T2 prompt contract and spike samples |
| 2026-10-04 | Labeled fixture mode is a separate backend entrypoint (fake OpenAI client inside the real service, test DB only); the normal entrypoint never falls back to it | Needed for T3 inspection and T4 wiring without live calls; PRD rule that fixtures never replace a failed real request |
| 2026-10-04 | EVOS evaluation closed as reviewed with a documented defect: the invented "NATURAL FOODS" packaging text blocks publication. Keep the packaging-fidelity issue for a later prompt improvement | Codex visual review relayed by the owner (not owner acceptance). No template change is scheduled; one would change the backend prompt contract and need new live evidence under a new bound |
| 2026-10-04 | T4 client: upload on selection; pending `{key, body}` kept in sessionStorage until a definite answer; unconfirmed → manual Resend (same key) or Discard (GET-only refresh) with Generate blocked; no automatic resend; `/latest` decides reload state (no stored generation ID) | Delegate design, reviewed; Generate gating added after the independent review's HIGH finding |
| 2026-10-04 | Frontend tests: Vitest 5.0.3 (node environment) for the pure logic; zod 4.6.5 (`zod/mini`) validates API responses; no jsdom/RTL hook tests | No frontend test framework existed; boundary validation per the owner's coding rules; hook tests deferred (review MEDIUM, accepted) |
| 2026-10-04 | The frontend fixture client and dev switcher were removed; fixture runs come only from the labeled backend fixture mode | One fixture path; the PRD rule that fixtures never replace a failed real request |
| 2026-10-04 | Open: favicon change (`index.html` → `/picture.png`, new `public/picture.png`) found uncommitted at T4, not made by the delegate | Ask the owner; left out of the T4 commit |
| 2026-10-04 | Mutations require an exact allowed `Origin` (`ALLOWED_ORIGINS`); GETs are open; DNS-rebinding read exposure of non-secret data accepted for the loopback-only release | PRD §9.1; independent review LOW, accepted by the coordinator |
| 2026-10-04 | T5 live run reused the owner-confirmed T2 perfume sample with gallery `oval-mirror` (byte-identical to the T2 inspiration) | Comparable with the T2 auto run; spent the reserved T5 pair of the owner's first bound |
| 2026-10-04 | Owner accepted the live connected-app result `abcc502c…` and approved the dashboard and uz/ru wording as is | Owner answers in the T5 session |
| 2026-10-04 | Favicon kept with `type="image/png"` (frontend `aabaae9`); Russian keeps the system fallback font for this release | Owner answers in the T5 session; closes the favicon and font items |
| 2026-10-04 | Stale browser session across fixture/real mode (cached fixture image shown as uploaded; Generate gets `400 unknown_asset`, no charge) accepted as LOW with a README note | Found by the coordinator in T5; no paid-call risk |
| 2026-10-04 | **GitHub: private repo [Ali747711/genimage-v2](https://github.com/Ali747711/genimage-v2) holds a combined export.** The docs, frontend and backend histories are merged under `frontend/` and `backend/` on the local docs branch `combined-export` (`7bdff4d`), pushed as `main` (32 commits; verified PRIVATE; no secrets in history). **The local repos stay separate**, because another session works in worktrees of all three (`feat/creative-upgrade` under `genImage/upgrade-worktrees/`). Later pushes happen only on the owner's request: re-export by merging the new commits into `combined-export`. | Owner decisions in the T7 session ("one combined repo", "push combined export", "ask me each time"). This deviates from PRD §9.3 "no monorepo conversion" for the remote copy only. |
| 2026-10-04 | **Incident (coordinator error):** during a first, local conversion attempt the coordinator moved `frontend/.git` and `backend/.git` into a backup without running `git worktree list` in those repos. That broke the other session's `upgrade-worktrees/{frontend,backend}` links for about 3 minutes (18:38–18:41). They were restored by moving the folders back; the worktrees and their uncommitted changes were intact. The outer docs `main` was reset to `4c12887`, and the combined commits were kept on `combined-export`. Backups: `genImage/.git-backup-20261004/`. | Lesson: check `git worktree list` in every repo before moving or restructuring its `.git`. |
| 2026-10-04 | T7: the owner's dev servers (restarted by the owner at 18:15, `nest start --watch`) were stopped again at 18:27 with approval, so the watch process would not reload half-edited backend code. The `.env` prompt model had already been set back to `gpt-6-luna` at 16:41 by someone else. Owner run `a8fc75b9` (lavash, v1, Luna) at 18:16. | Owner answer in the T7 session |
| 2026-10-04 | T6 redesign: hybrid layout, no history, light only with the current fonts; Fable allowed for design work (lifts the earlier "exclude Fable" preference); primary colour changed to blue (AA-checked) | Owner answers in the T6 session; colour choice by the design delegate, reviewed |
| 2026-10-04 | **Prompt model switched from `gpt-6-luna` to `gpt-6-astra`** in the ignored `backend/.env` (`OPENAI_PROMPT_MODEL`, 15:33). No code change; the image model and settings are unchanged. The owner runs the paid test clicks in the app. | Owner request after T5. [Model page](https://developers.openai.com/api/docs/models/gpt-6-astra), read 2026-10-04: text+image input, Responses API, structured outputs, reasoning `low`…`max` (the app sends `medium`), **$10/M input, $1/M cached, $50/M output** (Luna: $0.10/$0.50). Estimated prompt call ≈$0.06–0.11 at the T5 token counts, so one app run ≈$0.12–0.17. The offline spike dry run was blocked by the session's permission classifier, so the switch is unverified until a run records `settings.promptModel`. Takes effect only after the API restarts; the API started at 15:25 still uses Luna. Owner run `101b1fc6…` (15:27, Luna) was made outside this record. |

## Evidence and final handoff

Append concise entries here: date, environment/revision, command or review, pass/fail/blocked, evidence location, and relevant limitation. Do not paste secrets or inflate ordinary checks into long logs.

- Specification preparation only: no v2 source code created, no migrations or paid calls executed.
- 2026-10-04: Independent specification review by GPT-6 Astra identified three gaps: full dashboard work before quality validation, model-dependent literal-copy forwarding, and no explicit live connected-app acceptance run. Updated both documents to address them. This is a document review, not implementation verification.
- 2026-10-04: Official OpenAI image-generation guidance checked: the documented custom-dimension constraints permit the 1024×1280 spike candidate. Account access and actual returned dimensions remain untested.
- 2026-10-04: Astra re-reviewed the revised documents and confirmed all three findings resolved, with no concrete residual contradictions found. Local document checks passed: nine unique acceptance criteria mapped to tasks, relative document links resolve, and required review changes are present.
- Application implementation, browser behavior, real API integration, implementation safety review and owner output acceptance remain pending.
- 2026-10-04 T0 (coordinator only; no delegation needed for inspection): scaffolds, instructions, agents/skills, ports, database and reference assets inspected. Baseline checks pass on unchanged scaffolds (frontend typecheck/lint/build; backend build/eslint/jest/e2e — 1 scaffold lint warning). `genimage_v2` created and verified empty. Commits: docs `e88469b`, backend baseline `b82f414`; frontend unchanged at `258c65b`. No paid calls.
- 2026-10-04 T1a (`frontend-design-pro` + `shadcn` skill; coordinator review): shell and labeled fixture preview built. Frontend typecheck/lint/build pass; browser pass at 390/768/1440 with no overflow or console errors. Frontend commit `47f2275`; screenshots `v2/evidence/t1a/`. T1 partial. No backend changes, no paid calls.

- 2026-10-04: Codex updated the specifications from static review of local `gpt-image-playground` commit `47f6f95`: direct multi-image request, preview/timer/metadata patterns, baseline prompt comparison, and implementation gaps to avoid. Owner-reported smooth operation is separate from this static review. PRD architecture now reflects the previously approved Vite scaffold. No v2 source changes, runtime tests or paid calls performed for this update; existing Claude progress preserved.
- 2026-10-04 Upload addition (`frontend-design-pro` + `shadcn` skill; coordinator review and browser pass): react-dropzone 20.1.2 + shadcn Attachment selectors for product and inspiration. Frontend typecheck/lint/build pass; Playwright check at 1440/768/390 of selection, replace, remove, corrupt/GIF/oversize rejection, keyboard Enter, object-URL revocation, and no fetch/XHR or console errors. Frontend commit `a82d788`; screenshots `v2/evidence/t1-uploads/`. T1 still partial. No paid calls.
- 2026-10-04 T2 offline (general-purpose agent + `ali-nestjs`; independent `code-reviewer`; coordinator re-run): OpenAI service, prompt contract, error mapping and capped dry-run-first CLI. Build/tsc/eslint pass (1 old scaffold warning); jest 19 suites / 209 tests; e2e 1/1; dry run READY with no client, no key read and no network (`v2/evidence/t2/dry-run-output.txt`). The review's HIGH finding (non-atomic run cap) was fixed with a lock and retested. Backend commit `70aa942`. **No live OpenAI calls made**; T2 quality gate, model access and cost remain unverified.
- 2026-10-04 T2 live spike (general-purpose agent + `ali-nestjs` for the manual mode; independent `code-reviewer` PASS; coordinator re-run and live runs): backend `4ed0f6a`; build/tsc/eslint pass, jest 22 suites / 255 tests, e2e 1/1. Owner bound ≤2/≤3/≤$1.50. Live: auto run `20261003T204028Z-auto` (prompt + image) and manual baseline `20261003T204153Z-manual` (image only), both 1024×1280 PNG, exact copy readable in both; ≈$0.12 estimated from returned usage. Evidence `v2/evidence/t2/runs/`. Owner quality review pending; V2-05 still needs the connected app.
- 2026-10-04 T2 owner review: both outputs judged visually publishable; automatic run preferred; no product distortion or copy errors reported; seller facts confirmed to be placeholders. Perfume quality gate passed; EVOS concept open. Docs only; no new calls.
- 2026-10-04 T1b (`frontend-design-pro` + `shadcn` skill; coordinator review, one failure-kind fix, own browser pass): step 3 fields and validation, 8-image gallery with exactly one inspiration, uz/ru UI, all result states, labeled fixture client. `tsc -p tsconfig.app.json` / lint / build pass (528 kB chunk warning). Playwright at 390/768/1440 in uz and ru: 0 fetch/XHR, no overflow, uncropped preview, 0 console errors on fresh loads. Frontend commit `fe56e3e`; screenshots `v2/evidence/t1b/`. T1 complete at fixture level; owner wording review and Cyrillic font open. No backend changes, no paid calls.
- 2026-10-04 T3 (`general-purpose` agent + `ali-nestjs`; independent `code-reviewer` PASS with 3 LOW notes; coordinator re-run and smoke tests): minimal NestJS API, Drizzle `assets`/`generations`, validated uploads, Origin guard, idempotent single-active generation task, startup interruption, downloads, labeled fixture mode, README and commands. build/tsc pass; eslint 0/0; jest 41 suites / 356 tests; e2e 6 suites / 73 tests on `genimage_v2_test` (created with owner approval). Migration applied to `genimage_v2`; real mode GET-only boot check. Backend commit `93376f2`. **No live OpenAI calls.** EVOS inputs recorded and dry run READY (`evidence/t2/dry-run-evos-output.txt`); the live run is pending.
- 2026-10-04 T2 EVOS live run (coordinator; backend `93376f2`, no code change): one auto run `20261004T042440Z-evos` within the owner's EVOS bound (1 prompt + 1 image, ≈$0.062 estimated from returned usage). PNG 1024×1280. Coordinator check: quantities, exact copy, no TAALI branding or old prices pass; invented "NATURAL FOODS" packaging text fails; the flat-colour/handlebar view from the reference was not kept. Evidence `v2/evidence/t2/runs/20261004T042440Z-evos/`, `v2/evidence/t2/live-evos-console.txt`. Owner review pending.
- 2026-10-04 T2 EVOS review (docs only): a Codex visual review, relayed by the owner, found the concept acceptable for T2. The owner's target is preferred for composition. The invented "NATURAL FOODS" packaging text blocks publication, and the sauce fine print is garbled. T2 item 8 closed as reviewed with that defect. This is not owner acceptance. No new calls.
- 2026-10-04 T4 (`frontend-design-pro` + `shadcn` skill, resumed once after a Mac shutdown; independent `code-reviewer` PASS, its HIGH finding fixed and re-verified; coordinator re-run and own browser pass): Vite `/api` proxy, typed and validated API client, upload on selection, idempotent submit with unconfirmed Resend/Discard, polling, reload recovery, real server states and result details. tsc/lint/build pass; Vitest 10 files / 111 tests (99.6% statements on the new modules). Browser on the fixture API at 390/768/1440 in uz and ru: a double click sends 1 POST, reload sends 0 POSTs, the download is a 1024×1280 PNG, read/copy/download send 0 POSTs. Frontend commit `868749b`. Evidence `v2/evidence/t4/`. **No live calls.** The favicon change is left uncommitted pending the owner.
- 2026-10-04 T5 (coordinator; independent `code-reviewer` PASS, no CRITICAL/HIGH/MEDIUM): gates re-run (backend tsc/eslint/jest 356/e2e 73; frontend lint/vitest 111/build/tsc) and T5 items 2–4 mapped to the existing T3/T4 evidence. **Live connected-app run `abcc502c-e5dd-493b-8cb8-511093a08130`** in the real-mode browser app (reserved pair): 1 POST, a reload mid-run sent 0 POSTs, 40.3 s, download `image/png` 1024×1280 identical to the stored output, ≈$0.060 estimated from the returned usage. Owner accepted the result and approved the dashboard and wording; the favicon was kept (frontend `aabaae9`); the fallback font was kept. `dev.mjs` checked in real mode. README note on switching modes. Evidence `v2/evidence/t5/`. The live budget is now fully used.

### Final status and handoff (2026-10-04)

**State.** T0–T5 are complete, and every acceptance criterion V2-01…V2-09 has recorded evidence (completion matrix). The work is committed locally: backend `master` `93376f2`, frontend `master` `aabaae9`, docs `main` (the T5 commit). Nothing has been pushed, deployed or sent.

**What works (verified).**
- The local single-operator app runs on loopback: `node scripts/dev.mjs` (real) or `--fixture` (labeled fake OpenAI, test database). There are also separate backend and frontend commands; see the README.
- **Flow:** upload a product → pick or upload an inspiration → brief in uz/ru → one paid prompt call and one image call → saved 4:5 PNG → uncropped preview → download, plus a read-only prompt with Copy. All of this is proven live (`abcc502c…`).
- **Paid-call safety:** one POST per click, idempotent replay, busy 409, one active generation (in-process lock plus a DB index), no SDK retries, no replay after a restart, and reads/copy/download that never call OpenAI. Reload reconnects without resubmitting.
- **Inputs, files and secrets:** server-side input validation, UUID-only file serving inside the storage root, exact-Origin checks on mutations, and a safe error envelope. Secrets stay out of the UI and logs.

**Known limitations (accepted for this release).**
- Quality:
  - One live run is directional evidence, because generation varies.
  - The mirror reflection geometry is not physically accurate (owner accepted).
  - The EVOS run invented "NATURAL FOODS" packaging text, which blocks publishing that concept. A prompt improvement is not scheduled and needs a new live bound.
  - Perfume seller facts are placeholders.
  - No Russian poster has been generated live.
  - Lettering errors remain possible; regeneration is manual.
- Security (local release):
  - No authentication; loopback only.
  - GETs have no Origin check (DNS-rebinding reads of non-secret data).
  - If recording a failure itself fails, the slot stays busy until a restart.
  - The gallery insert is safe only with a single process.
- UX:
  - Russian uses the system fallback font (owner decision).
  - The UI language resets on reload.
  - A restored tab can show a cached image after a mode switch or a deleted asset (README note).
  - The client keeps its own copy of the upload limits.
  - Not checked: Safari, Firefox, screen-reader speech, OS drag-and-drop, dark theme.
- Engineering:
  - No frontend hook-level tests.
  - 585 kB JS bundle advisory.
  - The scaffold's `npm run typecheck` checks no files; use `npx tsc -p tsconfig.app.json --noEmit`.
  - `npm audit`: backend 4 moderate (dev-only, drizzle-kit/esbuild); frontend 7 high (shadcn CLI chain).
  - Undici gives up after about 300 s without response headers.
  - The image size check is reported but not shown in the UI. Outputs are saved at their returned size, and the size is shown in the metadata line.
  - Old uploads are never cleaned up (manual).
- Cost: estimates use returned usage and the pricing pages read 2026-10-04; the invoice is unverified. Total for five live generations ≈ $0.24.

**Unresolved blockers.** None for this limited release. **All live budget is used**, so any further paid call needs a new owner bound.

**Next action.** None required. Follow-ups are for the owner to request, each as a separate task: the packaging-fidelity prompt improvement (new bound), a Russian live sample, a Cyrillic font, remembering the UI language, and pushing to a remote (needs explicit authorization).
- 2026-10-04 Post-T5 tests with the prompt model `gpt-6-astra` (docs only; no code change). Owner runs: `101b1fc6` (Luna, ≈$0.068) and `5d557de9` (Astra, ≈$0.160). Both used identical Oqtepa lavash inputs with gallery `fruit-cutting`. The owner also ran the Astra prompt in ChatGPT for comparison (`genImage/results/`). **Claude run `0b9614ae-eb41-4730-b2e2-c0bf18294501`**, on the owner's explicit request for one paid call: the perfume PNG, gallery `diagonal-bottle`, a Russian brief and copy `Rose Eau de Parfum` / `Скидка 20%`. Astra + Sunburst high; 46.6 s; ≈$0.120; PNG 1024×1280. **This is the first live Cyrillic poster: the copy is exact.** The product name was split across two lines (wording unchanged). Notes and the final prompt: `genImage/results/claude-run-ru-perfume-0b9614ae.md`. Improvement options are under discussion with the owner.
- 2026-10-04 T6 hybrid dashboard redesign (`frontend-design-pro` on Fable + `shadcn` skill; coordinator review, one coordinator finding; independent `code-reviewer` PASS with 2 MEDIUM, both fixed and re-verified PASS). Frontend `26f22af`: top bar, collapsible left input panel, header toolbar and metadata row, 4:5 canvas, pill composer with the send button as Generate, row-major masonry gallery; light only; logic unchanged. tsc / lint / vitest 111 / build pass. Fixture-only browser checks at 1440/768/390 in uz/ru: a double click sends 1 POST, Enter sends 0, a reload mid-run sends 0, read/copy/download send 0, no overflow, 44 px targets. Evidence `v2/evidence/t6/`. **No paid calls.** Owner review pending.
- 2026-10-04 T7 backend v2 committed as `df12e59` (`general-purpose` + `ali-nestjs`). The independent review found 1 HIGH: the micro-print rule conflicted with the unscoped "no illegible lettering", which risked invented legible packaging text. It also found 2 MEDIUM and 1 LOW. All were fixed; the re-review passed. Gates: tsc, eslint, jest 390, e2e 73, build.
- 2026-10-04 T7 paid run 1/3: **`30825b56-c6f8-46bc-9694-e95b0519cdaa`** (lavash, `fruit-cutting`, brief as baseline `101b1fc6`, v2, Luna). **Image quality was `max`, not `high`.** Someone changed `.env` `OPENAI_IMAGE_QUALITY` to `max` around 18:46. The coordinator checked only the prompt model before the click: process gap. Results: 106.4 s; image output 6,119 tokens; **≈$0.208** (prompt $0.0013 + image $0.206); PNG 1024×1280.
  - Pass: the copy is exact, the counts are 2+2, every sleeve and logo is visible, and condensation and an apron make the scene richer.
  - **Defect:** the prompt model asked for "a small, neat scattering of matching fries … and a restrained hint of sauce" ("drawn only from the visible product"). The image shows loose side fries and a sauce dish, which read as extra items in the offer.
  - Owner decisions: quality back to `high` within the $0.40 bound (remaining $0.19, 2 runs ≈ $0.14), and fix the gap first as `prompt-contract.v3`. The owner's watch API was stopped again at 19:01 (approved; no active run). `.env` quality was set to `high` (backup kept privately).
  - Owner's own draft-v2 runs (not part of the comparison): `09897be5` (`stacked-cups`, high), `569780d2` and `0363f959` (`plinth-lineup`; the second at max).
  - Output and final prompt: `genImage/results/t7-v2-lavash-30825b56.png`, `evidence/t7/final-prompt-lavash-30825b56.txt`.
