import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_dane_firmy_godziny_od_dnia" AS ENUM('pn', 'wt', 'sr', 'cz', 'pt', 'so', 'nd');
  CREATE TYPE "public"."enum_dane_firmy_godziny_do_dnia" AS ENUM('pn', 'wt', 'sr', 'cz', 'pt', 'so', 'nd');
  CREATE TABLE "dane_firmy_godziny" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"od_dnia" "enum_dane_firmy_godziny_od_dnia" NOT NULL,
  	"do_dnia" "enum_dane_firmy_godziny_do_dnia" NOT NULL,
  	"otwarcie" varchar NOT NULL,
  	"zamkniecie" varchar NOT NULL
  );
  
  CREATE TABLE "dane_firmy" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"telefon" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"adres_ulica" varchar NOT NULL,
  	"adres_ulica_krotko" varchar NOT NULL,
  	"adres_kod_pocztowy" varchar NOT NULL,
  	"adres_miasto" varchar NOT NULL,
  	"social_facebook" varchar,
  	"social_instagram" varchar,
  	"social_tiktok" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "dane_firmy_godziny" ADD CONSTRAINT "dane_firmy_godziny_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."dane_firmy"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "dane_firmy_godziny_order_idx" ON "dane_firmy_godziny" USING btree ("_order");
  CREATE INDEX "dane_firmy_godziny_parent_id_idx" ON "dane_firmy_godziny" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "dane_firmy_godziny" CASCADE;
  DROP TABLE "dane_firmy" CASCADE;
  DROP TYPE "public"."enum_dane_firmy_godziny_od_dnia";
  DROP TYPE "public"."enum_dane_firmy_godziny_do_dnia";`)
}
