import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "logos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "marquee_images" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "box_images" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "game_screenshots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  ALTER TABLE "games" ADD COLUMN "screenshot_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "logos_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "marquee_images_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "box_images_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "game_screenshots_id" integer;
  CREATE INDEX "logos_updated_at_idx" ON "logos" USING btree ("updated_at");
  CREATE INDEX "logos_created_at_idx" ON "logos" USING btree ("created_at");
  CREATE UNIQUE INDEX "logos_filename_idx" ON "logos" USING btree ("filename");
  CREATE INDEX "marquee_images_updated_at_idx" ON "marquee_images" USING btree ("updated_at");
  CREATE INDEX "marquee_images_created_at_idx" ON "marquee_images" USING btree ("created_at");
  CREATE UNIQUE INDEX "marquee_images_filename_idx" ON "marquee_images" USING btree ("filename");
  CREATE INDEX "box_images_updated_at_idx" ON "box_images" USING btree ("updated_at");
  CREATE INDEX "box_images_created_at_idx" ON "box_images" USING btree ("created_at");
  CREATE UNIQUE INDEX "box_images_filename_idx" ON "box_images" USING btree ("filename");
  CREATE INDEX "game_screenshots_updated_at_idx" ON "game_screenshots" USING btree ("updated_at");
  CREATE INDEX "game_screenshots_created_at_idx" ON "game_screenshots" USING btree ("created_at");
  CREATE UNIQUE INDEX "game_screenshots_filename_idx" ON "game_screenshots" USING btree ("filename");
  ALTER TABLE "games" ADD CONSTRAINT "games_screenshot_id_game_screenshots_id_fk" FOREIGN KEY ("screenshot_id") REFERENCES "public"."game_screenshots"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_logos_fk" FOREIGN KEY ("logos_id") REFERENCES "public"."logos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_marquee_images_fk" FOREIGN KEY ("marquee_images_id") REFERENCES "public"."marquee_images"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_box_images_fk" FOREIGN KEY ("box_images_id") REFERENCES "public"."box_images"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_game_screenshots_fk" FOREIGN KEY ("game_screenshots_id") REFERENCES "public"."game_screenshots"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "games_screenshot_idx" ON "games" USING btree ("screenshot_id");
  CREATE INDEX "payload_locked_documents_rels_logos_id_idx" ON "payload_locked_documents_rels" USING btree ("logos_id");
  CREATE INDEX "payload_locked_documents_rels_marquee_images_id_idx" ON "payload_locked_documents_rels" USING btree ("marquee_images_id");
  CREATE INDEX "payload_locked_documents_rels_box_images_id_idx" ON "payload_locked_documents_rels" USING btree ("box_images_id");
  CREATE INDEX "payload_locked_documents_rels_game_screenshots_id_idx" ON "payload_locked_documents_rels" USING btree ("game_screenshots_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "logos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "marquee_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "box_images" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "game_screenshots" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "logos" CASCADE;
  DROP TABLE "marquee_images" CASCADE;
  DROP TABLE "box_images" CASCADE;
  DROP TABLE "game_screenshots" CASCADE;
  ALTER TABLE "games" DROP CONSTRAINT "games_screenshot_id_game_screenshots_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_logos_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_marquee_images_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_box_images_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_game_screenshots_fk";
  
  DROP INDEX "games_screenshot_idx";
  DROP INDEX "payload_locked_documents_rels_logos_id_idx";
  DROP INDEX "payload_locked_documents_rels_marquee_images_id_idx";
  DROP INDEX "payload_locked_documents_rels_box_images_id_idx";
  DROP INDEX "payload_locked_documents_rels_game_screenshots_id_idx";
  ALTER TABLE "games" DROP COLUMN "screenshot_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "logos_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "marquee_images_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "box_images_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "game_screenshots_id";`)
}
