import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_realizacje_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__realizacje_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "realizacje_uslugi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nazwa" varchar
  );
  
  CREATE TABLE "realizacje" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"tytul" varchar,
  	"auto" varchar,
  	"na_glownej" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_realizacje_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "realizacje_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_realizacje_v_version_uslugi" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nazwa" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_realizacje_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_tytul" varchar,
  	"version_auto" varchar,
  	"version_na_glownej" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__realizacje_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_realizacje_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "realizacje_id" integer;
  ALTER TABLE "realizacje_uslugi" ADD CONSTRAINT "realizacje_uslugi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."realizacje"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "realizacje_rels" ADD CONSTRAINT "realizacje_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."realizacje"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "realizacje_rels" ADD CONSTRAINT "realizacje_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_realizacje_v_version_uslugi" ADD CONSTRAINT "_realizacje_v_version_uslugi_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_realizacje_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_realizacje_v" ADD CONSTRAINT "_realizacje_v_parent_id_realizacje_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."realizacje"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_realizacje_v_rels" ADD CONSTRAINT "_realizacje_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_realizacje_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_realizacje_v_rels" ADD CONSTRAINT "_realizacje_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "realizacje_uslugi_order_idx" ON "realizacje_uslugi" USING btree ("_order");
  CREATE INDEX "realizacje_uslugi_parent_id_idx" ON "realizacje_uslugi" USING btree ("_parent_id");
  CREATE INDEX "realizacje__order_idx" ON "realizacje" USING btree ("_order");
  CREATE INDEX "realizacje_updated_at_idx" ON "realizacje" USING btree ("updated_at");
  CREATE INDEX "realizacje_created_at_idx" ON "realizacje" USING btree ("created_at");
  CREATE INDEX "realizacje_deleted_at_idx" ON "realizacje" USING btree ("deleted_at");
  CREATE INDEX "realizacje__status_idx" ON "realizacje" USING btree ("_status");
  CREATE INDEX "realizacje_rels_order_idx" ON "realizacje_rels" USING btree ("order");
  CREATE INDEX "realizacje_rels_parent_idx" ON "realizacje_rels" USING btree ("parent_id");
  CREATE INDEX "realizacje_rels_path_idx" ON "realizacje_rels" USING btree ("path");
  CREATE INDEX "realizacje_rels_media_id_idx" ON "realizacje_rels" USING btree ("media_id");
  CREATE INDEX "_realizacje_v_version_uslugi_order_idx" ON "_realizacje_v_version_uslugi" USING btree ("_order");
  CREATE INDEX "_realizacje_v_version_uslugi_parent_id_idx" ON "_realizacje_v_version_uslugi" USING btree ("_parent_id");
  CREATE INDEX "_realizacje_v_parent_idx" ON "_realizacje_v" USING btree ("parent_id");
  CREATE INDEX "_realizacje_v_version_version__order_idx" ON "_realizacje_v" USING btree ("version__order");
  CREATE INDEX "_realizacje_v_version_version_updated_at_idx" ON "_realizacje_v" USING btree ("version_updated_at");
  CREATE INDEX "_realizacje_v_version_version_created_at_idx" ON "_realizacje_v" USING btree ("version_created_at");
  CREATE INDEX "_realizacje_v_version_version_deleted_at_idx" ON "_realizacje_v" USING btree ("version_deleted_at");
  CREATE INDEX "_realizacje_v_version_version__status_idx" ON "_realizacje_v" USING btree ("version__status");
  CREATE INDEX "_realizacje_v_created_at_idx" ON "_realizacje_v" USING btree ("created_at");
  CREATE INDEX "_realizacje_v_updated_at_idx" ON "_realizacje_v" USING btree ("updated_at");
  CREATE INDEX "_realizacje_v_latest_idx" ON "_realizacje_v" USING btree ("latest");
  CREATE INDEX "_realizacje_v_rels_order_idx" ON "_realizacje_v_rels" USING btree ("order");
  CREATE INDEX "_realizacje_v_rels_parent_idx" ON "_realizacje_v_rels" USING btree ("parent_id");
  CREATE INDEX "_realizacje_v_rels_path_idx" ON "_realizacje_v_rels" USING btree ("path");
  CREATE INDEX "_realizacje_v_rels_media_id_idx" ON "_realizacje_v_rels" USING btree ("media_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_realizacje_fk" FOREIGN KEY ("realizacje_id") REFERENCES "public"."realizacje"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_realizacje_id_idx" ON "payload_locked_documents_rels" USING btree ("realizacje_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "realizacje_uslugi" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "realizacje" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "realizacje_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_realizacje_v_version_uslugi" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_realizacje_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_realizacje_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "realizacje_uslugi" CASCADE;
  DROP TABLE "realizacje" CASCADE;
  DROP TABLE "realizacje_rels" CASCADE;
  DROP TABLE "_realizacje_v_version_uslugi" CASCADE;
  DROP TABLE "_realizacje_v" CASCADE;
  DROP TABLE "_realizacje_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_realizacje_fk";
  
  DROP INDEX "payload_locked_documents_rels_realizacje_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "realizacje_id";
  DROP TYPE "public"."enum_realizacje_status";
  DROP TYPE "public"."enum__realizacje_v_version_status";`)
}
