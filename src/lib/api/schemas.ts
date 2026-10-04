import { z } from "zod/mini"

/**
 * Wire shapes of the local NestJS API (backend `src/libs/types/*.ts`), checked
 * at the boundary so the UI never renders an unexpected body. Objects are not
 * strict: new server fields are ignored, missing or mistyped ones fail.
 * `zod/mini` (same package and major as the backend's zod) keeps the bundle
 * small because it tree-shakes.
 */

const ACTIVE_STATUSES = [
  "preparing_prompt",
  "generating_image",
  "saving_result",
] as const

const FAILURE_KINDS = [
  "configuration",
  "billing_or_quota",
  "rate_limit",
  "refused",
  "invalid_output",
  "timeout",
  "network",
  "upstream",
  "storage",
  "unknown",
] as const

const activeStatusSchema = z.enum(ACTIVE_STATUSES)
const statusSchema = z.enum([
  ...ACTIVE_STATUSES,
  "completed",
  "failed",
  "interrupted",
])
const modeSchema = z.enum(["api", "fixture"])
const mimeTypeSchema = z.enum(["image/jpeg", "image/png", "image/webp"])
const posterLanguageSchema = z.enum(["uz", "ru"])
const dimensionSchema = z.int().check(z.positive())
const byteCountSchema = z.int().check(z.nonnegative())
const nonEmptyString = z.string().check(z.minLength(1))

/**
 * Same-origin API paths only, so a malformed or hostile body can never point
 * a preview or download at another host.
 */
function apiPath(prefix: string) {
  return z.string().check(
    z.refine((value) => value.startsWith(prefix) && !value.includes("//"), {
      message: `Expected a path under ${prefix}`,
    })
  )
}

export const assetViewSchema = z.object({
  id: nonEmptyString,
  role: z.enum(["product", "inspiration", "output"]),
  url: apiPath("/api/assets/"),
  mimeType: mimeTypeSchema,
  width: dimensionSchema,
  height: dimensionSchema,
  bytes: byteCountSchema,
})

export const serverConfigSchema = z.object({
  readiness: z.enum(["ready", "not_configured"]),
  mode: modeSchema,
  limits: z.object({
    maxFileBytes: byteCountSchema,
    maxCombinedBytes: byteCountSchema,
    maxPixels: byteCountSchema,
    acceptedMimeTypes: z.array(mimeTypeSchema),
  }),
  output: z.object({
    width: dimensionSchema,
    height: dimensionSchema,
    format: z.string(),
  }),
  languages: z.array(posterLanguageSchema),
  gallery: z.array(
    z.object({ id: z.string(), width: dimensionSchema, height: dimensionSchema })
  ),
})

export const sellerInputSchema = z.object({
  productName: z.string(),
  productDetails: z.optional(z.string()),
  exactText: z.optional(z.string()),
  creativeInstructions: z.string(),
  posterLanguage: posterLanguageSchema,
})

const failureSchema = z.object({
  stage: activeStatusSchema,
  kind: z.enum(FAILURE_KINDS),
  outcomeUnknown: z.boolean(),
  mayChargeAgain: z.boolean(),
  // Server text is never shown; validated only so the shape stays honest.
  message: z.optional(z.string()),
})

const outputSchema = z.object({
  url: apiPath("/api/assets/"),
  downloadUrl: apiPath("/api/generations/"),
  fileName: nonEmptyString,
  width: dimensionSchema,
  height: dimensionSchema,
})

export const generationViewSchema = z.object({
  id: nonEmptyString,
  source: modeSchema,
  status: statusSchema,
  startedAt: z.iso.datetime(),
  durationMs: z.nullable(z.number().check(z.nonnegative())),
  inputs: z.object({
    product: assetViewSchema,
    inspiration: z.extend(assetViewSchema, {
      galleryId: z.nullable(z.string()),
    }),
    seller: sellerInputSchema,
  }),
  prompt: z.nullable(z.string()),
  conceptSummary: z.nullable(z.string()),
  warnings: z.array(z.string()),
  settings: z.object({
    model: z.string(),
    size: z.string(),
    quality: z.nullable(z.string()),
    format: z.string(),
  }),
  output: z.nullable(outputSchema),
  error: z.nullable(failureSchema),
})

export const latestGenerationsSchema = z.object({
  latest: z.nullable(generationViewSchema),
  latestSuccessful: z.nullable(generationViewSchema),
})

export const submitResponseSchema = z.object({
  id: nonEmptyString,
  status: statusSchema,
})

export const errorBodySchema = z.object({
  error: z.object({
    code: nonEmptyString,
    message: z.string(),
    fields: z.optional(
      z.array(z.object({ field: z.string(), message: z.string() }))
    ),
  }),
})

export type AssetViewWire = z.infer<typeof assetViewSchema>
export type ServerConfigWire = z.infer<typeof serverConfigSchema>
export type GenerationViewWire = z.infer<typeof generationViewSchema>
export type LatestGenerationsWire = z.infer<typeof latestGenerationsSchema>
export type SubmitResponseWire = z.infer<typeof submitResponseSchema>
