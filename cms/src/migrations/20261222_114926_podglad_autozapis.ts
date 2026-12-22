import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_uzytkownicy_rola" ADD VALUE 'podglad';
  ALTER TABLE "_oferty_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "_paski_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "_realizacje_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "_podstrony_uslug_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "_strona_glowna_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "_o_nas_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "_voucher_v" ADD COLUMN "autosave" boolean;
  ALTER TABLE "_sklep_v" ADD COLUMN "autosave" boolean;
  CREATE INDEX "_oferty_v_autosave_idx" ON "_oferty_v" USING btree ("autosave");
  CREATE INDEX "_paski_v_autosave_idx" ON "_paski_v" USING btree ("autosave");
  CREATE INDEX "_realizacje_v_autosave_idx" ON "_realizacje_v" USING btree ("autosave");
  CREATE INDEX "_podstrony_uslug_v_autosave_idx" ON "_podstrony_uslug_v" USING btree ("autosave");
  CREATE INDEX "_strona_glowna_v_autosave_idx" ON "_strona_glowna_v" USING btree ("autosave");
  CREATE INDEX "_o_nas_v_autosave_idx" ON "_o_nas_v" USING btree ("autosave");
  CREATE INDEX "_voucher_v_autosave_idx" ON "_voucher_v" USING btree ("autosave");
  CREATE INDEX "_sklep_v_autosave_idx" ON "_sklep_v" USING btree ("autosave");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "uzytkownicy" ALTER COLUMN "rola" SET DATA TYPE text;
  ALTER TABLE "uzytkownicy" ALTER COLUMN "rola" SET DEFAULT 'redaktor'::text;
  DROP TYPE "public"."enum_uzytkownicy_rola";
  CREATE TYPE "public"."enum_uzytkownicy_rola" AS ENUM('wlasciciel', 'redaktor', 'strona');
  ALTER TABLE "uzytkownicy" ALTER COLUMN "rola" SET DEFAULT 'redaktor'::"public"."enum_uzytkownicy_rola";
  ALTER TABLE "uzytkownicy" ALTER COLUMN "rola" SET DATA TYPE "public"."enum_uzytkownicy_rola" USING "rola"::"public"."enum_uzytkownicy_rola";
  DROP INDEX "_oferty_v_autosave_idx";
  DROP INDEX "_paski_v_autosave_idx";
  DROP INDEX "_realizacje_v_autosave_idx";
  DROP INDEX "_podstrony_uslug_v_autosave_idx";
  DROP INDEX "_strona_glowna_v_autosave_idx";
  DROP INDEX "_o_nas_v_autosave_idx";
  DROP INDEX "_voucher_v_autosave_idx";
  DROP INDEX "_sklep_v_autosave_idx";
  ALTER TABLE "_oferty_v" DROP COLUMN "autosave";
  ALTER TABLE "_paski_v" DROP COLUMN "autosave";
  ALTER TABLE "_realizacje_v" DROP COLUMN "autosave";
  ALTER TABLE "_podstrony_uslug_v" DROP COLUMN "autosave";
  ALTER TABLE "_strona_glowna_v" DROP COLUMN "autosave";
  ALTER TABLE "_o_nas_v" DROP COLUMN "autosave";
  ALTER TABLE "_voucher_v" DROP COLUMN "autosave";
  ALTER TABLE "_sklep_v" DROP COLUMN "autosave";`)
}
