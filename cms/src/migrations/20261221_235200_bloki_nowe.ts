import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_strona_glowna_blocks_kafelki_kafelki_link_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum_strona_glowna_blocks_kafelki_kafelki_link_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum_strona_glowna_blocks_kafelki_kafelki_rozmiar" AS ENUM('zwykly', 'szeroki', 'wysoki');
  CREATE TYPE "public"."enum_strona_glowna_blocks_kafelki_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_kafelki_uklad" AS ENUM('kolumny-2', 'kolumny-3', 'kolumny-4', 'mozaika');
  CREATE TYPE "public"."enum_zdjecie_tekst_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_zdjecie_tekst_strona" AS ENUM('lewo', 'prawo');
  CREATE TYPE "public"."enum_zdjecie_tekst_przycisk_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum_zdjecie_tekst_przycisk_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum_strona_glowna_blocks_baner_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_baner_przycisk_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum_strona_glowna_blocks_baner_przycisk_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_kafelki_kafelki_link_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_kafelki_kafelki_link_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_kafelki_kafelki_rozmiar" AS ENUM('zwykly', 'szeroki', 'wysoki');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_kafelki_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_kafelki_uklad" AS ENUM('kolumny-2', 'kolumny-3', 'kolumny-4', 'mozaika');
  CREATE TYPE "public"."enum__zdjecie_tekst_v_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__zdjecie_tekst_v_strona" AS ENUM('lewo', 'prawo');
  CREATE TYPE "public"."enum__zdjecie_tekst_v_przycisk_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum__zdjecie_tekst_v_przycisk_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_baner_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_baner_przycisk_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_baner_przycisk_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TABLE "strona_glowna_blocks_kafelki_kafelki" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"zdjecie_id" integer,
  	"tytul" varchar,
  	"tekst" varchar,
  	"link_rodzaj" "enum_strona_glowna_blocks_kafelki_kafelki_link_rodzaj" DEFAULT 'brak',
  	"link_sciezka" "enum_strona_glowna_blocks_kafelki_kafelki_link_sciezka",
  	"link_oferta_id" integer,
  	"link_url" varchar,
  	"rozmiar" "enum_strona_glowna_blocks_kafelki_kafelki_rozmiar" DEFAULT 'zwykly'
  );
  
  CREATE TABLE "strona_glowna_blocks_kafelki" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_kafelki_tlo" DEFAULT 'ciemne',
  	"tytul" varchar,
  	"uklad" "enum_strona_glowna_blocks_kafelki_uklad" DEFAULT 'kolumny-3',
  	"block_name" varchar
  );
  
  CREATE TABLE "zdjecie_tekst_akapity" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tekst" varchar
  );
  
  CREATE TABLE "zdjecie_tekst" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_zdjecie_tekst_tlo" DEFAULT 'ciemne',
  	"zdjecie_id" integer,
  	"strona" "enum_zdjecie_tekst_strona" DEFAULT 'lewo',
  	"tytul" varchar,
  	"przycisk_rodzaj" "enum_zdjecie_tekst_przycisk_rodzaj" DEFAULT 'brak',
  	"przycisk_sciezka" "enum_zdjecie_tekst_przycisk_sciezka",
  	"przycisk_oferta_id" integer,
  	"przycisk_url" varchar,
  	"przycisk_etykieta" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_baner" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_baner_tlo" DEFAULT 'czarne',
  	"zdjecie_id" integer,
  	"haslo" varchar,
  	"opis" varchar,
  	"przycisk_rodzaj" "enum_strona_glowna_blocks_baner_przycisk_rodzaj" DEFAULT 'brak',
  	"przycisk_sciezka" "enum_strona_glowna_blocks_baner_przycisk_sciezka",
  	"przycisk_oferta_id" integer,
  	"przycisk_url" varchar,
  	"przycisk_etykieta" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_kafelki_kafelki" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"zdjecie_id" integer,
  	"tytul" varchar,
  	"tekst" varchar,
  	"link_rodzaj" "enum__strona_glowna_v_blocks_kafelki_kafelki_link_rodzaj" DEFAULT 'brak',
  	"link_sciezka" "enum__strona_glowna_v_blocks_kafelki_kafelki_link_sciezka",
  	"link_oferta_id" integer,
  	"link_url" varchar,
  	"rozmiar" "enum__strona_glowna_v_blocks_kafelki_kafelki_rozmiar" DEFAULT 'zwykly',
  	"_uuid" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_kafelki" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_kafelki_tlo" DEFAULT 'ciemne',
  	"tytul" varchar,
  	"uklad" "enum__strona_glowna_v_blocks_kafelki_uklad" DEFAULT 'kolumny-3',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_zdjecie_tekst_v_akapity" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_zdjecie_tekst_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__zdjecie_tekst_v_tlo" DEFAULT 'ciemne',
  	"zdjecie_id" integer,
  	"strona" "enum__zdjecie_tekst_v_strona" DEFAULT 'lewo',
  	"tytul" varchar,
  	"przycisk_rodzaj" "enum__zdjecie_tekst_v_przycisk_rodzaj" DEFAULT 'brak',
  	"przycisk_sciezka" "enum__zdjecie_tekst_v_przycisk_sciezka",
  	"przycisk_oferta_id" integer,
  	"przycisk_url" varchar,
  	"przycisk_etykieta" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_baner" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_baner_tlo" DEFAULT 'czarne',
  	"zdjecie_id" integer,
  	"haslo" varchar,
  	"opis" varchar,
  	"przycisk_rodzaj" "enum__strona_glowna_v_blocks_baner_przycisk_rodzaj" DEFAULT 'brak',
  	"przycisk_sciezka" "enum__strona_glowna_v_blocks_baner_przycisk_sciezka",
  	"przycisk_oferta_id" integer,
  	"przycisk_url" varchar,
  	"przycisk_etykieta" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "strona_glowna_blocks_kafelki_kafelki" ADD CONSTRAINT "strona_glowna_blocks_kafelki_kafelki_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_kafelki_kafelki" ADD CONSTRAINT "strona_glowna_blocks_kafelki_kafelki_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna_blocks_kafelki"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_kafelki_kafelki" ADD CONSTRAINT "strona_glowna_blocks_kafelki_kafelki_link_oferta_id_5c54d2b5_fk" FOREIGN KEY ("link_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_kafelki" ADD CONSTRAINT "strona_glowna_blocks_kafelki_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "zdjecie_tekst_akapity" ADD CONSTRAINT "zdjecie_tekst_akapity_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."zdjecie_tekst"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "zdjecie_tekst" ADD CONSTRAINT "zdjecie_tekst_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "zdjecie_tekst" ADD CONSTRAINT "zdjecie_tekst_przycisk_oferta_id_oferty_id_fk" FOREIGN KEY ("przycisk_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "zdjecie_tekst" ADD CONSTRAINT "zdjecie_tekst_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_baner" ADD CONSTRAINT "strona_glowna_blocks_baner_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_baner" ADD CONSTRAINT "strona_glowna_blocks_baner_przycisk_oferta_id_oferty_id_fk" FOREIGN KEY ("przycisk_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_baner" ADD CONSTRAINT "strona_glowna_blocks_baner_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_kafelki_kafelki" ADD CONSTRAINT "_strona_glowna_v_blocks_kafelki_kafelki_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_kafelki_kafelki" ADD CONSTRAINT "_strona_glowna_v_blocks_kafelki_kafelki_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v_blocks_kafelki"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_kafelki_kafelki" ADD CONSTRAINT "_strona_glowna_v_blocks_kafelki_kafelki_link_oferta_5c522bbd_fk" FOREIGN KEY ("link_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_kafelki" ADD CONSTRAINT "_strona_glowna_v_blocks_kafelki_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_zdjecie_tekst_v_akapity" ADD CONSTRAINT "_zdjecie_tekst_v_akapity_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_zdjecie_tekst_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_zdjecie_tekst_v" ADD CONSTRAINT "_zdjecie_tekst_v_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_zdjecie_tekst_v" ADD CONSTRAINT "_zdjecie_tekst_v_przycisk_oferta_id_oferty_id_fk" FOREIGN KEY ("przycisk_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_zdjecie_tekst_v" ADD CONSTRAINT "_zdjecie_tekst_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_baner" ADD CONSTRAINT "_strona_glowna_v_blocks_baner_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_baner" ADD CONSTRAINT "_strona_glowna_v_blocks_baner_przycisk_oferta_id_oferty_id_fk" FOREIGN KEY ("przycisk_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_baner" ADD CONSTRAINT "_strona_glowna_v_blocks_baner_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "strona_glowna_blocks_kafelki_kafelki_order_idx" ON "strona_glowna_blocks_kafelki_kafelki" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_kafelki_kafelki_parent_id_idx" ON "strona_glowna_blocks_kafelki_kafelki" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_kafelki_kafelki_zdjecie_idx" ON "strona_glowna_blocks_kafelki_kafelki" USING btree ("zdjecie_id");
  CREATE INDEX "strona_glowna_blocks_kafelki_kafelki_link_link_oferta_idx" ON "strona_glowna_blocks_kafelki_kafelki" USING btree ("link_oferta_id");
  CREATE INDEX "strona_glowna_blocks_kafelki_order_idx" ON "strona_glowna_blocks_kafelki" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_kafelki_parent_id_idx" ON "strona_glowna_blocks_kafelki" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_kafelki_path_idx" ON "strona_glowna_blocks_kafelki" USING btree ("_path");
  CREATE INDEX "zdjecie_tekst_akapity_order_idx" ON "zdjecie_tekst_akapity" USING btree ("_order");
  CREATE INDEX "zdjecie_tekst_akapity_parent_id_idx" ON "zdjecie_tekst_akapity" USING btree ("_parent_id");
  CREATE INDEX "zdjecie_tekst_order_idx" ON "zdjecie_tekst" USING btree ("_order");
  CREATE INDEX "zdjecie_tekst_parent_id_idx" ON "zdjecie_tekst" USING btree ("_parent_id");
  CREATE INDEX "zdjecie_tekst_path_idx" ON "zdjecie_tekst" USING btree ("_path");
  CREATE INDEX "zdjecie_tekst_zdjecie_idx" ON "zdjecie_tekst" USING btree ("zdjecie_id");
  CREATE INDEX "zdjecie_tekst_przycisk_przycisk_oferta_idx" ON "zdjecie_tekst" USING btree ("przycisk_oferta_id");
  CREATE INDEX "strona_glowna_blocks_baner_order_idx" ON "strona_glowna_blocks_baner" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_baner_parent_id_idx" ON "strona_glowna_blocks_baner" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_baner_path_idx" ON "strona_glowna_blocks_baner" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_baner_zdjecie_idx" ON "strona_glowna_blocks_baner" USING btree ("zdjecie_id");
  CREATE INDEX "strona_glowna_blocks_baner_przycisk_przycisk_oferta_idx" ON "strona_glowna_blocks_baner" USING btree ("przycisk_oferta_id");
  CREATE INDEX "_strona_glowna_v_blocks_kafelki_kafelki_order_idx" ON "_strona_glowna_v_blocks_kafelki_kafelki" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_kafelki_kafelki_parent_id_idx" ON "_strona_glowna_v_blocks_kafelki_kafelki" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_kafelki_kafelki_zdjecie_idx" ON "_strona_glowna_v_blocks_kafelki_kafelki" USING btree ("zdjecie_id");
  CREATE INDEX "_strona_glowna_v_blocks_kafelki_kafelki_link_link_oferta_idx" ON "_strona_glowna_v_blocks_kafelki_kafelki" USING btree ("link_oferta_id");
  CREATE INDEX "_strona_glowna_v_blocks_kafelki_order_idx" ON "_strona_glowna_v_blocks_kafelki" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_kafelki_parent_id_idx" ON "_strona_glowna_v_blocks_kafelki" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_kafelki_path_idx" ON "_strona_glowna_v_blocks_kafelki" USING btree ("_path");
  CREATE INDEX "_zdjecie_tekst_v_akapity_order_idx" ON "_zdjecie_tekst_v_akapity" USING btree ("_order");
  CREATE INDEX "_zdjecie_tekst_v_akapity_parent_id_idx" ON "_zdjecie_tekst_v_akapity" USING btree ("_parent_id");
  CREATE INDEX "_zdjecie_tekst_v_order_idx" ON "_zdjecie_tekst_v" USING btree ("_order");
  CREATE INDEX "_zdjecie_tekst_v_parent_id_idx" ON "_zdjecie_tekst_v" USING btree ("_parent_id");
  CREATE INDEX "_zdjecie_tekst_v_path_idx" ON "_zdjecie_tekst_v" USING btree ("_path");
  CREATE INDEX "_zdjecie_tekst_v_zdjecie_idx" ON "_zdjecie_tekst_v" USING btree ("zdjecie_id");
  CREATE INDEX "_zdjecie_tekst_v_przycisk_przycisk_oferta_idx" ON "_zdjecie_tekst_v" USING btree ("przycisk_oferta_id");
  CREATE INDEX "_strona_glowna_v_blocks_baner_order_idx" ON "_strona_glowna_v_blocks_baner" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_baner_parent_id_idx" ON "_strona_glowna_v_blocks_baner" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_baner_path_idx" ON "_strona_glowna_v_blocks_baner" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_baner_zdjecie_idx" ON "_strona_glowna_v_blocks_baner" USING btree ("zdjecie_id");
  CREATE INDEX "_strona_glowna_v_blocks_baner_przycisk_przycisk_oferta_idx" ON "_strona_glowna_v_blocks_baner" USING btree ("przycisk_oferta_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "strona_glowna_blocks_kafelki_kafelki" CASCADE;
  DROP TABLE "strona_glowna_blocks_kafelki" CASCADE;
  DROP TABLE "zdjecie_tekst_akapity" CASCADE;
  DROP TABLE "zdjecie_tekst" CASCADE;
  DROP TABLE "strona_glowna_blocks_baner" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_kafelki_kafelki" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_kafelki" CASCADE;
  DROP TABLE "_zdjecie_tekst_v_akapity" CASCADE;
  DROP TABLE "_zdjecie_tekst_v" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_baner" CASCADE;
  DROP TYPE "public"."enum_strona_glowna_blocks_kafelki_kafelki_link_rodzaj";
  DROP TYPE "public"."enum_strona_glowna_blocks_kafelki_kafelki_link_sciezka";
  DROP TYPE "public"."enum_strona_glowna_blocks_kafelki_kafelki_rozmiar";
  DROP TYPE "public"."enum_strona_glowna_blocks_kafelki_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_kafelki_uklad";
  DROP TYPE "public"."enum_zdjecie_tekst_tlo";
  DROP TYPE "public"."enum_zdjecie_tekst_strona";
  DROP TYPE "public"."enum_zdjecie_tekst_przycisk_rodzaj";
  DROP TYPE "public"."enum_zdjecie_tekst_przycisk_sciezka";
  DROP TYPE "public"."enum_strona_glowna_blocks_baner_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_baner_przycisk_rodzaj";
  DROP TYPE "public"."enum_strona_glowna_blocks_baner_przycisk_sciezka";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_kafelki_kafelki_link_rodzaj";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_kafelki_kafelki_link_sciezka";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_kafelki_kafelki_rozmiar";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_kafelki_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_kafelki_uklad";
  DROP TYPE "public"."enum__zdjecie_tekst_v_tlo";
  DROP TYPE "public"."enum__zdjecie_tekst_v_strona";
  DROP TYPE "public"."enum__zdjecie_tekst_v_przycisk_rodzaj";
  DROP TYPE "public"."enum__zdjecie_tekst_v_przycisk_sciezka";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_baner_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_baner_przycisk_rodzaj";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_baner_przycisk_sciezka";`)
}
