import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_uzytkownicy_rola" AS ENUM('wlasciciel', 'redaktor', 'strona');
  CREATE TYPE "public"."enum_oferty_cena_rodzaj" AS ENUM('brak', 'procent', 'kwota', 'bylo-jest');
  CREATE TYPE "public"."enum_oferty_usluga" AS ENUM('pakiety', 'czyszczenie-wnetrza', 'mycie-detailingowe', 'korekta-lakieru', 'powloki-ceramiczne', 'folie-ppf');
  CREATE TYPE "public"."enum_oferty_przycisk_rodzaj" AS ENUM('telefon', 'formularz', 'sklep', 'link');
  CREATE TYPE "public"."enum_oferty_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__oferty_v_version_cena_rodzaj" AS ENUM('brak', 'procent', 'kwota', 'bylo-jest');
  CREATE TYPE "public"."enum__oferty_v_version_usluga" AS ENUM('pakiety', 'czyszczenie-wnetrza', 'mycie-detailingowe', 'korekta-lakieru', 'powloki-ceramiczne', 'folie-ppf');
  CREATE TYPE "public"."enum__oferty_v_version_przycisk_rodzaj" AS ENUM('telefon', 'formularz', 'sklep', 'link');
  CREATE TYPE "public"."enum__oferty_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_paski_strony" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum_paski_link_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum_paski_link_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum_paski_ikona" AS ENUM('brak', 'procent', 'prezent', 'zegar', 'telefon');
  CREATE TYPE "public"."enum_paski_kolor" AS ENUM('czerwony', 'czarny', 'bialy', 'grafit');
  CREATE TYPE "public"."enum_paski_animacja" AS ENUM('przewijanie', 'przenikanie', 'wjazd', 'pulsowanie', 'brak');
  CREATE TYPE "public"."enum_paski_tempo" AS ENUM('wolne', 'normalne', 'szybkie');
  CREATE TYPE "public"."enum_paski_gdzie" AS ENUM('wszedzie', 'wybrane');
  CREATE TYPE "public"."enum_paski_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__paski_v_version_strony" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum__paski_v_version_link_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum__paski_v_version_link_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum__paski_v_version_ikona" AS ENUM('brak', 'procent', 'prezent', 'zegar', 'telefon');
  CREATE TYPE "public"."enum__paski_v_version_kolor" AS ENUM('czerwony', 'czarny', 'bialy', 'grafit');
  CREATE TYPE "public"."enum__paski_v_version_animacja" AS ENUM('przewijanie', 'przenikanie', 'wjazd', 'pulsowanie', 'brak');
  CREATE TYPE "public"."enum__paski_v_version_tempo" AS ENUM('wolne', 'normalne', 'szybkie');
  CREATE TYPE "public"."enum__paski_v_version_gdzie" AS ENUM('wszedzie', 'wybrane');
  CREATE TYPE "public"."enum__paski_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "uzytkownicy_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "uzytkownicy" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"imie" varchar,
  	"rola" "enum_uzytkownicy_rola" DEFAULT 'redaktor' NOT NULL,
  	"totp_secret" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"enable_a_p_i_key" boolean,
  	"api_key" varchar,
  	"api_key_index" varchar,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "proby_logowania" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"ip" varchar NOT NULL,
  	"at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_w480_url" varchar,
  	"sizes_w480_width" numeric,
  	"sizes_w480_height" numeric,
  	"sizes_w480_mime_type" varchar,
  	"sizes_w480_filesize" numeric,
  	"sizes_w480_filename" varchar,
  	"sizes_w800_url" varchar,
  	"sizes_w800_width" numeric,
  	"sizes_w800_height" numeric,
  	"sizes_w800_mime_type" varchar,
  	"sizes_w800_filesize" numeric,
  	"sizes_w800_filename" varchar,
  	"sizes_w1200_url" varchar,
  	"sizes_w1200_width" numeric,
  	"sizes_w1200_height" numeric,
  	"sizes_w1200_mime_type" varchar,
  	"sizes_w1200_filesize" numeric,
  	"sizes_w1200_filename" varchar,
  	"sizes_w1600_url" varchar,
  	"sizes_w1600_width" numeric,
  	"sizes_w1600_height" numeric,
  	"sizes_w1600_mime_type" varchar,
  	"sizes_w1600_filesize" numeric,
  	"sizes_w1600_filename" varchar,
  	"sizes_w2400_url" varchar,
  	"sizes_w2400_width" numeric,
  	"sizes_w2400_height" numeric,
  	"sizes_w2400_mime_type" varchar,
  	"sizes_w2400_filesize" numeric,
  	"sizes_w2400_filename" varchar
  );
  
  CREATE TABLE "oferty" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"tytul" varchar,
  	"adres" varchar,
  	"zajawka" varchar,
  	"opis" jsonb,
  	"opis_html" varchar,
  	"zdjecie_id" integer,
  	"etykieta" varchar,
  	"cena_rodzaj" "enum_oferty_cena_rodzaj" DEFAULT 'brak',
  	"cena_procent" numeric,
  	"cena_kwota" numeric,
  	"cena_bylo" numeric,
  	"cena_jest" numeric,
  	"usluga" "enum_oferty_usluga",
  	"warunki" varchar,
  	"przycisk_rodzaj" "enum_oferty_przycisk_rodzaj",
  	"przycisk_wiadomosc" varchar,
  	"przycisk_url" varchar,
  	"przycisk_etykieta" varchar,
  	"od" timestamp(3) with time zone,
  	"do" timestamp(3) with time zone,
  	"na_glownej" boolean DEFAULT false,
  	"seo_tytul" varchar,
  	"seo_opis" varchar,
  	"seo_obrazek_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_oferty_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "oferty_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_oferty_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_tytul" varchar,
  	"version_adres" varchar,
  	"version_zajawka" varchar,
  	"version_opis" jsonb,
  	"version_opis_html" varchar,
  	"version_zdjecie_id" integer,
  	"version_etykieta" varchar,
  	"version_cena_rodzaj" "enum__oferty_v_version_cena_rodzaj" DEFAULT 'brak',
  	"version_cena_procent" numeric,
  	"version_cena_kwota" numeric,
  	"version_cena_bylo" numeric,
  	"version_cena_jest" numeric,
  	"version_usluga" "enum__oferty_v_version_usluga",
  	"version_warunki" varchar,
  	"version_przycisk_rodzaj" "enum__oferty_v_version_przycisk_rodzaj",
  	"version_przycisk_wiadomosc" varchar,
  	"version_przycisk_url" varchar,
  	"version_przycisk_etykieta" varchar,
  	"version_od" timestamp(3) with time zone,
  	"version_do" timestamp(3) with time zone,
  	"version_na_glownej" boolean DEFAULT false,
  	"version_seo_tytul" varchar,
  	"version_seo_opis" varchar,
  	"version_seo_obrazek_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__oferty_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_oferty_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "paski_strony" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_paski_strony",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "paski" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"tekst" varchar,
  	"link_rodzaj" "enum_paski_link_rodzaj" DEFAULT 'brak',
  	"link_sciezka" "enum_paski_link_sciezka",
  	"link_oferta_id" integer,
  	"link_url" varchar,
  	"ikona" "enum_paski_ikona" DEFAULT 'brak',
  	"kolor" "enum_paski_kolor" DEFAULT 'czerwony',
  	"animacja" "enum_paski_animacja" DEFAULT 'przewijanie',
  	"tempo" "enum_paski_tempo" DEFAULT 'normalne',
  	"zamykany" boolean DEFAULT true,
  	"od" timestamp(3) with time zone,
  	"do" timestamp(3) with time zone,
  	"odliczanie" boolean DEFAULT false,
  	"gdzie" "enum_paski_gdzie" DEFAULT 'wszedzie',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_paski_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_paski_v_version_strony" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__paski_v_version_strony",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_paski_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_tekst" varchar,
  	"version_link_rodzaj" "enum__paski_v_version_link_rodzaj" DEFAULT 'brak',
  	"version_link_sciezka" "enum__paski_v_version_link_sciezka",
  	"version_link_oferta_id" integer,
  	"version_link_url" varchar,
  	"version_ikona" "enum__paski_v_version_ikona" DEFAULT 'brak',
  	"version_kolor" "enum__paski_v_version_kolor" DEFAULT 'czerwony',
  	"version_animacja" "enum__paski_v_version_animacja" DEFAULT 'przewijanie',
  	"version_tempo" "enum__paski_v_version_tempo" DEFAULT 'normalne',
  	"version_zamykany" boolean DEFAULT true,
  	"version_od" timestamp(3) with time zone,
  	"version_do" timestamp(3) with time zone,
  	"version_odliczanie" boolean DEFAULT false,
  	"version_gdzie" "enum__paski_v_version_gdzie" DEFAULT 'wszedzie',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__paski_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "totp_attempts" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"attempts" numeric DEFAULT 0 NOT NULL,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"uzytkownicy_id" integer,
  	"proby_logowania_id" integer,
  	"media_id" integer,
  	"oferty_id" integer,
  	"paski_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"uzytkownicy_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "uzytkownicy_sessions" ADD CONSTRAINT "uzytkownicy_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."uzytkownicy"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "oferty" ADD CONSTRAINT "oferty_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "oferty" ADD CONSTRAINT "oferty_seo_obrazek_id_media_id_fk" FOREIGN KEY ("seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "oferty_rels" ADD CONSTRAINT "oferty_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."oferty"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "oferty_rels" ADD CONSTRAINT "oferty_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_oferty_v" ADD CONSTRAINT "_oferty_v_parent_id_oferty_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_oferty_v" ADD CONSTRAINT "_oferty_v_version_zdjecie_id_media_id_fk" FOREIGN KEY ("version_zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_oferty_v" ADD CONSTRAINT "_oferty_v_version_seo_obrazek_id_media_id_fk" FOREIGN KEY ("version_seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_oferty_v_rels" ADD CONSTRAINT "_oferty_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_oferty_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_oferty_v_rels" ADD CONSTRAINT "_oferty_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "paski_strony" ADD CONSTRAINT "paski_strony_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."paski"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "paski" ADD CONSTRAINT "paski_link_oferta_id_oferty_id_fk" FOREIGN KEY ("link_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_paski_v_version_strony" ADD CONSTRAINT "_paski_v_version_strony_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_paski_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_paski_v" ADD CONSTRAINT "_paski_v_parent_id_paski_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."paski"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_paski_v" ADD CONSTRAINT "_paski_v_version_link_oferta_id_oferty_id_fk" FOREIGN KEY ("version_link_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_uzytkownicy_fk" FOREIGN KEY ("uzytkownicy_id") REFERENCES "public"."uzytkownicy"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_proby_logowania_fk" FOREIGN KEY ("proby_logowania_id") REFERENCES "public"."proby_logowania"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_oferty_fk" FOREIGN KEY ("oferty_id") REFERENCES "public"."oferty"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_paski_fk" FOREIGN KEY ("paski_id") REFERENCES "public"."paski"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_uzytkownicy_fk" FOREIGN KEY ("uzytkownicy_id") REFERENCES "public"."uzytkownicy"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "uzytkownicy_sessions_order_idx" ON "uzytkownicy_sessions" USING btree ("_order");
  CREATE INDEX "uzytkownicy_sessions_parent_id_idx" ON "uzytkownicy_sessions" USING btree ("_parent_id");
  CREATE INDEX "uzytkownicy_updated_at_idx" ON "uzytkownicy" USING btree ("updated_at");
  CREATE INDEX "uzytkownicy_created_at_idx" ON "uzytkownicy" USING btree ("created_at");
  CREATE UNIQUE INDEX "uzytkownicy_email_idx" ON "uzytkownicy" USING btree ("email");
  CREATE INDEX "proby_logowania_ip_idx" ON "proby_logowania" USING btree ("ip");
  CREATE INDEX "proby_logowania_at_idx" ON "proby_logowania" USING btree ("at");
  CREATE INDEX "proby_logowania_updated_at_idx" ON "proby_logowania" USING btree ("updated_at");
  CREATE INDEX "proby_logowania_created_at_idx" ON "proby_logowania" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE INDEX "media_deleted_at_idx" ON "media" USING btree ("deleted_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_w480_sizes_w480_filename_idx" ON "media" USING btree ("sizes_w480_filename");
  CREATE INDEX "media_sizes_w800_sizes_w800_filename_idx" ON "media" USING btree ("sizes_w800_filename");
  CREATE INDEX "media_sizes_w1200_sizes_w1200_filename_idx" ON "media" USING btree ("sizes_w1200_filename");
  CREATE INDEX "media_sizes_w1600_sizes_w1600_filename_idx" ON "media" USING btree ("sizes_w1600_filename");
  CREATE INDEX "media_sizes_w2400_sizes_w2400_filename_idx" ON "media" USING btree ("sizes_w2400_filename");
  CREATE INDEX "oferty__order_idx" ON "oferty" USING btree ("_order");
  CREATE UNIQUE INDEX "oferty_adres_idx" ON "oferty" USING btree ("adres");
  CREATE INDEX "oferty_zdjecie_idx" ON "oferty" USING btree ("zdjecie_id");
  CREATE INDEX "oferty_seo_seo_obrazek_idx" ON "oferty" USING btree ("seo_obrazek_id");
  CREATE INDEX "oferty_updated_at_idx" ON "oferty" USING btree ("updated_at");
  CREATE INDEX "oferty_created_at_idx" ON "oferty" USING btree ("created_at");
  CREATE INDEX "oferty_deleted_at_idx" ON "oferty" USING btree ("deleted_at");
  CREATE INDEX "oferty__status_idx" ON "oferty" USING btree ("_status");
  CREATE INDEX "oferty_rels_order_idx" ON "oferty_rels" USING btree ("order");
  CREATE INDEX "oferty_rels_parent_idx" ON "oferty_rels" USING btree ("parent_id");
  CREATE INDEX "oferty_rels_path_idx" ON "oferty_rels" USING btree ("path");
  CREATE INDEX "oferty_rels_media_id_idx" ON "oferty_rels" USING btree ("media_id");
  CREATE INDEX "_oferty_v_parent_idx" ON "_oferty_v" USING btree ("parent_id");
  CREATE INDEX "_oferty_v_version_version__order_idx" ON "_oferty_v" USING btree ("version__order");
  CREATE INDEX "_oferty_v_version_version_adres_idx" ON "_oferty_v" USING btree ("version_adres");
  CREATE INDEX "_oferty_v_version_version_zdjecie_idx" ON "_oferty_v" USING btree ("version_zdjecie_id");
  CREATE INDEX "_oferty_v_version_seo_version_seo_obrazek_idx" ON "_oferty_v" USING btree ("version_seo_obrazek_id");
  CREATE INDEX "_oferty_v_version_version_updated_at_idx" ON "_oferty_v" USING btree ("version_updated_at");
  CREATE INDEX "_oferty_v_version_version_created_at_idx" ON "_oferty_v" USING btree ("version_created_at");
  CREATE INDEX "_oferty_v_version_version_deleted_at_idx" ON "_oferty_v" USING btree ("version_deleted_at");
  CREATE INDEX "_oferty_v_version_version__status_idx" ON "_oferty_v" USING btree ("version__status");
  CREATE INDEX "_oferty_v_created_at_idx" ON "_oferty_v" USING btree ("created_at");
  CREATE INDEX "_oferty_v_updated_at_idx" ON "_oferty_v" USING btree ("updated_at");
  CREATE INDEX "_oferty_v_latest_idx" ON "_oferty_v" USING btree ("latest");
  CREATE INDEX "_oferty_v_rels_order_idx" ON "_oferty_v_rels" USING btree ("order");
  CREATE INDEX "_oferty_v_rels_parent_idx" ON "_oferty_v_rels" USING btree ("parent_id");
  CREATE INDEX "_oferty_v_rels_path_idx" ON "_oferty_v_rels" USING btree ("path");
  CREATE INDEX "_oferty_v_rels_media_id_idx" ON "_oferty_v_rels" USING btree ("media_id");
  CREATE INDEX "paski_strony_order_idx" ON "paski_strony" USING btree ("order");
  CREATE INDEX "paski_strony_parent_idx" ON "paski_strony" USING btree ("parent_id");
  CREATE INDEX "paski__order_idx" ON "paski" USING btree ("_order");
  CREATE INDEX "paski_link_link_oferta_idx" ON "paski" USING btree ("link_oferta_id");
  CREATE INDEX "paski_updated_at_idx" ON "paski" USING btree ("updated_at");
  CREATE INDEX "paski_created_at_idx" ON "paski" USING btree ("created_at");
  CREATE INDEX "paski_deleted_at_idx" ON "paski" USING btree ("deleted_at");
  CREATE INDEX "paski__status_idx" ON "paski" USING btree ("_status");
  CREATE INDEX "_paski_v_version_strony_order_idx" ON "_paski_v_version_strony" USING btree ("order");
  CREATE INDEX "_paski_v_version_strony_parent_idx" ON "_paski_v_version_strony" USING btree ("parent_id");
  CREATE INDEX "_paski_v_parent_idx" ON "_paski_v" USING btree ("parent_id");
  CREATE INDEX "_paski_v_version_version__order_idx" ON "_paski_v" USING btree ("version__order");
  CREATE INDEX "_paski_v_version_link_version_link_oferta_idx" ON "_paski_v" USING btree ("version_link_oferta_id");
  CREATE INDEX "_paski_v_version_version_updated_at_idx" ON "_paski_v" USING btree ("version_updated_at");
  CREATE INDEX "_paski_v_version_version_created_at_idx" ON "_paski_v" USING btree ("version_created_at");
  CREATE INDEX "_paski_v_version_version_deleted_at_idx" ON "_paski_v" USING btree ("version_deleted_at");
  CREATE INDEX "_paski_v_version_version__status_idx" ON "_paski_v" USING btree ("version__status");
  CREATE INDEX "_paski_v_created_at_idx" ON "_paski_v" USING btree ("created_at");
  CREATE INDEX "_paski_v_updated_at_idx" ON "_paski_v" USING btree ("updated_at");
  CREATE INDEX "_paski_v_latest_idx" ON "_paski_v" USING btree ("latest");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_uzytkownicy_id_idx" ON "payload_locked_documents_rels" USING btree ("uzytkownicy_id");
  CREATE INDEX "payload_locked_documents_rels_proby_logowania_id_idx" ON "payload_locked_documents_rels" USING btree ("proby_logowania_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_oferty_id_idx" ON "payload_locked_documents_rels" USING btree ("oferty_id");
  CREATE INDEX "payload_locked_documents_rels_paski_id_idx" ON "payload_locked_documents_rels" USING btree ("paski_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_uzytkownicy_id_idx" ON "payload_preferences_rels" USING btree ("uzytkownicy_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "uzytkownicy_sessions" CASCADE;
  DROP TABLE "uzytkownicy" CASCADE;
  DROP TABLE "proby_logowania" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "oferty" CASCADE;
  DROP TABLE "oferty_rels" CASCADE;
  DROP TABLE "_oferty_v" CASCADE;
  DROP TABLE "_oferty_v_rels" CASCADE;
  DROP TABLE "paski_strony" CASCADE;
  DROP TABLE "paski" CASCADE;
  DROP TABLE "_paski_v_version_strony" CASCADE;
  DROP TABLE "_paski_v" CASCADE;
  DROP TABLE "totp_attempts" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_uzytkownicy_rola";
  DROP TYPE "public"."enum_oferty_cena_rodzaj";
  DROP TYPE "public"."enum_oferty_usluga";
  DROP TYPE "public"."enum_oferty_przycisk_rodzaj";
  DROP TYPE "public"."enum_oferty_status";
  DROP TYPE "public"."enum__oferty_v_version_cena_rodzaj";
  DROP TYPE "public"."enum__oferty_v_version_usluga";
  DROP TYPE "public"."enum__oferty_v_version_przycisk_rodzaj";
  DROP TYPE "public"."enum__oferty_v_version_status";
  DROP TYPE "public"."enum_paski_strony";
  DROP TYPE "public"."enum_paski_link_rodzaj";
  DROP TYPE "public"."enum_paski_link_sciezka";
  DROP TYPE "public"."enum_paski_ikona";
  DROP TYPE "public"."enum_paski_kolor";
  DROP TYPE "public"."enum_paski_animacja";
  DROP TYPE "public"."enum_paski_tempo";
  DROP TYPE "public"."enum_paski_gdzie";
  DROP TYPE "public"."enum_paski_status";
  DROP TYPE "public"."enum__paski_v_version_strony";
  DROP TYPE "public"."enum__paski_v_version_link_rodzaj";
  DROP TYPE "public"."enum__paski_v_version_link_sciezka";
  DROP TYPE "public"."enum__paski_v_version_ikona";
  DROP TYPE "public"."enum__paski_v_version_kolor";
  DROP TYPE "public"."enum__paski_v_version_animacja";
  DROP TYPE "public"."enum__paski_v_version_tempo";
  DROP TYPE "public"."enum__paski_v_version_gdzie";
  DROP TYPE "public"."enum__paski_v_version_status";`)
}
