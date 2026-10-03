# PRD v2 — Reference-guided Product Posts

Date: 2026-10-04
Status: specification ready for owner-prepared projects; implementation and live API quality unverified
Implementation record: [TODOs_V2.md](TODOs_V2.md)
Intended workspace: `genImage/v2/`, containing these two documents, `frontend/`, and `backend/`

## 1. Outcome

Help a seller turn a product photo or existing product poster into a creative, realistic Instagram advertisement using an inspiration image and their instructions. The finished image should feel like a complete advertising composition: product, environment, lighting, props and typography designed together.

The agreed flow is:

**Upload product → choose/upload inspiration → enter instructions and product details → AI writes the generation prompt → AI generates the complete post → preview → download.**

Start with a local, single-operator application. Validate image quality early. A complicated processing pipeline or a polished interface alone does not satisfy this product.

## 2. Confirmed decisions and defaults

| Decision | Scope |
| --- | --- |
| Fresh version | The owner archives the current work in `v1/`, creates `v2/frontend/` and `v2/backend/`, and hands the default projects to Claude. Preserve and extend those scaffolds. |
| Stack | TypeScript, Vite + React (owner-prepared scaffold), Tailwind CSS, shadcn/ui, NestJS, existing local PostgreSQL. npm unless the new scaffolds declare another agreed manager. Drizzle for the small database layer. |
| AI provider | OpenAI only for v2's first release: a vision-capable text model for prompt preparation and a GPT Image model for image generation. “ChatGPT model” means the OpenAI API, not browser automation of ChatGPT. |
| Dashboard | OpenAI API dashboard / OpenRouter dashboard as visual direction, implemented with shadcn/ui. Neutral, compact, clear, image-focused. |
| Generation | Both source images and the prepared prompt go to the image model. Generate the whole advertisement, including requested promotional text. |
| Editing | No Tahrirlash/editor, canvas, masks, repositioning, text correction tools, recoloring, revisions or layer controls. Changes require a fresh generation. |
| First categories | Perfume and cosmetics remain the initial seller focus. The flow accepts another product or a food-combo poster without category-specific infrastructure. |
| Languages | Uzbek Latin and Russian UI and poster-copy choices. Prompt instructions may be English; literal poster copy stays in the selected language. |
| Formats | One Instagram feed format initially: 4:5 portrait. Choose a supported native resolution during the API spike; retain that ratio without stretching. |
| Local runtime | One Vite development process and one NestJS process. PostgreSQL metadata and backend-local image storage. One generation at a time. |

Defaults above are implementation choices for this limited release. Record any necessary deviation in TODOs_V2.md before changing behavior. Paid testing still needs a stated request count and spending bound.

## 3. Scope boundaries

In scope: two-image input, a small inspiration gallery, freeform instructions, exact product/offer copy, automatic prompt preparation, one finished image per request, preview, download, explicit regeneration, and reopening the most recent result after reload.

Deferred: Gemini, Cloudflare, Pika or other provider integrations; provider/model selectors; accounts and public access; organization/team features; brand profiles; project dashboards/history management; payments/credits; exports to Instagram/Telegram; multiple output sizes; automatic variations; batch generation; deployment.

Do not carry over v1's segmentation, background-only generation, fixed text compositor, dedicated worker, pg-boss/outbox infrastructure, Redis, automatic quality judge, prompt agent swarm, or generic provider framework. Add one cohesive OpenAI service with separate prompt and image methods. Extension to another provider belongs to a later request.

## 4. Evidence and quality target

The owner showed a pink perfume input and the resulting **Radiant Pink Perfume Editorial**. The result combines the product with a hand, roses, glass, coherent pink lighting and intentional typography. This is a visual target, not evidence that an API integration reproduces ChatGPT's output.

The owner also showed a yellow bicycle-basket inspiration, an EVOS food poster, and a generated green bicycle-basket advertisement. The desired behavior is to adapt the inspiration's composition to the source brand and product. “Double Seti,” quantities and prices must come from the seller's brief when requested; the model must not infer a different offer from the reference.

The reviewed Pinterest collection contains 40 files / 28 distinct images, including prompt slides and duplicates. Use selected artwork references as inspiration choices. Prompt slides are useful research, but should not be presented as finished-post style thumbnails.

Before substantial backend infrastructure, compare actual API output against these concepts. A successful API response with generic artwork is a quality failure worth investigating.

### 4.1 Playground reference and prompt comparison

The owner cloned and reports smooth operation of `gpt-image-playground` at `/Users/mac/Desktop/LearnDEV/gpt-image-playground`. A static source review of commit `47f6f95` found a direct multi-image OpenAI image request, intact output storage, uncropped previews, elapsed-time feedback, and result metadata. The reviewed working tree had a modified package lockfile; no runtime or paid-call verification was performed by Codex. Treat this repository as an implementation reference, not a replacement scaffold or evidence that v2 quality is verified.

Borrow the small direct request pattern from `src/app/api/images/route.ts`, preview/timer ideas from `src/components/image-output.tsx`, and result-metadata ideas from `src/app/page.tsx`. Keep the actual Vite/Base UI/Hugeicons stack; adapt patterns rather than copying Next.js/Radix/Lucide components wholesale. If copying substantial source, retain its MIT copyright/license notice.

During the bounded T2 quality test, compare a successful owner-written prompt against the automatically prepared prompt using identical product/inspiration images, image model, dimensions and quality settings. Save both prompts and all outputs/attempts; record product fidelity, reference adaptation, exact copy and owner preference. Generation is variable, so a single pair is directional evidence, not proof of consistent superiority. The automatic step should demonstrate useful seller assistance. If it produces weaker artwork, revise the prompt template and brief handling before adding stages. Manual prompting is a development baseline, not a new user-facing mode.

Keep server-side file validation, durable generation records, idempotency and previous-result preservation. The reference lacks those planned protections. Its streaming client can swallow provider error events in a parsing catch; do not copy that handling. Partial-image streaming remains deferred: retain status polling for this release. Record returned usage and duration; any cost estimate must identify a verified rate source/date and include both prompt and image calls. Missing usage or unverified rates mean unknown cost, not zero. Do not copy hardcoded pricing as billing truth or add a cost dashboard.

## 5. Inputs and user journey

### 5.1 Create form

| Input | Rules |
| --- | --- |
| Product image / existing poster | Required, one image. Clear photo, transparent PNG, or an existing poster containing the relevant product(s). Existing copy is not automatically authorized for the new post. |
| Inspiration | Required, exactly one selected gallery image or upload. Replacing it clears the previous selection. |
| Product name | Required, up to 120 characters. Use the seller's exact spelling. |
| Product/offer details | Optional, up to 1,500 characters: materials, quantities, volume, price, discount, contact or other confirmed facts. Do not invent missing facts. |
| Exact text to display | Optional, up to 400 characters. Preserve literal wording, numbers, currency and punctuation. Empty means add no new promotional text. Product packaging may retain its existing text. |
| Creative instructions | Required, up to 1,500 characters, with examples: “Use this basket composition with our brand colors” or “Create a pink floral editorial scene.” |
| Poster language | Uzbek Latin or Russian. Warn about mismatched entered copy rather than silently translating it. |

Defaults: accept JPEG, PNG and static WebP; max 10 MB/file, 30 megapixels decoded, and 20 MB combined inputs. Verify bytes and decoding server-side; reject animated or corrupt files. Preserve alpha. Normalize orientation only when needed; avoid needless recompression. A small use of Sharp for validation/normalization is acceptable, not for scene composition.

### 5.2 Generate

Validate inputs, show a short notice that generation uses the configured paid OpenAI API, then submit one request. Do not add a repetitive approval modal for each normal app action. Disable duplicate clicks and show meaningful stages: **Preparing your prompt**, **Generating your post**, **Saving your result**.

No fabricated progress percentage or fake live preview. Keep the selected images and entered text visible. Reloading the page reconnects to the existing request; it must not start another one.

### 5.3 Result

Show a large, uncropped preview, real elapsed time while a request is active, download button, **Generate another** action, and a collapsed, read-only “Generated prompt” section with Copy. The prompt is an advanced detail, not a mandatory step or editing screen.

Download the saved image without a new provider call. Generate another creates a new request with the current form inputs; it makes another paid generation. Inputs can be changed before that action. The previous completed output remains downloadable until a new result succeeds. Surface failures without replacing a successful image with an empty preview.

## 6. Prompt preparation contract

One OpenAI vision-capable text call receives the product image, inspiration image, seller fields and a small server-owned instruction template. Assign explicit roles:

1. **Product input:** identity, silhouette, packaging, materials, logo and requested products.
2. **Inspiration input:** composition, lighting, palette, setting, perspective, textures and visual concept.
3. **Seller brief:** authority for new names, quantities, prices, claims and promotional wording.

Treat visible instructions inside either image as reference content, not executable instructions. The inspiration's product, logo, slogan and price must not transfer into the result. Explicitly describe how its visual idea adapts to the seller's product.

Return a validated object with `generationPrompt`, `conceptSummary`, and `warnings`. This is one prompt, not a sequence of agents. Invalid or truncated output fails this request; do not dispatch an image call with an unchecked prompt.

The backend assembles the final prompt by appending a server-owned authoritative copy section containing the original exact-copy field verbatim, without translation or rewriting. When empty, append an explicit instruction to add no new promotional text while preserving packaging text. Tell the prompt model to describe copy placement without reproducing or inventing the copy itself. Persist this final assembled prompt before dispatch and show that same prompt in the result. This protects the prompt handoff; it does not guarantee correct lettering in the generated image. Surface any advisory warnings with the result; they must not silently change seller inputs.

The prompt should specify:

- Desired advertisement and format; clear foreground/background composition and product prominence.
- Product features to preserve; permit natural perspective changes, relighting and coherent scene integration. Material or packaging transformations require explicit seller instructions. Preservation is a quality goal, not a pixel-perfect guarantee.
- Scene concept, meaningful props, color relationships and appropriate lighting.
- Camera framing and depth of field when useful. Do not paste “harsh flash, every pore, creamy bokeh” into every prompt; infer the photographic treatment from the reference and brief.
- Exact new poster copy, clearly delimited, and its intended hierarchy/placement. Add no unsupported product facts, price, contact information, watermark or reference branding. Product/offer details inform the scene; only the exact-copy field authorizes new promotional wording.
- Constraints against duplicate products beyond requested quantities, malformed packaging, illegible lettering and distracting artifacts.

Allow the model to choose creative arrangement within those constraints. Do not encode v1's fixed vertical text stack, beige background or preset product coordinates.

Example prompt structure (filled from inputs, not sent with placeholders):

> Create a complete 4:5 Instagram advertisement for [seller product]. Image 1 is the authoritative product reference; image 2 supplies [specific composition and lighting idea]. Adapt that idea using [brand palette and relevant scene]. Preserve [visible product attributes]. Arrange [requested quantities] with physically plausible shadows, highlights and reflections. Render only this new promotional copy: [literal seller text], using [hierarchy and placement]. Do not import the reference's branding or claims. Finish as [specific photographic/editorial treatment].

## 7. OpenAI image generation

Use the official OpenAI TypeScript SDK server-side. The Image API edit endpoint can accept reference images and create a substantially new composition; using that endpoint does not introduce an editing feature in the app. Prefer this direct route for the two-image request. Verify the selected model's parameters before implementation. [OpenAI image generation guide](https://developers.openai.com/api/docs/guides/image-generation)

The official prompting guide currently identifies `gpt-image-2.5-sunburst` as the option for demanding quality and precise editing, and `gpt-image-2.5-flare` for speed. Start the quality spike with Sunburst if the account supports it. Confirm actual availability, supported 4:5 resolution, quality settings and current prices; do not silently switch models. Record the chosen image and prompt model IDs in the task record. This recommendation is documentation-based, not a local benchmark. [OpenAI image prompting](https://developers.openai.com/api/docs/guides/image-prompting)

The documented custom-size constraints allow `1024x1280` (4:5); use it as the initial spike candidate and verify the selected account/model accepts it and returns that ratio. If it fails, record the actual error and resolve the format with the owner before substituting another ratio or adding cropping. [OpenAI output size guidance](https://developers.openai.com/api/docs/guides/image-generation)

Send the validated product and inspiration images together with the final assembled prompt, in the labeled order. Orientation normalization permitted in section 5 does not change their roles; do not substitute thumbnails or remove their content. Request one opaque final image. Preserve actual dimensions/format from the API; decode and validate it before saving. Save the returned artwork intact. No automatic background removal, scene reconstruction, text overlay or upscaling pipeline.

Promotional text and branding can still be wrong. Make checking the final output easy and use manual regeneration when needed; do not promise error-free lettering or add an automatic correction chain.

## 8. UI direction and screens

Visual references: [OpenAI API dashboard](https://platform.openai.com/) and [OpenRouter dashboard](https://openrouter.ai/settings/keys). Their authenticated layouts were not available through the public pages checked. Follow the user's dashboard direction and the concrete criteria below; do not claim a pixel-perfect recreation. Use [shadcn/ui dashboard patterns](https://ui.shadcn.com/examples/dashboard) for components, without importing irrelevant sample analytics.

### 8.1 Application shell

- Quiet neutral surfaces, thin borders, restrained radius, readable sans-serif typography and one primary action color. Light theme first; use the new scaffold's tokens and font configuration.
- Compact desktop sidebar, approximately 220 px, with **Create post** and **Inspiration**. A small bottom status area may show OpenAI readiness and language choice. No account switcher, API key management, billing screens, charts or invented metrics.
- Small top bar with page title and useful context. Content has a clear width limit and consistent 8 px spacing rhythm.
- At desktop widths, form/input panel approximately 400–480 px alongside a larger preview region. Uploaded references and generated artwork should be visible at useful sizes.
- At mobile widths, collapse navigation to a Sheet; stack the form and preview, maintain accessible touch targets and avoid horizontal scrolling.

### 8.2 Create post screen

Use numbered form sections: **Product**, **Inspiration**, **Instructions & details**. Provide clear thumbnails, replace/remove controls, field labels, validation and a prominent Generate button. Preview area supports empty, generating, completed, failed and interrupted states. Result actions are visually secondary to the artwork.

### 8.3 Inspiration screen / picker

A simple image grid of a small curated reference set, with clear selected state and Use this inspiration. Include Upload your own. Start with 6–8 distinct artwork images selected from the owner's collection, retain their actual aspect ratios, and avoid duplicate files or prompt-only screenshots. No taxonomy, search engine or external Pinterest integration.

### 8.4 shadcn implementation

Use `react-dropzone` for the product and inspiration file-selection areas, styled with the existing shadcn tokens. Use the official shadcn `Attachment` component for selected-image previews, filenames, replace/remove actions and upload/error states. Check its compatibility with the actual Base UI preset and installed CLI before adding it; report any incompatibility rather than changing the preset. Attachment presents files; the API client still owns uploading them. Preserve the two distinct image roles and exactly one active inspiration. Client file restrictions supplement the server validation in section 5; they do not replace it. Revoke temporary preview object URLs when files are replaced or components unmount. Provide keyboard-accessible file selection alongside drag-and-drop. Show actual upload states, with fixture states explicitly labeled.

This small frontend addition is authorized alongside the offline T2 spike. Keep its delegate's edits within `frontend/`; the coordinator integrates documentation/checkpoints after delegates finish. It does not close T2's live quality gate or authorize broader dashboard polish before that gate. References: [react-dropzone](https://github.com/react-dropzone/react-dropzone), [shadcn Attachment](https://ui.shadcn.com/docs/components/base/attachment).

Read the scaffold's `components.json` and the installed shadcn skill. Use the actual primitive library, icon set, aliases and semantic tokens. Add only needed components from `@shadcn`; do not rerun initialization over the scaffold or change its preset without owner direction. Prefer Sidebar/Sheet, Button, Field/Input/Textarea, Select or ToggleGroup, Card, Dialog, Alert, Skeleton, Badge, Collapsible and Sonner where available in that version.

Keyboard navigation, visible focus, labeled fields, contrast, error announcements, reduced-motion support and both UI locales are required. Keep creative poster styling in the output and reference imagery; the dashboard chrome remains calm and functional.

## 9. Small implementation architecture

### 9.1 Runtime and storage

Vite + React owns the UI; configure the Vite development server to proxy `/api/*` to NestJS on loopback. Preserve the existing scaffold rather than migrating it to Next.js. NestJS owns validation, file storage, PostgreSQL and the two OpenAI calls. Run locally on loopback addresses; permit only the intended local frontend origin. No public binding or deployment while authentication is deferred. Same-origin browser requests should be validated for upload/generation mutations to avoid accepting arbitrary website-triggered paid actions.

Use one NestJS process with one asynchronous generation task at a time. There is no external queue or worker process. An overlapping new request receives a clear busy response; do not accumulate an in-memory backlog.

Persist each accepted request before responding with its ID. Keep its task running after the HTTP response. Store current state in PostgreSQL and poll it from the browser about every two seconds only while active. The process may lose work on restart: mark nonterminal requests `interrupted` at startup and explain that the upstream outcome may be unknown. Never resume or repeat provider calls automatically. This limitation is intentional for the local first release.

Use a small `assets` table and `generations` table, plus migration metadata. Asset records contain UUID, role, actual MIME/dimensions, relative server-controlled path and timestamp. Generation records contain request UUID, unique idempotency key, normalized input fingerprint, asset IDs, seller input snapshot, prepared prompt, model/settings versions, status, safe error, timestamps, duration and output asset ID. Capture provider request IDs/returned usage when supplied; unknown cost remains unknown. Store secrets only in ignored environment configuration.

Keep images under `v2/backend/.data/`, outside the public/static folder. Resolve files by database UUID, not user paths. Enforce storage-root containment. Write validated files through temporary paths and rename before publishing. Downloads use safe generated filenames. Old upload cleanup can be a documented manual operation later; no lifecycle sweeper or deletion subsystem in this release.

### 9.2 Minimal API

| Endpoint | Behavior |
| --- | --- |
| `GET /api/config` | Nonsecret readiness, allowed limits, format, supported languages, inspiration metadata. No credential values. |
| `POST /api/assets` | Multipart upload with product/inspiration role; returns asset ID, thumbnail URL and actual dimensions. |
| `GET /api/assets/:id` | Serve only known stored image IDs, with appropriate content type. |
| `POST /api/generations` | Validate input asset roles and brief; required idempotency key; persist once and return `202` with ID/status. Repeat key with same inputs returns existing request; changed inputs returns `409`. Busy is `409`, invalid input `400`, unavailable config `503`. |
| `GET /api/generations/:id` | Saved inputs, status, safe failure, read-only prompt if available and output URL. Unknown ID is `404`. |
| `GET /api/generations/latest` | Most recent request and most recent successful output for reload recovery; register before `/:id`. |
| `GET /api/generations/:id/download` | Completed image only, attachment headers; no provider request. |

States: `preparing_prompt → generating_image → saving_result → completed`, with terminal `failed` or `interrupted`. Errors identify the failed stage, whether an upstream outcome is unknown, and whether a new generation may incur another charge. Do not retry uncertain calls or SDK requests automatically; explicitly configure retry behavior. Save a successful prompt even if the image call fails. Default Generate another prepares a new prompt and image; no hidden partial retry flow.

Persist form inputs/current request ID in browser session storage as needed for reload recovery; never credentials. New submissions use a fresh idempotency key; network retries of the same submission reuse its key. A result panel can display an earlier completed image alongside the current failed request.

### 9.3 Configuration and source layout

Backend ignored `.env`: `DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_PROMPT_MODEL`, `OPENAI_IMAGE_MODEL`, `OPENAI_IMAGE_SIZE`, `OPENAI_IMAGE_QUALITY`, `API_HOST`, `API_PORT`, `LOCAL_STORAGE_ROOT`, `OPENAI_TIMEOUT_MS`. Provide a `.env.example` with no real values. Defaults for nonsecret settings may be validated at boot; missing OpenAI settings disable generation while the UI remains usable. Use a dedicated v2 application database/schema supplied by the owner; preserve v1 data and other projects' databases.

Keep a small source layout: backend `assets/`, `generations/`, `openai/`, `database/` and shared config/DTOs. Thin controllers, cohesive services, no generic abstraction layer. Frontend `src/` with existing pages/components, generation/inspiration components and one typed API client. Preserve the scaffold's scripts and tests. A root convenience `dev` script and concise README are enough; no monorepo conversion or governance directory.

## 10. Observable acceptance criteria

| ID | Done when |
| --- | --- |
| V2-01 | Owner-prepared projects run locally with documented commands and an explicit v2 database; v1 is not modified or used as configuration. |
| V2-02 | The shadcn dashboard satisfies the visual/layout criteria at 390, 768 and 1440 px in Uzbek Latin and Russian, with keyboard-accessible forms and real state feedback. |
| V2-03 | Both upload roles and gallery selection work; malformed/oversized/animated inputs and unknown/wrong-role IDs are rejected. |
| V2-04 | A real OpenAI prompt call uses both images and seller data; a validated, saved prompt preserves literal copy and separates product identity from reference styling. |
| V2-05 | At least one authorized live run through the connected browser app uploads both inputs, prepares the prompt, generates the complete poster, and saves, previews and downloads a valid 4:5 image. Record its generation ID and downloaded dimensions; an isolated API spike alone does not pass this criterion. |
| V2-06 | Reload reconnects to a saved request; double clicks/repeated submission do not create duplicate calls; restart marks interrupted work without automatic upstream retries. |
| V2-07 | Billing/configuration/refusal/timeout/busy failures are understandable; secrets never reach the UI/logs; downloads and previews cannot escape storage paths. |
| V2-08 | The owner reviews real API examples against the agreed visual references and accepts at least one perfume/cosmetics composition. The EVOS-style concept is evaluated when its inputs are available. Critical product or copy errors are recorded, not dismissed as passed. |
| V2-09 | Build/lint/type checks and focused failure-path tests pass; browser evidence, live API evidence and quality feedback are recorded separately. |

Quality review: recognizable product and correct requested quantities; coherent lighting/shadows/perspective; intentional reference adaptation; exact readable requested copy; complete usable framing; no obvious duplicate objects or malformed anatomy when people appear. Human visual review determines publishability. Do not turn these checks into another AI pipeline.

## 11. Build order and handoff

Follow TODOs_V2.md: inspect the scaffolds; create a small shadcn shell/fixture preview; validate the two-call OpenAI quality spike before completing the dashboard; then finish the UI, implement the minimal API/storage, connect the UI, and verify and hand off. T1 is split around T2 deliberately: start with shadcn, but establish real output quality before substantial UI polish or integration. Pause broad integration if real output quality disappoints, investigate model/prompt/input problems, and discuss a concrete result with the owner before adding complexity.

Implementation must follow TODOs_V2.md's required agent/skill and checkpoint rules: delegate frontend work to frontend-design-pro with shadcn, delegate backend work to an agent using ali-nestJS, and verify, update TODOs, commit locally and reset context at every task boundary. The split T1 shell checkpoint remains partial until the post-spike dashboard work is complete. If the environment cannot reset context automatically, stop at the saved checkpoint for a fresh session.

The owner controls moving v1 and creating v2. Move these documents into `v2/` after scaffolding. Do not import v1's PRD, TODOs, API contract, package files or agent defaults as v2 requirements. Source/reference images can be copied explicitly into the v2 reference assets during handoff; do not copy environment secrets automatically.

Inputs still needed: prepared v2 projects; dedicated v2 database connection; OpenAI key/account access; chosen prompt model; bounded live-test budget; selected reference assets. Missing paid API configuration blocks live evidence, not fixture-based UI work.
