import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_strona_glowna_blocks_naglowek_przyciski_link_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum_strona_glowna_blocks_naglowek_przyciski_link_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum_strona_glowna_blocks_naglowek_tlo" AS ENUM('czarne', 'ciemne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_uslugi_tlo" AS ENUM('ciemne', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_oferty_tlo" AS ENUM('czarne', 'ciemne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_o_nas_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_o_nas_przycisk_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum_strona_glowna_blocks_o_nas_przycisk_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum_strona_glowna_blocks_realizacje_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_realizacje_uklad" AS ENUM('schodki', 'rowno');
  CREATE TYPE "public"."enum_strona_glowna_blocks_zacheta_tlo" AS ENUM('czerwone', 'ciemne', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_opinie_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_voucher_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_blocks_sklep_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum_strona_glowna_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_naglowek_przyciski_link_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_naglowek_przyciski_link_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_naglowek_tlo" AS ENUM('czarne', 'ciemne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_uslugi_tlo" AS ENUM('ciemne', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_oferty_tlo" AS ENUM('czarne', 'ciemne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_o_nas_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_o_nas_przycisk_rodzaj" AS ENUM('brak', 'podstrona', 'oferta', 'telefon', 'adres');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_o_nas_przycisk_sciezka" AS ENUM('/', '/uslugi', '/kalkulator', '/oferty', '/realizacje', '/voucher', '/sklep', '/kontakt', '/o-nas', '/polityka-prywatnosci');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_realizacje_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_realizacje_uklad" AS ENUM('schodki', 'rowno');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_zacheta_tlo" AS ENUM('czerwone', 'ciemne', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_opinie_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_voucher_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_blocks_sklep_tlo" AS ENUM('ciemne', 'sciana', 'czarne');
  CREATE TYPE "public"."enum__strona_glowna_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "strona_glowna_blocks_naglowek_przyciski" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"link_rodzaj" "enum_strona_glowna_blocks_naglowek_przyciski_link_rodzaj" DEFAULT 'brak',
  	"link_sciezka" "enum_strona_glowna_blocks_naglowek_przyciski_link_sciezka",
  	"link_oferta_id" integer,
  	"link_url" varchar,
  	"link_etykieta" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_naglowek" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_naglowek_tlo" DEFAULT 'czarne',
  	"zdjecie_id" integer,
  	"tytul" varchar DEFAULT 'Każde auto
  jak własne.',
  	"podtytul" varchar DEFAULT 'Auto detailing w Knurowie',
  	"opis" varchar DEFAULT 'Korekta lakieru, powłoki ceramiczne, pranie tapicerki i folie PPF. Robimy to z pasji, która zaczęła się od własnych aut.',
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_uslugi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_uslugi_tlo" DEFAULT 'ciemne',
  	"tytul" varchar DEFAULT 'Od prania foteli po folię na lakier',
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_oferty" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_oferty_tlo" DEFAULT 'czarne',
  	"tytul" varchar DEFAULT 'Oferty specjalne',
  	"liczba" numeric DEFAULT 3,
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_o_nas_akapity" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tekst" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_o_nas_filary" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"tekst" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_o_nas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_o_nas_tlo" DEFAULT 'sciana',
  	"zdjecie_id" integer,
  	"tytul" varchar DEFAULT 'Pasja i profesjonalizm w każdym detalu',
  	"przycisk_rodzaj" "enum_strona_glowna_blocks_o_nas_przycisk_rodzaj" DEFAULT 'brak',
  	"przycisk_sciezka" "enum_strona_glowna_blocks_o_nas_przycisk_sciezka",
  	"przycisk_oferta_id" integer,
  	"przycisk_url" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_realizacje" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_realizacje_tlo" DEFAULT 'ciemne',
  	"tytul" varchar DEFAULT 'Ostatnio w studiu',
  	"liczba" numeric DEFAULT 4,
  	"uklad" "enum_strona_glowna_blocks_realizacje_uklad" DEFAULT 'schodki',
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_zacheta" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_zacheta_tlo" DEFAULT 'czerwone',
  	"tytul" varchar DEFAULT 'Policz orientacyjną cenę dla swojego auta',
  	"tekst" varchar DEFAULT 'Zaznacz usługi, wybierz rozmiar auta i wyślij nam wycenę jednym kliknięciem. Oddzwonimy i potwierdzimy termin.',
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_opinie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_opinie_tlo" DEFAULT 'sciana',
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_voucher" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_voucher_tlo" DEFAULT 'ciemne',
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna_blocks_sklep" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum_strona_glowna_blocks_sklep_tlo" DEFAULT 'ciemne',
  	"block_name" varchar
  );
  
  CREATE TABLE "strona_glowna" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_status" "enum_strona_glowna_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_naglowek_przyciski" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"link_rodzaj" "enum__strona_glowna_v_blocks_naglowek_przyciski_link_rodzaj" DEFAULT 'brak',
  	"link_sciezka" "enum__strona_glowna_v_blocks_naglowek_przyciski_link_sciezka",
  	"link_oferta_id" integer,
  	"link_url" varchar,
  	"link_etykieta" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_naglowek" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_naglowek_tlo" DEFAULT 'czarne',
  	"zdjecie_id" integer,
  	"tytul" varchar DEFAULT 'Każde auto
  jak własne.',
  	"podtytul" varchar DEFAULT 'Auto detailing w Knurowie',
  	"opis" varchar DEFAULT 'Korekta lakieru, powłoki ceramiczne, pranie tapicerki i folie PPF. Robimy to z pasji, która zaczęła się od własnych aut.',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_uslugi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_uslugi_tlo" DEFAULT 'ciemne',
  	"tytul" varchar DEFAULT 'Od prania foteli po folię na lakier',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_oferty" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_oferty_tlo" DEFAULT 'czarne',
  	"tytul" varchar DEFAULT 'Oferty specjalne',
  	"liczba" numeric DEFAULT 3,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_o_nas_akapity" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_o_nas_filary" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_o_nas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_o_nas_tlo" DEFAULT 'sciana',
  	"zdjecie_id" integer,
  	"tytul" varchar DEFAULT 'Pasja i profesjonalizm w każdym detalu',
  	"przycisk_rodzaj" "enum__strona_glowna_v_blocks_o_nas_przycisk_rodzaj" DEFAULT 'brak',
  	"przycisk_sciezka" "enum__strona_glowna_v_blocks_o_nas_przycisk_sciezka",
  	"przycisk_oferta_id" integer,
  	"przycisk_url" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_realizacje" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_realizacje_tlo" DEFAULT 'ciemne',
  	"tytul" varchar DEFAULT 'Ostatnio w studiu',
  	"liczba" numeric DEFAULT 4,
  	"uklad" "enum__strona_glowna_v_blocks_realizacje_uklad" DEFAULT 'schodki',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_zacheta" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_zacheta_tlo" DEFAULT 'czerwone',
  	"tytul" varchar DEFAULT 'Policz orientacyjną cenę dla swojego auta',
  	"tekst" varchar DEFAULT 'Zaznacz usługi, wybierz rozmiar auta i wyślij nam wycenę jednym kliknięciem. Oddzwonimy i potwierdzimy termin.',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_opinie" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_opinie_tlo" DEFAULT 'sciana',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_voucher" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_voucher_tlo" DEFAULT 'ciemne',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v_blocks_sklep" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"ukryty" boolean DEFAULT false,
  	"tlo" "enum__strona_glowna_v_blocks_sklep_tlo" DEFAULT 'ciemne',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_strona_glowna_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version__status" "enum__strona_glowna_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "strona_glowna_blocks_naglowek_przyciski" ADD CONSTRAINT "strona_glowna_blocks_naglowek_przyciski_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna_blocks_naglowek"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_naglowek_przyciski" ADD CONSTRAINT "strona_glowna_blocks_naglowek_przyciski_link_oferta_280aeb17_fk" FOREIGN KEY ("link_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_naglowek" ADD CONSTRAINT "strona_glowna_blocks_naglowek_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_naglowek" ADD CONSTRAINT "strona_glowna_blocks_naglowek_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_uslugi" ADD CONSTRAINT "strona_glowna_blocks_uslugi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_oferty" ADD CONSTRAINT "strona_glowna_blocks_oferty_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_o_nas_akapity" ADD CONSTRAINT "strona_glowna_blocks_o_nas_akapity_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna_blocks_o_nas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_o_nas_filary" ADD CONSTRAINT "strona_glowna_blocks_o_nas_filary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna_blocks_o_nas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_o_nas" ADD CONSTRAINT "strona_glowna_blocks_o_nas_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_o_nas" ADD CONSTRAINT "strona_glowna_blocks_o_nas_przycisk_oferta_id_oferty_id_fk" FOREIGN KEY ("przycisk_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_o_nas" ADD CONSTRAINT "strona_glowna_blocks_o_nas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_realizacje" ADD CONSTRAINT "strona_glowna_blocks_realizacje_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_zacheta" ADD CONSTRAINT "strona_glowna_blocks_zacheta_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_opinie" ADD CONSTRAINT "strona_glowna_blocks_opinie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_voucher" ADD CONSTRAINT "strona_glowna_blocks_voucher_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "strona_glowna_blocks_sklep" ADD CONSTRAINT "strona_glowna_blocks_sklep_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."strona_glowna"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_naglowek_przyciski" ADD CONSTRAINT "_strona_glowna_v_blocks_naglowek_przyciski_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v_blocks_naglowek"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_naglowek_przyciski" ADD CONSTRAINT "_strona_glowna_v_blocks_naglowek_przyciski_link_ofe_cc46125f_fk" FOREIGN KEY ("link_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_naglowek" ADD CONSTRAINT "_strona_glowna_v_blocks_naglowek_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_naglowek" ADD CONSTRAINT "_strona_glowna_v_blocks_naglowek_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_uslugi" ADD CONSTRAINT "_strona_glowna_v_blocks_uslugi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_oferty" ADD CONSTRAINT "_strona_glowna_v_blocks_oferty_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_o_nas_akapity" ADD CONSTRAINT "_strona_glowna_v_blocks_o_nas_akapity_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v_blocks_o_nas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_o_nas_filary" ADD CONSTRAINT "_strona_glowna_v_blocks_o_nas_filary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v_blocks_o_nas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_o_nas" ADD CONSTRAINT "_strona_glowna_v_blocks_o_nas_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_o_nas" ADD CONSTRAINT "_strona_glowna_v_blocks_o_nas_przycisk_oferta_id_oferty_id_fk" FOREIGN KEY ("przycisk_oferta_id") REFERENCES "public"."oferty"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_o_nas" ADD CONSTRAINT "_strona_glowna_v_blocks_o_nas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_realizacje" ADD CONSTRAINT "_strona_glowna_v_blocks_realizacje_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_zacheta" ADD CONSTRAINT "_strona_glowna_v_blocks_zacheta_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_opinie" ADD CONSTRAINT "_strona_glowna_v_blocks_opinie_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_voucher" ADD CONSTRAINT "_strona_glowna_v_blocks_voucher_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v_blocks_sklep" ADD CONSTRAINT "_strona_glowna_v_blocks_sklep_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_strona_glowna_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "strona_glowna_blocks_naglowek_przyciski_order_idx" ON "strona_glowna_blocks_naglowek_przyciski" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_naglowek_przyciski_parent_id_idx" ON "strona_glowna_blocks_naglowek_przyciski" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_naglowek_przyciski_link_link_oferta_idx" ON "strona_glowna_blocks_naglowek_przyciski" USING btree ("link_oferta_id");
  CREATE INDEX "strona_glowna_blocks_naglowek_order_idx" ON "strona_glowna_blocks_naglowek" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_naglowek_parent_id_idx" ON "strona_glowna_blocks_naglowek" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_naglowek_path_idx" ON "strona_glowna_blocks_naglowek" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_naglowek_zdjecie_idx" ON "strona_glowna_blocks_naglowek" USING btree ("zdjecie_id");
  CREATE INDEX "strona_glowna_blocks_uslugi_order_idx" ON "strona_glowna_blocks_uslugi" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_uslugi_parent_id_idx" ON "strona_glowna_blocks_uslugi" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_uslugi_path_idx" ON "strona_glowna_blocks_uslugi" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_oferty_order_idx" ON "strona_glowna_blocks_oferty" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_oferty_parent_id_idx" ON "strona_glowna_blocks_oferty" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_oferty_path_idx" ON "strona_glowna_blocks_oferty" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_o_nas_akapity_order_idx" ON "strona_glowna_blocks_o_nas_akapity" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_o_nas_akapity_parent_id_idx" ON "strona_glowna_blocks_o_nas_akapity" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_o_nas_filary_order_idx" ON "strona_glowna_blocks_o_nas_filary" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_o_nas_filary_parent_id_idx" ON "strona_glowna_blocks_o_nas_filary" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_o_nas_order_idx" ON "strona_glowna_blocks_o_nas" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_o_nas_parent_id_idx" ON "strona_glowna_blocks_o_nas" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_o_nas_path_idx" ON "strona_glowna_blocks_o_nas" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_o_nas_zdjecie_idx" ON "strona_glowna_blocks_o_nas" USING btree ("zdjecie_id");
  CREATE INDEX "strona_glowna_blocks_o_nas_przycisk_przycisk_oferta_idx" ON "strona_glowna_blocks_o_nas" USING btree ("przycisk_oferta_id");
  CREATE INDEX "strona_glowna_blocks_realizacje_order_idx" ON "strona_glowna_blocks_realizacje" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_realizacje_parent_id_idx" ON "strona_glowna_blocks_realizacje" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_realizacje_path_idx" ON "strona_glowna_blocks_realizacje" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_zacheta_order_idx" ON "strona_glowna_blocks_zacheta" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_zacheta_parent_id_idx" ON "strona_glowna_blocks_zacheta" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_zacheta_path_idx" ON "strona_glowna_blocks_zacheta" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_opinie_order_idx" ON "strona_glowna_blocks_opinie" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_opinie_parent_id_idx" ON "strona_glowna_blocks_opinie" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_opinie_path_idx" ON "strona_glowna_blocks_opinie" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_voucher_order_idx" ON "strona_glowna_blocks_voucher" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_voucher_parent_id_idx" ON "strona_glowna_blocks_voucher" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_voucher_path_idx" ON "strona_glowna_blocks_voucher" USING btree ("_path");
  CREATE INDEX "strona_glowna_blocks_sklep_order_idx" ON "strona_glowna_blocks_sklep" USING btree ("_order");
  CREATE INDEX "strona_glowna_blocks_sklep_parent_id_idx" ON "strona_glowna_blocks_sklep" USING btree ("_parent_id");
  CREATE INDEX "strona_glowna_blocks_sklep_path_idx" ON "strona_glowna_blocks_sklep" USING btree ("_path");
  CREATE INDEX "strona_glowna__status_idx" ON "strona_glowna" USING btree ("_status");
  CREATE INDEX "_strona_glowna_v_blocks_naglowek_przyciski_order_idx" ON "_strona_glowna_v_blocks_naglowek_przyciski" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_naglowek_przyciski_parent_id_idx" ON "_strona_glowna_v_blocks_naglowek_przyciski" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_naglowek_przyciski_link_link_ofe_idx" ON "_strona_glowna_v_blocks_naglowek_przyciski" USING btree ("link_oferta_id");
  CREATE INDEX "_strona_glowna_v_blocks_naglowek_order_idx" ON "_strona_glowna_v_blocks_naglowek" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_naglowek_parent_id_idx" ON "_strona_glowna_v_blocks_naglowek" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_naglowek_path_idx" ON "_strona_glowna_v_blocks_naglowek" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_naglowek_zdjecie_idx" ON "_strona_glowna_v_blocks_naglowek" USING btree ("zdjecie_id");
  CREATE INDEX "_strona_glowna_v_blocks_uslugi_order_idx" ON "_strona_glowna_v_blocks_uslugi" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_uslugi_parent_id_idx" ON "_strona_glowna_v_blocks_uslugi" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_uslugi_path_idx" ON "_strona_glowna_v_blocks_uslugi" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_oferty_order_idx" ON "_strona_glowna_v_blocks_oferty" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_oferty_parent_id_idx" ON "_strona_glowna_v_blocks_oferty" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_oferty_path_idx" ON "_strona_glowna_v_blocks_oferty" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_akapity_order_idx" ON "_strona_glowna_v_blocks_o_nas_akapity" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_akapity_parent_id_idx" ON "_strona_glowna_v_blocks_o_nas_akapity" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_filary_order_idx" ON "_strona_glowna_v_blocks_o_nas_filary" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_filary_parent_id_idx" ON "_strona_glowna_v_blocks_o_nas_filary" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_order_idx" ON "_strona_glowna_v_blocks_o_nas" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_parent_id_idx" ON "_strona_glowna_v_blocks_o_nas" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_path_idx" ON "_strona_glowna_v_blocks_o_nas" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_zdjecie_idx" ON "_strona_glowna_v_blocks_o_nas" USING btree ("zdjecie_id");
  CREATE INDEX "_strona_glowna_v_blocks_o_nas_przycisk_przycisk_oferta_idx" ON "_strona_glowna_v_blocks_o_nas" USING btree ("przycisk_oferta_id");
  CREATE INDEX "_strona_glowna_v_blocks_realizacje_order_idx" ON "_strona_glowna_v_blocks_realizacje" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_realizacje_parent_id_idx" ON "_strona_glowna_v_blocks_realizacje" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_realizacje_path_idx" ON "_strona_glowna_v_blocks_realizacje" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_zacheta_order_idx" ON "_strona_glowna_v_blocks_zacheta" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_zacheta_parent_id_idx" ON "_strona_glowna_v_blocks_zacheta" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_zacheta_path_idx" ON "_strona_glowna_v_blocks_zacheta" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_opinie_order_idx" ON "_strona_glowna_v_blocks_opinie" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_opinie_parent_id_idx" ON "_strona_glowna_v_blocks_opinie" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_opinie_path_idx" ON "_strona_glowna_v_blocks_opinie" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_voucher_order_idx" ON "_strona_glowna_v_blocks_voucher" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_voucher_parent_id_idx" ON "_strona_glowna_v_blocks_voucher" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_voucher_path_idx" ON "_strona_glowna_v_blocks_voucher" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_blocks_sklep_order_idx" ON "_strona_glowna_v_blocks_sklep" USING btree ("_order");
  CREATE INDEX "_strona_glowna_v_blocks_sklep_parent_id_idx" ON "_strona_glowna_v_blocks_sklep" USING btree ("_parent_id");
  CREATE INDEX "_strona_glowna_v_blocks_sklep_path_idx" ON "_strona_glowna_v_blocks_sklep" USING btree ("_path");
  CREATE INDEX "_strona_glowna_v_version_version__status_idx" ON "_strona_glowna_v" USING btree ("version__status");
  CREATE INDEX "_strona_glowna_v_created_at_idx" ON "_strona_glowna_v" USING btree ("created_at");
  CREATE INDEX "_strona_glowna_v_updated_at_idx" ON "_strona_glowna_v" USING btree ("updated_at");
  CREATE INDEX "_strona_glowna_v_latest_idx" ON "_strona_glowna_v" USING btree ("latest");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "strona_glowna_blocks_naglowek_przyciski" CASCADE;
  DROP TABLE "strona_glowna_blocks_naglowek" CASCADE;
  DROP TABLE "strona_glowna_blocks_uslugi" CASCADE;
  DROP TABLE "strona_glowna_blocks_oferty" CASCADE;
  DROP TABLE "strona_glowna_blocks_o_nas_akapity" CASCADE;
  DROP TABLE "strona_glowna_blocks_o_nas_filary" CASCADE;
  DROP TABLE "strona_glowna_blocks_o_nas" CASCADE;
  DROP TABLE "strona_glowna_blocks_realizacje" CASCADE;
  DROP TABLE "strona_glowna_blocks_zacheta" CASCADE;
  DROP TABLE "strona_glowna_blocks_opinie" CASCADE;
  DROP TABLE "strona_glowna_blocks_voucher" CASCADE;
  DROP TABLE "strona_glowna_blocks_sklep" CASCADE;
  DROP TABLE "strona_glowna" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_naglowek_przyciski" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_naglowek" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_uslugi" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_oferty" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_o_nas_akapity" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_o_nas_filary" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_o_nas" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_realizacje" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_zacheta" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_opinie" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_voucher" CASCADE;
  DROP TABLE "_strona_glowna_v_blocks_sklep" CASCADE;
  DROP TABLE "_strona_glowna_v" CASCADE;
  DROP TYPE "public"."enum_strona_glowna_blocks_naglowek_przyciski_link_rodzaj";
  DROP TYPE "public"."enum_strona_glowna_blocks_naglowek_przyciski_link_sciezka";
  DROP TYPE "public"."enum_strona_glowna_blocks_naglowek_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_uslugi_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_oferty_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_o_nas_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_o_nas_przycisk_rodzaj";
  DROP TYPE "public"."enum_strona_glowna_blocks_o_nas_przycisk_sciezka";
  DROP TYPE "public"."enum_strona_glowna_blocks_realizacje_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_realizacje_uklad";
  DROP TYPE "public"."enum_strona_glowna_blocks_zacheta_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_opinie_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_voucher_tlo";
  DROP TYPE "public"."enum_strona_glowna_blocks_sklep_tlo";
  DROP TYPE "public"."enum_strona_glowna_status";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_naglowek_przyciski_link_rodzaj";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_naglowek_przyciski_link_sciezka";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_naglowek_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_uslugi_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_oferty_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_o_nas_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_o_nas_przycisk_rodzaj";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_o_nas_przycisk_sciezka";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_realizacje_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_realizacje_uklad";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_zacheta_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_opinie_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_voucher_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_blocks_sklep_tlo";
  DROP TYPE "public"."enum__strona_glowna_v_version_status";`)
}
