CREATE TYPE "public"."asset_role" AS ENUM('product', 'inspiration', 'output');--> statement-breakpoint
CREATE TYPE "public"."asset_source" AS ENUM('upload', 'gallery', 'generated');--> statement-breakpoint
CREATE TYPE "public"."generation_source" AS ENUM('api', 'fixture');--> statement-breakpoint
CREATE TYPE "public"."generation_status" AS ENUM('preparing_prompt', 'generating_image', 'saving_result', 'completed', 'failed', 'interrupted');--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"role" "asset_role" NOT NULL,
	"source" "asset_source" NOT NULL,
	"mime_type" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"byte_size" integer NOT NULL,
	"sha256" text NOT NULL,
	"relative_path" text NOT NULL,
	"gallery_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assets_gallery_id_ck" CHECK (("source" = 'gallery') = ("gallery_id" IS NOT NULL)),
	CONSTRAINT "assets_output_ck" CHECK (("role" = 'output') = ("source" = 'generated')),
	CONSTRAINT "assets_dimensions_ck" CHECK ("width" > 0 AND "height" > 0 AND "byte_size" > 0)
);
--> statement-breakpoint
CREATE TABLE "generations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"idempotency_key" text NOT NULL,
	"input_fingerprint" text NOT NULL,
	"product_asset_id" uuid NOT NULL,
	"inspiration_asset_id" uuid NOT NULL,
	"output_asset_id" uuid,
	"seller_input" jsonb NOT NULL,
	"generation_prompt" text,
	"concept_summary" text,
	"warnings" jsonb,
	"final_prompt" text,
	"settings" jsonb NOT NULL,
	"source" "generation_source" NOT NULL,
	"status" "generation_status" NOT NULL,
	"error" jsonb,
	"prompt_request_id" text,
	"prompt_response_id" text,
	"prompt_usage" jsonb,
	"prompt_duration_ms" integer,
	"image_request_id" text,
	"image_usage" jsonb,
	"image_duration_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"duration_ms" integer
);
--> statement-breakpoint
ALTER TABLE "generations" ADD CONSTRAINT "generations_product_asset_id_assets_id_fk" FOREIGN KEY ("product_asset_id") REFERENCES "public"."assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generations" ADD CONSTRAINT "generations_inspiration_asset_id_assets_id_fk" FOREIGN KEY ("inspiration_asset_id") REFERENCES "public"."assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generations" ADD CONSTRAINT "generations_output_asset_id_assets_id_fk" FOREIGN KEY ("output_asset_id") REFERENCES "public"."assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "assets_relative_path_uq" ON "assets" USING btree ("relative_path");--> statement-breakpoint
CREATE UNIQUE INDEX "assets_gallery_file_uq" ON "assets" USING btree ("gallery_id","sha256") WHERE "source" = 'gallery';--> statement-breakpoint
CREATE UNIQUE INDEX "generations_idempotency_key_uq" ON "generations" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "generations_single_active_uq" ON "generations" USING btree ((true)) WHERE "status" IN ('preparing_prompt', 'generating_image', 'saving_result');--> statement-breakpoint
CREATE INDEX "generations_created_at_idx" ON "generations" USING btree ("created_at");