import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_o_nas_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__o_nas_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_voucher_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__voucher_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_sklep_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__sklep_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "o_nas_akapity" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tekst" varchar
  );
  
  CREATE TABLE "o_nas_filary" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"tekst" varchar
  );
  
  CREATE TABLE "o_nas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"zdjecie_naglowka_id" integer,
  	"tytul" varchar,
  	"wstep" varchar,
  	"zdjecie_id" integer,
  	"_status" "enum_o_nas_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_o_nas_v_version_akapity" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_o_nas_v_version_filary" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_o_nas_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_zdjecie_naglowka_id" integer,
  	"version_tytul" varchar,
  	"version_wstep" varchar,
  	"version_zdjecie_id" integer,
  	"version__status" "enum__o_nas_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "voucher_punkty" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tekst" varchar
  );
  
  CREATE TABLE "voucher" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"wstep" varchar,
  	"znaczek" varchar,
  	"okladka_id" integer,
  	"naglowek" varchar,
  	"tekst" varchar,
  	"uwaga" varchar,
  	"wnetrze_id" integer,
  	"podpis_wnetrza" varchar,
  	"zacheta_sklepu" varchar,
  	"wiadomosc" varchar,
  	"tytul_na_stronie_glownej" varchar,
  	"_status" "enum_voucher_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_voucher_v_version_punkty" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_voucher_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_tytul" varchar,
  	"version_wstep" varchar,
  	"version_znaczek" varchar,
  	"version_okladka_id" integer,
  	"version_naglowek" varchar,
  	"version_tekst" varchar,
  	"version_uwaga" varchar,
  	"version_wnetrze_id" integer,
  	"version_podpis_wnetrza" varchar,
  	"version_zacheta_sklepu" varchar,
  	"version_wiadomosc" varchar,
  	"version_tytul_na_stronie_glownej" varchar,
  	"version__status" "enum__voucher_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "sklep_kategorie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nazwa" varchar,
  	"tekst" varchar
  );
  
  CREATE TABLE "sklep_dodatki" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tekst" varchar
  );
  
  CREATE TABLE "sklep" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"wstep" varchar,
  	"haslo" varchar,
  	"uwaga" varchar,
  	"_status" "enum_sklep_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_sklep_v_version_kategorie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nazwa" varchar,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sklep_v_version_dodatki" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sklep_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_tytul" varchar,
  	"version_wstep" varchar,
  	"version_haslo" varchar,
  	"version_uwaga" varchar,
  	"version__status" "enum__sklep_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "o_nas_akapity" ADD CONSTRAINT "o_nas_akapity_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."o_nas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "o_nas_filary" ADD CONSTRAINT "o_nas_filary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."o_nas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "o_nas" ADD CONSTRAINT "o_nas_zdjecie_naglowka_id_media_id_fk" FOREIGN KEY ("zdjecie_naglowka_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "o_nas" ADD CONSTRAINT "o_nas_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_o_nas_v_version_akapity" ADD CONSTRAINT "_o_nas_v_version_akapity_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_o_nas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_o_nas_v_version_filary" ADD CONSTRAINT "_o_nas_v_version_filary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_o_nas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_o_nas_v" ADD CONSTRAINT "_o_nas_v_version_zdjecie_naglowka_id_media_id_fk" FOREIGN KEY ("version_zdjecie_naglowka_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_o_nas_v" ADD CONSTRAINT "_o_nas_v_version_zdjecie_id_media_id_fk" FOREIGN KEY ("version_zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "voucher_punkty" ADD CONSTRAINT "voucher_punkty_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."voucher"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "voucher" ADD CONSTRAINT "voucher_okladka_id_media_id_fk" FOREIGN KEY ("okladka_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "voucher" ADD CONSTRAINT "voucher_wnetrze_id_media_id_fk" FOREIGN KEY ("wnetrze_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_voucher_v_version_punkty" ADD CONSTRAINT "_voucher_v_version_punkty_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_voucher_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_voucher_v" ADD CONSTRAINT "_voucher_v_version_okladka_id_media_id_fk" FOREIGN KEY ("version_okladka_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_voucher_v" ADD CONSTRAINT "_voucher_v_version_wnetrze_id_media_id_fk" FOREIGN KEY ("version_wnetrze_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sklep_kategorie" ADD CONSTRAINT "sklep_kategorie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sklep"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sklep_dodatki" ADD CONSTRAINT "sklep_dodatki_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sklep"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sklep_v_version_kategorie" ADD CONSTRAINT "_sklep_v_version_kategorie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sklep_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sklep_v_version_dodatki" ADD CONSTRAINT "_sklep_v_version_dodatki_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sklep_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "o_nas_akapity_order_idx" ON "o_nas_akapity" USING btree ("_order");
  CREATE INDEX "o_nas_akapity_parent_id_idx" ON "o_nas_akapity" USING btree ("_parent_id");
  CREATE INDEX "o_nas_filary_order_idx" ON "o_nas_filary" USING btree ("_order");
  CREATE INDEX "o_nas_filary_parent_id_idx" ON "o_nas_filary" USING btree ("_parent_id");
  CREATE INDEX "o_nas_zdjecie_naglowka_idx" ON "o_nas" USING btree ("zdjecie_naglowka_id");
  CREATE INDEX "o_nas_zdjecie_idx" ON "o_nas" USING btree ("zdjecie_id");
  CREATE INDEX "o_nas__status_idx" ON "o_nas" USING btree ("_status");
  CREATE INDEX "_o_nas_v_version_akapity_order_idx" ON "_o_nas_v_version_akapity" USING btree ("_order");
  CREATE INDEX "_o_nas_v_version_akapity_parent_id_idx" ON "_o_nas_v_version_akapity" USING btree ("_parent_id");
  CREATE INDEX "_o_nas_v_version_filary_order_idx" ON "_o_nas_v_version_filary" USING btree ("_order");
  CREATE INDEX "_o_nas_v_version_filary_parent_id_idx" ON "_o_nas_v_version_filary" USING btree ("_parent_id");
  CREATE INDEX "_o_nas_v_version_version_zdjecie_naglowka_idx" ON "_o_nas_v" USING btree ("version_zdjecie_naglowka_id");
  CREATE INDEX "_o_nas_v_version_version_zdjecie_idx" ON "_o_nas_v" USING btree ("version_zdjecie_id");
  CREATE INDEX "_o_nas_v_version_version__status_idx" ON "_o_nas_v" USING btree ("version__status");
  CREATE INDEX "_o_nas_v_created_at_idx" ON "_o_nas_v" USING btree ("created_at");
  CREATE INDEX "_o_nas_v_updated_at_idx" ON "_o_nas_v" USING btree ("updated_at");
  CREATE INDEX "_o_nas_v_latest_idx" ON "_o_nas_v" USING btree ("latest");
  CREATE INDEX "voucher_punkty_order_idx" ON "voucher_punkty" USING btree ("_order");
  CREATE INDEX "voucher_punkty_parent_id_idx" ON "voucher_punkty" USING btree ("_parent_id");
  CREATE INDEX "voucher_okladka_idx" ON "voucher" USING btree ("okladka_id");
  CREATE INDEX "voucher_wnetrze_idx" ON "voucher" USING btree ("wnetrze_id");
  CREATE INDEX "voucher__status_idx" ON "voucher" USING btree ("_status");
  CREATE INDEX "_voucher_v_version_punkty_order_idx" ON "_voucher_v_version_punkty" USING btree ("_order");
  CREATE INDEX "_voucher_v_version_punkty_parent_id_idx" ON "_voucher_v_version_punkty" USING btree ("_parent_id");
  CREATE INDEX "_voucher_v_version_version_okladka_idx" ON "_voucher_v" USING btree ("version_okladka_id");
  CREATE INDEX "_voucher_v_version_version_wnetrze_idx" ON "_voucher_v" USING btree ("version_wnetrze_id");
  CREATE INDEX "_voucher_v_version_version__status_idx" ON "_voucher_v" USING btree ("version__status");
  CREATE INDEX "_voucher_v_created_at_idx" ON "_voucher_v" USING btree ("created_at");
  CREATE INDEX "_voucher_v_updated_at_idx" ON "_voucher_v" USING btree ("updated_at");
  CREATE INDEX "_voucher_v_latest_idx" ON "_voucher_v" USING btree ("latest");
  CREATE INDEX "sklep_kategorie_order_idx" ON "sklep_kategorie" USING btree ("_order");
  CREATE INDEX "sklep_kategorie_parent_id_idx" ON "sklep_kategorie" USING btree ("_parent_id");
  CREATE INDEX "sklep_dodatki_order_idx" ON "sklep_dodatki" USING btree ("_order");
  CREATE INDEX "sklep_dodatki_parent_id_idx" ON "sklep_dodatki" USING btree ("_parent_id");
  CREATE INDEX "sklep__status_idx" ON "sklep" USING btree ("_status");
  CREATE INDEX "_sklep_v_version_kategorie_order_idx" ON "_sklep_v_version_kategorie" USING btree ("_order");
  CREATE INDEX "_sklep_v_version_kategorie_parent_id_idx" ON "_sklep_v_version_kategorie" USING btree ("_parent_id");
  CREATE INDEX "_sklep_v_version_dodatki_order_idx" ON "_sklep_v_version_dodatki" USING btree ("_order");
  CREATE INDEX "_sklep_v_version_dodatki_parent_id_idx" ON "_sklep_v_version_dodatki" USING btree ("_parent_id");
  CREATE INDEX "_sklep_v_version_version__status_idx" ON "_sklep_v" USING btree ("version__status");
  CREATE INDEX "_sklep_v_created_at_idx" ON "_sklep_v" USING btree ("created_at");
  CREATE INDEX "_sklep_v_updated_at_idx" ON "_sklep_v" USING btree ("updated_at");
  CREATE INDEX "_sklep_v_latest_idx" ON "_sklep_v" USING btree ("latest");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "o_nas_akapity" CASCADE;
  DROP TABLE "o_nas_filary" CASCADE;
  DROP TABLE "o_nas" CASCADE;
  DROP TABLE "_o_nas_v_version_akapity" CASCADE;
  DROP TABLE "_o_nas_v_version_filary" CASCADE;
  DROP TABLE "_o_nas_v" CASCADE;
  DROP TABLE "voucher_punkty" CASCADE;
  DROP TABLE "voucher" CASCADE;
  DROP TABLE "_voucher_v_version_punkty" CASCADE;
  DROP TABLE "_voucher_v" CASCADE;
  DROP TABLE "sklep_kategorie" CASCADE;
  DROP TABLE "sklep_dodatki" CASCADE;
  DROP TABLE "sklep" CASCADE;
  DROP TABLE "_sklep_v_version_kategorie" CASCADE;
  DROP TABLE "_sklep_v_version_dodatki" CASCADE;
  DROP TABLE "_sklep_v" CASCADE;
  DROP TYPE "public"."enum_o_nas_status";
  DROP TYPE "public"."enum__o_nas_v_version_status";
  DROP TYPE "public"."enum_voucher_status";
  DROP TYPE "public"."enum__voucher_v_version_status";
  DROP TYPE "public"."enum_sklep_status";
  DROP TYPE "public"."enum__sklep_v_version_status";`)
}
