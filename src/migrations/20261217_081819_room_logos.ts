import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rooms" ADD COLUMN "live_scoreboard_logo_id" integer;
  ALTER TABLE "rooms_rels" ADD COLUMN "logos_id" integer;
  ALTER TABLE "rooms" ADD CONSTRAINT "rooms_live_scoreboard_logo_id_logos_id_fk" FOREIGN KEY ("live_scoreboard_logo_id") REFERENCES "public"."logos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "rooms_rels" ADD CONSTRAINT "rooms_rels_logos_fk" FOREIGN KEY ("logos_id") REFERENCES "public"."logos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "rooms_live_scoreboard_live_scoreboard_logo_idx" ON "rooms" USING btree ("live_scoreboard_logo_id");
  CREATE INDEX "rooms_rels_logos_id_idx" ON "rooms_rels" USING btree ("logos_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rooms" DROP CONSTRAINT "rooms_live_scoreboard_logo_id_logos_id_fk";
  
  ALTER TABLE "rooms_rels" DROP CONSTRAINT "rooms_rels_logos_fk";
  
  DROP INDEX "rooms_live_scoreboard_live_scoreboard_logo_idx";
  DROP INDEX "rooms_rels_logos_id_idx";
  ALTER TABLE "rooms" DROP COLUMN "live_scoreboard_logo_id";
  ALTER TABLE "rooms_rels" DROP COLUMN "logos_id";`)
}
