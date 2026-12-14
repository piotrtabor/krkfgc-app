import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rooms_live_break_message_type" AS ENUM('default', 'custom', 'timer');
  CREATE TABLE "rooms_tips" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "themes_tips" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  ALTER TABLE "rooms" ADD COLUMN "colors_break_gradient_top" varchar;
  ALTER TABLE "rooms" ADD COLUMN "colors_break_gradient_bottom" varchar;
  ALTER TABLE "rooms" ADD COLUMN "overlay_texts_default_message" varchar DEFAULT 'Zaraz wracamy!' NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "overlay_texts_timer_prefix" varchar DEFAULT 'Stream rozpocznie się za' NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "overlay_texts_tips_heading" varchar DEFAULT 'Czy wiesz, że...' NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "overlay_texts_footer" varchar DEFAULT 'krkfgc.pl' NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "live_break_show_message" boolean DEFAULT true NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "live_break_message_type" "enum_rooms_live_break_message_type" DEFAULT 'default' NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "live_break_custom_above" varchar DEFAULT '';
  ALTER TABLE "rooms" ADD COLUMN "live_break_custom_text" varchar DEFAULT '';
  ALTER TABLE "rooms" ADD COLUMN "live_break_timer_target" timestamp(3) with time zone;
  ALTER TABLE "rooms" ADD COLUMN "live_break_show_tips" boolean DEFAULT true NOT NULL;
  ALTER TABLE "rooms" ADD COLUMN "live_break_saved_by_id" integer;
  ALTER TABLE "rooms" ADD COLUMN "live_break_saved_at" timestamp(3) with time zone;
  ALTER TABLE "themes" ADD COLUMN "colors_break_gradient_top" varchar;
  ALTER TABLE "themes" ADD COLUMN "colors_break_gradient_bottom" varchar;
  ALTER TABLE "themes" ADD COLUMN "overlay_texts_default_message" varchar DEFAULT 'Zaraz wracamy!' NOT NULL;
  ALTER TABLE "themes" ADD COLUMN "overlay_texts_timer_prefix" varchar DEFAULT 'Stream rozpocznie się za' NOT NULL;
  ALTER TABLE "themes" ADD COLUMN "overlay_texts_tips_heading" varchar DEFAULT 'Czy wiesz, że...' NOT NULL;
  ALTER TABLE "themes" ADD COLUMN "overlay_texts_footer" varchar DEFAULT 'krkfgc.pl' NOT NULL;
  ALTER TABLE "rooms_tips" ADD CONSTRAINT "rooms_tips_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "themes_tips" ADD CONSTRAINT "themes_tips_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."themes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "rooms_tips_order_idx" ON "rooms_tips" USING btree ("_order");
  CREATE INDEX "rooms_tips_parent_id_idx" ON "rooms_tips" USING btree ("_parent_id");
  CREATE INDEX "themes_tips_order_idx" ON "themes_tips" USING btree ("_order");
  CREATE INDEX "themes_tips_parent_id_idx" ON "themes_tips" USING btree ("_parent_id");
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_live_break_saved_by_id_users_id_fk" FOREIGN KEY ("live_break_saved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "rooms_live_break_live_break_saved_by_idx" ON "rooms" USING btree ("live_break_saved_by_id");`)
  // Existing themes get the old app's break gradients (the krashout theme
  // its own, any other the bijatyki one), and existing rooms copy their
  // theme's. The colors are written here, not read from the seed, so a later
  // seed change can't rewrite what this migration did. Existing themes get
  // no tips: the startup seed fills only an empty library (issue 15).
  await db.execute(sql`
  UPDATE "themes" SET
    "colors_break_gradient_top" = CASE WHEN "name" = 'krashout' THEN '#9bf377' ELSE '#c10007' END,
    "colors_break_gradient_bottom" = CASE WHEN "name" = 'krashout' THEN '#8d50fb' ELSE '#0084d1' END;
  UPDATE "rooms" r SET
    "colors_break_gradient_top" = COALESCE(t."colors_break_gradient_top", '#c10007'),
    "colors_break_gradient_bottom" = COALESCE(t."colors_break_gradient_bottom", '#0084d1')
  FROM "rooms" r2 LEFT JOIN "themes" t ON t."name" = r2."theme_name"
  WHERE r2."id" = r."id";
  ALTER TABLE "themes" ALTER COLUMN "colors_break_gradient_top" SET NOT NULL;
  ALTER TABLE "themes" ALTER COLUMN "colors_break_gradient_bottom" SET NOT NULL;
  ALTER TABLE "rooms" ALTER COLUMN "colors_break_gradient_top" SET NOT NULL;
  ALTER TABLE "rooms" ALTER COLUMN "colors_break_gradient_bottom" SET NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rooms_tips" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "themes_tips" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "rooms_tips" CASCADE;
  DROP TABLE "themes_tips" CASCADE;
  ALTER TABLE "rooms" DROP CONSTRAINT "rooms_live_break_saved_by_id_users_id_fk";
  
  DROP INDEX "rooms_live_break_live_break_saved_by_idx";
  ALTER TABLE "rooms" DROP COLUMN "colors_break_gradient_top";
  ALTER TABLE "rooms" DROP COLUMN "colors_break_gradient_bottom";
  ALTER TABLE "rooms" DROP COLUMN "overlay_texts_default_message";
  ALTER TABLE "rooms" DROP COLUMN "overlay_texts_timer_prefix";
  ALTER TABLE "rooms" DROP COLUMN "overlay_texts_tips_heading";
  ALTER TABLE "rooms" DROP COLUMN "overlay_texts_footer";
  ALTER TABLE "rooms" DROP COLUMN "live_break_show_message";
  ALTER TABLE "rooms" DROP COLUMN "live_break_message_type";
  ALTER TABLE "rooms" DROP COLUMN "live_break_custom_above";
  ALTER TABLE "rooms" DROP COLUMN "live_break_custom_text";
  ALTER TABLE "rooms" DROP COLUMN "live_break_timer_target";
  ALTER TABLE "rooms" DROP COLUMN "live_break_show_tips";
  ALTER TABLE "rooms" DROP COLUMN "live_break_saved_by_id";
  ALTER TABLE "rooms" DROP COLUMN "live_break_saved_at";
  ALTER TABLE "themes" DROP COLUMN "colors_break_gradient_top";
  ALTER TABLE "themes" DROP COLUMN "colors_break_gradient_bottom";
  ALTER TABLE "themes" DROP COLUMN "overlay_texts_default_message";
  ALTER TABLE "themes" DROP COLUMN "overlay_texts_timer_prefix";
  ALTER TABLE "themes" DROP COLUMN "overlay_texts_tips_heading";
  ALTER TABLE "themes" DROP COLUMN "overlay_texts_footer";
  DROP TYPE "public"."enum_rooms_live_break_message_type";`)
}
