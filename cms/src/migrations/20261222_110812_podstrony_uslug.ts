import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_podstrony_uslug_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__podstrony_uslug_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "podstrony_uslug_tresc" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tekst" varchar
  );
  
  CREATE TABLE "podstrony_uslug_dla_kogo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tekst" varchar
  );
  
  CREATE TABLE "podstrony_uslug_etapy" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"tekst" varchar
  );
  
  CREATE TABLE "podstrony_uslug_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"pytanie" varchar,
  	"odpowiedz" varchar
  );
  
  CREATE TABLE "podstrony_uslug" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"adres" varchar,
  	"zdjecie_id" integer,
  	"naglowek" varchar,
  	"wstep" varchar,
  	"sklep" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_podstrony_uslug_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_podstrony_uslug_v_version_tresc" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_podstrony_uslug_v_version_dla_kogo" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_podstrony_uslug_v_version_etapy" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tytul" varchar,
  	"tekst" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_podstrony_uslug_v_version_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"pytanie" varchar,
  	"odpowiedz" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_podstrony_uslug_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_adres" varchar,
  	"version_zdjecie_id" integer,
  	"version_naglowek" varchar,
  	"version_wstep" varchar,
  	"version_sklep" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__podstrony_uslug_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "podstrony_uslug_id" integer;
  ALTER TABLE "podstrony_uslug_tresc" ADD CONSTRAINT "podstrony_uslug_tresc_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."podstrony_uslug"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "podstrony_uslug_dla_kogo" ADD CONSTRAINT "podstrony_uslug_dla_kogo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."podstrony_uslug"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "podstrony_uslug_etapy" ADD CONSTRAINT "podstrony_uslug_etapy_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."podstrony_uslug"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "podstrony_uslug_faq" ADD CONSTRAINT "podstrony_uslug_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."podstrony_uslug"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "podstrony_uslug" ADD CONSTRAINT "podstrony_uslug_zdjecie_id_media_id_fk" FOREIGN KEY ("zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_podstrony_uslug_v_version_tresc" ADD CONSTRAINT "_podstrony_uslug_v_version_tresc_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_podstrony_uslug_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_podstrony_uslug_v_version_dla_kogo" ADD CONSTRAINT "_podstrony_uslug_v_version_dla_kogo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_podstrony_uslug_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_podstrony_uslug_v_version_etapy" ADD CONSTRAINT "_podstrony_uslug_v_version_etapy_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_podstrony_uslug_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_podstrony_uslug_v_version_faq" ADD CONSTRAINT "_podstrony_uslug_v_version_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_podstrony_uslug_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_podstrony_uslug_v" ADD CONSTRAINT "_podstrony_uslug_v_parent_id_podstrony_uslug_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."podstrony_uslug"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_podstrony_uslug_v" ADD CONSTRAINT "_podstrony_uslug_v_version_zdjecie_id_media_id_fk" FOREIGN KEY ("version_zdjecie_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "podstrony_uslug_tresc_order_idx" ON "podstrony_uslug_tresc" USING btree ("_order");
  CREATE INDEX "podstrony_uslug_tresc_parent_id_idx" ON "podstrony_uslug_tresc" USING btree ("_parent_id");
  CREATE INDEX "podstrony_uslug_dla_kogo_order_idx" ON "podstrony_uslug_dla_kogo" USING btree ("_order");
  CREATE INDEX "podstrony_uslug_dla_kogo_parent_id_idx" ON "podstrony_uslug_dla_kogo" USING btree ("_parent_id");
  CREATE INDEX "podstrony_uslug_etapy_order_idx" ON "podstrony_uslug_etapy" USING btree ("_order");
  CREATE INDEX "podstrony_uslug_etapy_parent_id_idx" ON "podstrony_uslug_etapy" USING btree ("_parent_id");
  CREATE INDEX "podstrony_uslug_faq_order_idx" ON "podstrony_uslug_faq" USING btree ("_order");
  CREATE INDEX "podstrony_uslug_faq_parent_id_idx" ON "podstrony_uslug_faq" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "podstrony_uslug_adres_idx" ON "podstrony_uslug" USING btree ("adres");
  CREATE INDEX "podstrony_uslug_zdjecie_idx" ON "podstrony_uslug" USING btree ("zdjecie_id");
  CREATE INDEX "podstrony_uslug_updated_at_idx" ON "podstrony_uslug" USING btree ("updated_at");
  CREATE INDEX "podstrony_uslug_created_at_idx" ON "podstrony_uslug" USING btree ("created_at");
  CREATE INDEX "podstrony_uslug__status_idx" ON "podstrony_uslug" USING btree ("_status");
  CREATE INDEX "_podstrony_uslug_v_version_tresc_order_idx" ON "_podstrony_uslug_v_version_tresc" USING btree ("_order");
  CREATE INDEX "_podstrony_uslug_v_version_tresc_parent_id_idx" ON "_podstrony_uslug_v_version_tresc" USING btree ("_parent_id");
  CREATE INDEX "_podstrony_uslug_v_version_dla_kogo_order_idx" ON "_podstrony_uslug_v_version_dla_kogo" USING btree ("_order");
  CREATE INDEX "_podstrony_uslug_v_version_dla_kogo_parent_id_idx" ON "_podstrony_uslug_v_version_dla_kogo" USING btree ("_parent_id");
  CREATE INDEX "_podstrony_uslug_v_version_etapy_order_idx" ON "_podstrony_uslug_v_version_etapy" USING btree ("_order");
  CREATE INDEX "_podstrony_uslug_v_version_etapy_parent_id_idx" ON "_podstrony_uslug_v_version_etapy" USING btree ("_parent_id");
  CREATE INDEX "_podstrony_uslug_v_version_faq_order_idx" ON "_podstrony_uslug_v_version_faq" USING btree ("_order");
  CREATE INDEX "_podstrony_uslug_v_version_faq_parent_id_idx" ON "_podstrony_uslug_v_version_faq" USING btree ("_parent_id");
  CREATE INDEX "_podstrony_uslug_v_parent_idx" ON "_podstrony_uslug_v" USING btree ("parent_id");
  CREATE INDEX "_podstrony_uslug_v_version_version_adres_idx" ON "_podstrony_uslug_v" USING btree ("version_adres");
  CREATE INDEX "_podstrony_uslug_v_version_version_zdjecie_idx" ON "_podstrony_uslug_v" USING btree ("version_zdjecie_id");
  CREATE INDEX "_podstrony_uslug_v_version_version_updated_at_idx" ON "_podstrony_uslug_v" USING btree ("version_updated_at");
  CREATE INDEX "_podstrony_uslug_v_version_version_created_at_idx" ON "_podstrony_uslug_v" USING btree ("version_created_at");
  CREATE INDEX "_podstrony_uslug_v_version_version__status_idx" ON "_podstrony_uslug_v" USING btree ("version__status");
  CREATE INDEX "_podstrony_uslug_v_created_at_idx" ON "_podstrony_uslug_v" USING btree ("created_at");
  CREATE INDEX "_podstrony_uslug_v_updated_at_idx" ON "_podstrony_uslug_v" USING btree ("updated_at");
  CREATE INDEX "_podstrony_uslug_v_latest_idx" ON "_podstrony_uslug_v" USING btree ("latest");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_podstrony_uslug_fk" FOREIGN KEY ("podstrony_uslug_id") REFERENCES "public"."podstrony_uslug"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_podstrony_uslug_id_idx" ON "payload_locked_documents_rels" USING btree ("podstrony_uslug_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "podstrony_uslug_tresc" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "podstrony_uslug_dla_kogo" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "podstrony_uslug_etapy" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "podstrony_uslug_faq" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "podstrony_uslug" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_podstrony_uslug_v_version_tresc" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_podstrony_uslug_v_version_dla_kogo" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_podstrony_uslug_v_version_etapy" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_podstrony_uslug_v_version_faq" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_podstrony_uslug_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "podstrony_uslug_tresc" CASCADE;
  DROP TABLE "podstrony_uslug_dla_kogo" CASCADE;
  DROP TABLE "podstrony_uslug_etapy" CASCADE;
  DROP TABLE "podstrony_uslug_faq" CASCADE;
  DROP TABLE "podstrony_uslug" CASCADE;
  DROP TABLE "_podstrony_uslug_v_version_tresc" CASCADE;
  DROP TABLE "_podstrony_uslug_v_version_dla_kogo" CASCADE;
  DROP TABLE "_podstrony_uslug_v_version_etapy" CASCADE;
  DROP TABLE "_podstrony_uslug_v_version_faq" CASCADE;
  DROP TABLE "_podstrony_uslug_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_podstrony_uslug_fk";
  
  DROP INDEX "payload_locked_documents_rels_podstrony_uslug_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "podstrony_uslug_id";
  DROP TYPE "public"."enum_podstrony_uslug_status";
  DROP TYPE "public"."enum__podstrony_uslug_v_version_status";`)
}
