import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "podstrony_uslug" ADD COLUMN "seo_tytul" varchar;
  ALTER TABLE "podstrony_uslug" ADD COLUMN "seo_opis" varchar;
  ALTER TABLE "podstrony_uslug" ADD COLUMN "seo_obrazek_id" integer;
  ALTER TABLE "_podstrony_uslug_v" ADD COLUMN "version_seo_tytul" varchar;
  ALTER TABLE "_podstrony_uslug_v" ADD COLUMN "version_seo_opis" varchar;
  ALTER TABLE "_podstrony_uslug_v" ADD COLUMN "version_seo_obrazek_id" integer;
  ALTER TABLE "strona_glowna" ADD COLUMN "seo_tytul" varchar;
  ALTER TABLE "strona_glowna" ADD COLUMN "seo_opis" varchar;
  ALTER TABLE "strona_glowna" ADD COLUMN "seo_obrazek_id" integer;
  ALTER TABLE "_strona_glowna_v" ADD COLUMN "version_seo_tytul" varchar;
  ALTER TABLE "_strona_glowna_v" ADD COLUMN "version_seo_opis" varchar;
  ALTER TABLE "_strona_glowna_v" ADD COLUMN "version_seo_obrazek_id" integer;
  ALTER TABLE "o_nas" ADD COLUMN "seo_tytul" varchar;
  ALTER TABLE "o_nas" ADD COLUMN "seo_opis" varchar;
  ALTER TABLE "o_nas" ADD COLUMN "seo_obrazek_id" integer;
  ALTER TABLE "_o_nas_v" ADD COLUMN "version_seo_tytul" varchar;
  ALTER TABLE "_o_nas_v" ADD COLUMN "version_seo_opis" varchar;
  ALTER TABLE "_o_nas_v" ADD COLUMN "version_seo_obrazek_id" integer;
  ALTER TABLE "voucher" ADD COLUMN "seo_tytul" varchar;
  ALTER TABLE "voucher" ADD COLUMN "seo_opis" varchar;
  ALTER TABLE "voucher" ADD COLUMN "seo_obrazek_id" integer;
  ALTER TABLE "_voucher_v" ADD COLUMN "version_seo_tytul" varchar;
  ALTER TABLE "_voucher_v" ADD COLUMN "version_seo_opis" varchar;
  ALTER TABLE "_voucher_v" ADD COLUMN "version_seo_obrazek_id" integer;
  ALTER TABLE "sklep" ADD COLUMN "seo_tytul" varchar;
  ALTER TABLE "sklep" ADD COLUMN "seo_opis" varchar;
  ALTER TABLE "sklep" ADD COLUMN "seo_obrazek_id" integer;
  ALTER TABLE "_sklep_v" ADD COLUMN "version_seo_tytul" varchar;
  ALTER TABLE "_sklep_v" ADD COLUMN "version_seo_opis" varchar;
  ALTER TABLE "_sklep_v" ADD COLUMN "version_seo_obrazek_id" integer;
  ALTER TABLE "podstrony_uslug" ADD CONSTRAINT "podstrony_uslug_seo_obrazek_id_media_id_fk" FOREIGN KEY ("seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_podstrony_uslug_v" ADD CONSTRAINT "_podstrony_uslug_v_version_seo_obrazek_id_media_id_fk" FOREIGN KEY ("version_seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "strona_glowna" ADD CONSTRAINT "strona_glowna_seo_obrazek_id_media_id_fk" FOREIGN KEY ("seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_strona_glowna_v" ADD CONSTRAINT "_strona_glowna_v_version_seo_obrazek_id_media_id_fk" FOREIGN KEY ("version_seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "o_nas" ADD CONSTRAINT "o_nas_seo_obrazek_id_media_id_fk" FOREIGN KEY ("seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_o_nas_v" ADD CONSTRAINT "_o_nas_v_version_seo_obrazek_id_media_id_fk" FOREIGN KEY ("version_seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "voucher" ADD CONSTRAINT "voucher_seo_obrazek_id_media_id_fk" FOREIGN KEY ("seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_voucher_v" ADD CONSTRAINT "_voucher_v_version_seo_obrazek_id_media_id_fk" FOREIGN KEY ("version_seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sklep" ADD CONSTRAINT "sklep_seo_obrazek_id_media_id_fk" FOREIGN KEY ("seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sklep_v" ADD CONSTRAINT "_sklep_v_version_seo_obrazek_id_media_id_fk" FOREIGN KEY ("version_seo_obrazek_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "podstrony_uslug_seo_seo_obrazek_idx" ON "podstrony_uslug" USING btree ("seo_obrazek_id");
  CREATE INDEX "_podstrony_uslug_v_version_seo_version_seo_obrazek_idx" ON "_podstrony_uslug_v" USING btree ("version_seo_obrazek_id");
  CREATE INDEX "strona_glowna_seo_seo_obrazek_idx" ON "strona_glowna" USING btree ("seo_obrazek_id");
  CREATE INDEX "_strona_glowna_v_version_seo_version_seo_obrazek_idx" ON "_strona_glowna_v" USING btree ("version_seo_obrazek_id");
  CREATE INDEX "o_nas_seo_seo_obrazek_idx" ON "o_nas" USING btree ("seo_obrazek_id");
  CREATE INDEX "_o_nas_v_version_seo_version_seo_obrazek_idx" ON "_o_nas_v" USING btree ("version_seo_obrazek_id");
  CREATE INDEX "voucher_seo_seo_obrazek_idx" ON "voucher" USING btree ("seo_obrazek_id");
  CREATE INDEX "_voucher_v_version_seo_version_seo_obrazek_idx" ON "_voucher_v" USING btree ("version_seo_obrazek_id");
  CREATE INDEX "sklep_seo_seo_obrazek_idx" ON "sklep" USING btree ("seo_obrazek_id");
  CREATE INDEX "_sklep_v_version_seo_version_seo_obrazek_idx" ON "_sklep_v" USING btree ("version_seo_obrazek_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "podstrony_uslug" DROP CONSTRAINT "podstrony_uslug_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "_podstrony_uslug_v" DROP CONSTRAINT "_podstrony_uslug_v_version_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "strona_glowna" DROP CONSTRAINT "strona_glowna_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "_strona_glowna_v" DROP CONSTRAINT "_strona_glowna_v_version_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "o_nas" DROP CONSTRAINT "o_nas_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "_o_nas_v" DROP CONSTRAINT "_o_nas_v_version_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "voucher" DROP CONSTRAINT "voucher_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "_voucher_v" DROP CONSTRAINT "_voucher_v_version_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "sklep" DROP CONSTRAINT "sklep_seo_obrazek_id_media_id_fk";
  
  ALTER TABLE "_sklep_v" DROP CONSTRAINT "_sklep_v_version_seo_obrazek_id_media_id_fk";
  
  DROP INDEX "podstrony_uslug_seo_seo_obrazek_idx";
  DROP INDEX "_podstrony_uslug_v_version_seo_version_seo_obrazek_idx";
  DROP INDEX "strona_glowna_seo_seo_obrazek_idx";
  DROP INDEX "_strona_glowna_v_version_seo_version_seo_obrazek_idx";
  DROP INDEX "o_nas_seo_seo_obrazek_idx";
  DROP INDEX "_o_nas_v_version_seo_version_seo_obrazek_idx";
  DROP INDEX "voucher_seo_seo_obrazek_idx";
  DROP INDEX "_voucher_v_version_seo_version_seo_obrazek_idx";
  DROP INDEX "sklep_seo_seo_obrazek_idx";
  DROP INDEX "_sklep_v_version_seo_version_seo_obrazek_idx";
  ALTER TABLE "podstrony_uslug" DROP COLUMN "seo_tytul";
  ALTER TABLE "podstrony_uslug" DROP COLUMN "seo_opis";
  ALTER TABLE "podstrony_uslug" DROP COLUMN "seo_obrazek_id";
  ALTER TABLE "_podstrony_uslug_v" DROP COLUMN "version_seo_tytul";
  ALTER TABLE "_podstrony_uslug_v" DROP COLUMN "version_seo_opis";
  ALTER TABLE "_podstrony_uslug_v" DROP COLUMN "version_seo_obrazek_id";
  ALTER TABLE "strona_glowna" DROP COLUMN "seo_tytul";
  ALTER TABLE "strona_glowna" DROP COLUMN "seo_opis";
  ALTER TABLE "strona_glowna" DROP COLUMN "seo_obrazek_id";
  ALTER TABLE "_strona_glowna_v" DROP COLUMN "version_seo_tytul";
  ALTER TABLE "_strona_glowna_v" DROP COLUMN "version_seo_opis";
  ALTER TABLE "_strona_glowna_v" DROP COLUMN "version_seo_obrazek_id";
  ALTER TABLE "o_nas" DROP COLUMN "seo_tytul";
  ALTER TABLE "o_nas" DROP COLUMN "seo_opis";
  ALTER TABLE "o_nas" DROP COLUMN "seo_obrazek_id";
  ALTER TABLE "_o_nas_v" DROP COLUMN "version_seo_tytul";
  ALTER TABLE "_o_nas_v" DROP COLUMN "version_seo_opis";
  ALTER TABLE "_o_nas_v" DROP COLUMN "version_seo_obrazek_id";
  ALTER TABLE "voucher" DROP COLUMN "seo_tytul";
  ALTER TABLE "voucher" DROP COLUMN "seo_opis";
  ALTER TABLE "voucher" DROP COLUMN "seo_obrazek_id";
  ALTER TABLE "_voucher_v" DROP COLUMN "version_seo_tytul";
  ALTER TABLE "_voucher_v" DROP COLUMN "version_seo_opis";
  ALTER TABLE "_voucher_v" DROP COLUMN "version_seo_obrazek_id";
  ALTER TABLE "sklep" DROP COLUMN "seo_tytul";
  ALTER TABLE "sklep" DROP COLUMN "seo_opis";
  ALTER TABLE "sklep" DROP COLUMN "seo_obrazek_id";
  ALTER TABLE "_sklep_v" DROP COLUMN "version_seo_tytul";
  ALTER TABLE "_sklep_v" DROP COLUMN "version_seo_opis";
  ALTER TABLE "_sklep_v" DROP COLUMN "version_seo_obrazek_id";`)
}
