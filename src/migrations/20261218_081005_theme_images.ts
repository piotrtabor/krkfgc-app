import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rooms_boxes_style" AS ENUM('builtIn', 'images');
  CREATE TYPE "public"."enum_rooms_room_settings_resolution" AS ENUM('720', '1080', '1440', '2160');
  CREATE TYPE "public"."enum_themes_boxes_style" AS ENUM('builtIn', 'images');
  CREATE TABLE "themes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"marquee_images_id" integer
  );
  
  ALTER TABLE "rooms" ADD COLUMN "main_logo_id" integer;
  ALTER TABLE "rooms" ADD COLUMN "boxes_style" "enum_rooms_boxes_style" DEFAULT 'builtIn' NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "boxes_p1_image_id" integer;
  ALTER TABLE "rooms" ADD COLUMN "boxes_p2_image_id" integer;
  ALTER TABLE "rooms" ADD COLUMN "boxes_title_image_id" integer;
  ALTER TABLE "rooms" ADD COLUMN "room_settings_resolution" "enum_rooms_room_settings_resolution" DEFAULT '1080' NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "customization_saved_by_id" integer;
  ALTER TABLE "rooms" ADD COLUMN "customization_saved_at" timestamp(3) with time zone;
  ALTER TABLE "rooms_rels" ADD COLUMN "marquee_images_id" integer;
  ALTER TABLE "themes" ADD COLUMN "main_logo_id" integer;
  ALTER TABLE "themes" ADD COLUMN "boxes_style" "enum_themes_boxes_style" DEFAULT 'builtIn' NOT NULL;
  ALTER TABLE "themes" ADD COLUMN "boxes_p1_image_id" integer;
  ALTER TABLE "themes" ADD COLUMN "boxes_p2_image_id" integer;
  ALTER TABLE "themes" ADD COLUMN "boxes_title_image_id" integer;
  ALTER TABLE "themes_rels" ADD CONSTRAINT "themes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."themes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "themes_rels" ADD CONSTRAINT "themes_rels_marquee_images_fk" FOREIGN KEY ("marquee_images_id") REFERENCES "public"."marquee_images"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "themes_rels_order_idx" ON "themes_rels" USING btree ("order");
  CREATE INDEX "themes_rels_parent_idx" ON "themes_rels" USING btree ("parent_id");
  CREATE INDEX "themes_rels_path_idx" ON "themes_rels" USING btree ("path");
  CREATE INDEX "themes_rels_marquee_images_id_idx" ON "themes_rels" USING btree ("marquee_images_id");
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_main_logo_id_logos_id_fk" FOREIGN KEY ("main_logo_id") REFERENCES "public"."logos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_boxes_p1_image_id_box_images_id_fk" FOREIGN KEY ("boxes_p1_image_id") REFERENCES "public"."box_images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_boxes_p2_image_id_box_images_id_fk" FOREIGN KEY ("boxes_p2_image_id") REFERENCES "public"."box_images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_boxes_title_image_id_box_images_id_fk" FOREIGN KEY ("boxes_title_image_id") REFERENCES "public"."box_images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_customization_saved_by_id_users_id_fk" FOREIGN KEY ("customization_saved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms_rels" ADD CONSTRAINT "rooms_rels_marquee_images_fk" FOREIGN KEY ("marquee_images_id") REFERENCES "public"."marquee_images"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "themes" ADD CONSTRAINT "themes_main_logo_id_logos_id_fk" FOREIGN KEY ("main_logo_id") REFERENCES "public"."logos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "themes" ADD CONSTRAINT "themes_boxes_p1_image_id_box_images_id_fk" FOREIGN KEY ("boxes_p1_image_id") REFERENCES "public"."box_images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "themes" ADD CONSTRAINT "themes_boxes_p2_image_id_box_images_id_fk" FOREIGN KEY ("boxes_p2_image_id") REFERENCES "public"."box_images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "themes" ADD CONSTRAINT "themes_boxes_title_image_id_box_images_id_fk" FOREIGN KEY ("boxes_title_image_id") REFERENCES "public"."box_images"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "rooms_main_logo_idx" ON "rooms" USING btree ("main_logo_id");
  CREATE INDEX "rooms_boxes_boxes_p1_image_idx" ON "rooms" USING btree ("boxes_p1_image_id");
  CREATE INDEX "rooms_boxes_boxes_p2_image_idx" ON "rooms" USING btree ("boxes_p2_image_id");
  CREATE INDEX "rooms_boxes_boxes_title_image_idx" ON "rooms" USING btree ("boxes_title_image_id");
  CREATE INDEX "rooms_customization_saved_by_idx" ON "rooms" USING btree ("customization_saved_by_id");
  CREATE INDEX "rooms_rels_marquee_images_id_idx" ON "rooms_rels" USING btree ("marquee_images_id");
  CREATE INDEX "themes_main_logo_idx" ON "themes" USING btree ("main_logo_id");
  CREATE INDEX "themes_boxes_boxes_p1_image_idx" ON "themes" USING btree ("boxes_p1_image_id");
  CREATE INDEX "themes_boxes_boxes_p2_image_idx" ON "themes" USING btree ("boxes_p2_image_id");
  CREATE INDEX "themes_boxes_boxes_title_image_idx" ON "themes" USING btree ("boxes_title_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "themes_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "themes_rels" CASCADE;
  ALTER TABLE "rooms" DROP CONSTRAINT "rooms_main_logo_id_logos_id_fk";
  
  ALTER TABLE "rooms" DROP CONSTRAINT "rooms_boxes_p1_image_id_box_images_id_fk";
  
  ALTER TABLE "rooms" DROP CONSTRAINT "rooms_boxes_p2_image_id_box_images_id_fk";
  
  ALTER TABLE "rooms" DROP CONSTRAINT "rooms_boxes_title_image_id_box_images_id_fk";
  
  ALTER TABLE "rooms" DROP CONSTRAINT "rooms_customization_saved_by_id_users_id_fk";
  
  ALTER TABLE "rooms_rels" DROP CONSTRAINT "rooms_rels_marquee_images_fk";
  
  ALTER TABLE "themes" DROP CONSTRAINT "themes_main_logo_id_logos_id_fk";
  
  ALTER TABLE "themes" DROP CONSTRAINT "themes_boxes_p1_image_id_box_images_id_fk";
  
  ALTER TABLE "themes" DROP CONSTRAINT "themes_boxes_p2_image_id_box_images_id_fk";
  
  ALTER TABLE "themes" DROP CONSTRAINT "themes_boxes_title_image_id_box_images_id_fk";
  
  DROP INDEX "rooms_main_logo_idx";
  DROP INDEX "rooms_boxes_boxes_p1_image_idx";
  DROP INDEX "rooms_boxes_boxes_p2_image_idx";
  DROP INDEX "rooms_boxes_boxes_title_image_idx";
  DROP INDEX "rooms_customization_saved_by_idx";
  DROP INDEX "rooms_rels_marquee_images_id_idx";
  DROP INDEX "themes_main_logo_idx";
  DROP INDEX "themes_boxes_boxes_p1_image_idx";
  DROP INDEX "themes_boxes_boxes_p2_image_idx";
  DROP INDEX "themes_boxes_boxes_title_image_idx";
  ALTER TABLE "rooms" DROP COLUMN "main_logo_id";
  ALTER TABLE "rooms" DROP COLUMN "boxes_style";
  ALTER TABLE "rooms" DROP COLUMN "boxes_p1_image_id";
  ALTER TABLE "rooms" DROP COLUMN "boxes_p2_image_id";
  ALTER TABLE "rooms" DROP COLUMN "boxes_title_image_id";
  ALTER TABLE "rooms" DROP COLUMN "room_settings_resolution";
  ALTER TABLE "rooms" DROP COLUMN "customization_saved_by_id";
  ALTER TABLE "rooms" DROP COLUMN "customization_saved_at";
  ALTER TABLE "rooms_rels" DROP COLUMN "marquee_images_id";
  ALTER TABLE "themes" DROP COLUMN "main_logo_id";
  ALTER TABLE "themes" DROP COLUMN "boxes_style";
  ALTER TABLE "themes" DROP COLUMN "boxes_p1_image_id";
  ALTER TABLE "themes" DROP COLUMN "boxes_p2_image_id";
  ALTER TABLE "themes" DROP COLUMN "boxes_title_image_id";
  DROP TYPE "public"."enum_rooms_boxes_style";
  DROP TYPE "public"."enum_rooms_room_settings_resolution";
  DROP TYPE "public"."enum_themes_boxes_style";`)
}
