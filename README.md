# genImage v2 — backend

NestJS 11 API for the local genImage v2 app. Setup, run modes and limits: [../README.md](../README.md).

## Module map

| Path | Purpose |
| --- | --- |
| `src/main.ts`, `src/main.fixture.ts` | Real-mode and fixture-mode entrypoints; the runtime is decided once at boot |
| `src/app.module.ts`, `app.setup.ts`, `app.runtime.ts` | Root module, shared HTTP setup (`/api` prefix, error filter, origin guard), real-mode runtime |
| `src/database/` | Drizzle schema (`assets`, `generations`), pg pool, migration runner |
| `src/assets/` | Uploads, image serving, gallery picks, disk storage client |
| `src/generations/` | Submission (validation, idempotency, single slot), the in-process two-call task, reads, download |
| `src/openai/` | `OpenAIService`: one prompt call, one image call, no retries |
| `src/public-config/` | `GET /api/config` |
| `src/fixture/` | Labeled fake OpenAI client and fixture runtime |
| `src/http/` | Origin guard, error-envelope filter, UUID pipe |
| `src/libs/` | Pure logic, zod DTOs, enums, types, constants (`config.ts`) |
| `drizzle/` | Generated SQL migrations (`npm run db:generate` after a schema change) |
| `gallery/` | The 8 curated inspiration files (byte-identical to `frontend/public/inspiration/`) |

## Request flow

```
POST /api/generations → OriginGuard → GenerationsController → GenerationsService.submit
  validate (JSON, Idempotency-Key, body, asset roles, 20 MiB) → replay (200) or 409 conflict
  → 503 not_configured → 409 busy → insert (preparing_prompt) → 202 { id, status }
  → GenerationRunnerService, after the response:
      preparePrompt → save final prompt (generating_image) → generateImage
      → saving_result → write PNG + output asset → completed   (any error → failed + safe error)
```

## API

| Endpoint | Success | Errors (`{ error: { code, message, fields? } }`) |
| --- | --- | --- |
| `GET /api/config` | readiness, mode, limits, output format, languages, gallery | — |
| `POST /api/assets` (multipart `file`, `role`) | 201 `{ id, role, url, mimeType, width, height, bytes }` | 400 `invalid_request` `file_required` `invalid_upload` `unsupported_format` `animated` `corrupt` `too_many_pixels` `empty`; 413 `file_too_large`; 403 `forbidden_origin` |
| `GET /api/assets/:id` | image bytes, `nosniff`, inline file name | 400 `invalid_id`; 404 `not_found` |
| `POST /api/generations` (JSON, `Idempotency-Key`) | 202 new / 200 replay: `{ id, status }` | 400 `invalid_request` `invalid_json` `invalid_idempotency_key` `unknown_asset` `wrong_asset_role` `unknown_gallery_id` `combined_too_large`; 403; 409 `idempotency_conflict` `busy`; 415; 503 `not_configured` |
| `GET /api/generations/latest` | `{ latest, latestSuccessful }` | — |
| `GET /api/generations/:id` | generation view (maps onto the frontend `Generation` type) | 400 `invalid_id`; 404 |
| `GET /api/generations/:id/download` | PNG with an `attachment` file name | 400; 404; 409 `not_completed` |

## Where do I add…

| Change | Place |
| --- | --- |
| A table or column | `src/database/schema.ts`, then `npm run db:generate`; commit the SQL |
| A limit or constant | `src/libs/config.ts` |
| A request or response shape | `src/libs/dto/` (zod) and `src/libs/types/` |
| A new error code | `ApiErrorCode` in `src/libs/types/api.types.ts` |

## Commands

`npm run build` · `npm run start:dev` · `npm run start:fixture` · `npm run db:migrate` ·
`npm run db:generate` · `npm test` · `npm run test:e2e` · `npm run check`.
`npm run lint` rewrites files (`--fix`); `npm run check` only reports.
