import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type { ImagesResponse } from 'openai/resources/images';
import type { ResponseUsage } from 'openai/resources/responses/responses';

import type { SellerInput } from '../libs/dto/openai/seller-input.dto';
import { ASSET_ROLES, ASSET_SOURCES } from '../libs/enums/asset.enum';
import { APP_MODES, GENERATION_STATUSES } from '../libs/enums/generation.enum';
import type { GenerationFailure } from '../libs/types/generation.types';
import type { OpenAISettingsSnapshot } from '../libs/types/openai.types';

/**
 * The only two application tables (PRD §9.1). drizzle-kit generates SQL migrations from
 * this file into ../../drizzle; Drizzle's own metadata lives in the `drizzle` schema.
 */

export const assetRole = pgEnum('asset_role', ASSET_ROLES);
export const assetSource = pgEnum('asset_source', ASSET_SOURCES);
export const generationStatus = pgEnum(
  'generation_status',
  GENERATION_STATUSES,
);
export const generationSource = pgEnum('generation_source', APP_MODES);

const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const assets = pgTable(
  'assets',
  {
    id: uuid('id').primaryKey(),
    role: assetRole('role').notNull(),
    source: assetSource('source').notNull(),
    mimeType: text('mime_type').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    byteSize: integer('byte_size').notNull(),
    sha256: text('sha256').notNull(),
    /** Server-generated, relative to LOCAL_STORAGE_ROOT; never a user path. */
    relativePath: text('relative_path').notNull(),
    /** Set only for curated gallery picks. */
    galleryId: text('gallery_id'),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex('assets_relative_path_uq').on(table.relativePath),
    // One stored copy per gallery file version: picks are deduplicated.
    uniqueIndex('assets_gallery_file_uq')
      .on(table.galleryId, table.sha256)
      .where(sql`"source" = 'gallery'`),
    check(
      'assets_gallery_id_ck',
      sql`("source" = 'gallery') = ("gallery_id" IS NOT NULL)`,
    ),
    check(
      'assets_output_ck',
      sql`("role" = 'output') = ("source" = 'generated')`,
    ),
    check(
      'assets_dimensions_ck',
      sql`"width" > 0 AND "height" > 0 AND "byte_size" > 0`,
    ),
  ],
);

export const generations = pgTable(
  'generations',
  {
    id: uuid('id').primaryKey(),
    idempotencyKey: text('idempotency_key').notNull(),
    inputFingerprint: text('input_fingerprint').notNull(),
    productAssetId: uuid('product_asset_id')
      .notNull()
      .references(() => assets.id),
    inspirationAssetId: uuid('inspiration_asset_id')
      .notNull()
      .references(() => assets.id),
    outputAssetId: uuid('output_asset_id').references(() => assets.id),
    sellerInput: jsonb('seller_input').$type<SellerInput>().notNull(),
    generationPrompt: text('generation_prompt'),
    conceptSummary: text('concept_summary'),
    warnings: jsonb('warnings').$type<string[]>(),
    /** Exactly what the image call received; persisted before that call. */
    finalPrompt: text('final_prompt'),
    settings: jsonb('settings').$type<OpenAISettingsSnapshot>().notNull(),
    source: generationSource('source').notNull(),
    status: generationStatus('status').notNull(),
    error: jsonb('error').$type<GenerationFailure>(),
    promptRequestId: text('prompt_request_id'),
    promptResponseId: text('prompt_response_id'),
    /** Usage exactly as returned; null means unknown, never zero. */
    promptUsage: jsonb('prompt_usage').$type<ResponseUsage>(),
    promptDurationMs: integer('prompt_duration_ms'),
    imageRequestId: text('image_request_id'),
    imageUsage: jsonb('image_usage').$type<ImagesResponse.Usage>(),
    imageDurationMs: integer('image_duration_ms'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    startedAt: timestamp('started_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    durationMs: integer('duration_ms'),
  },
  (table) => [
    uniqueIndex('generations_idempotency_key_uq').on(table.idempotencyKey),
    // At most one active generation, enforced by the database as well as in process.
    uniqueIndex('generations_single_active_uq')
      .on(sql`(true)`)
      .where(
        sql`"status" IN ('preparing_prompt', 'generating_image', 'saving_result')`,
      ),
    index('generations_created_at_idx').on(table.createdAt),
  ],
);

export type AssetRecord = typeof assets.$inferSelect;
export type NewAssetRecord = typeof assets.$inferInsert;
export type GenerationRecord = typeof generations.$inferSelect;
export type NewGenerationRecord = typeof generations.$inferInsert;
