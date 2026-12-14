import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "rooms_room_settings_title_presets" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "rooms_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"games_id" integer
  );
  
  ALTER TABLE "rooms" ADD COLUMN "live_scoreboard_title" varchar DEFAULT '';
  ALTER TABLE "rooms" ADD COLUMN "live_scoreboard_saved_by_id" integer;
  ALTER TABLE "rooms" ADD COLUMN "live_scoreboard_saved_at" timestamp(3) with time zone;
  ALTER TABLE "rooms_room_settings_title_presets" ADD CONSTRAINT "rooms_room_settings_title_presets_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rooms_rels" ADD CONSTRAINT "rooms_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rooms_rels" ADD CONSTRAINT "rooms_rels_games_fk" FOREIGN KEY ("games_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "rooms_room_settings_title_presets_order_idx" ON "rooms_room_settings_title_presets" USING btree ("_order");
  CREATE INDEX "rooms_room_settings_title_presets_parent_id_idx" ON "rooms_room_settings_title_presets" USING btree ("_parent_id");
  CREATE INDEX "rooms_rels_order_idx" ON "rooms_rels" USING btree ("order");
  CREATE INDEX "rooms_rels_parent_idx" ON "rooms_rels" USING btree ("parent_id");
  CREATE INDEX "rooms_rels_path_idx" ON "rooms_rels" USING btree ("path");
  CREATE INDEX "rooms_rels_games_id_idx" ON "rooms_rels" USING btree ("games_id");
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_live_scoreboard_saved_by_id_users_id_fk" FOREIGN KEY ("live_scoreboard_saved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "rooms_live_scoreboard_live_scoreboard_saved_by_idx" ON "rooms" USING btree ("live_scoreboard_saved_by_id");`)

  // Rooms that already exist get what createRoom now gives a new room:
  // every game, and the default title presets. The list is copied here, not
  // imported, so a later change to DEFAULT_TITLE_PRESETS can't rewrite what
  // this migration did.
  await db.execute(sql`
  INSERT INTO "rooms_rels" ("order", "parent_id", "path", "games_id")
  SELECT row_number() OVER (PARTITION BY r.id ORDER BY g.created_at, g.id), r.id, 'roomSettings.games', g.id
  FROM "rooms" r CROSS JOIN "games" g;

  INSERT INTO "rooms_room_settings_title_presets" ("_order", "_parent_id", "id", "text")
  SELECT p.ord, r.id, substr(md5(random()::text || r.id || p.ord), 1, 24), p.text
  FROM "rooms" r CROSS JOIN (VALUES
    (1, 'KRK FGC Exhibitions'),
    (2, 'KRK FGC SF6 Swiss'),
    (3, 'KRK FGC UNI2 Swiss'),
    (4, 'KRK FGC T8 Swiss'),
    (5, 'KRK FGC GGAC+R Swiss'),
    (6, 'KRK FGC BBCF Swiss'),
    (7, 'KRK FGC GBVSR Swiss')
  ) AS p(ord, text);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rooms_room_settings_title_presets" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "rooms_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "rooms_room_settings_title_presets" CASCADE;
  DROP TABLE "rooms_rels" CASCADE;
  ALTER TABLE "rooms" DROP CONSTRAINT "rooms_live_scoreboard_saved_by_id_users_id_fk";
  
  DROP INDEX "rooms_live_scoreboard_live_scoreboard_saved_by_idx";
  ALTER TABLE "rooms" DROP COLUMN "live_scoreboard_title";
  ALTER TABLE "rooms" DROP COLUMN "live_scoreboard_saved_by_id";
  ALTER TABLE "rooms" DROP COLUMN "live_scoreboard_saved_at";`)
}
