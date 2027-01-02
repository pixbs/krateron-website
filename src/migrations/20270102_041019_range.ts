import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "forms_blocks_range_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "forms_blocks_range_options_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "forms_blocks_range" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"width" numeric,
  	"required" boolean,
  	"block_name" varchar
  );
  
  CREATE TABLE "forms_blocks_range_locales" (
  	"label" varchar,
  	"help" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "forms_blocks_range_options" ADD CONSTRAINT "forms_blocks_range_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."forms_blocks_range"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "forms_blocks_range_options_locales" ADD CONSTRAINT "forms_blocks_range_options_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."forms_blocks_range_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "forms_blocks_range" ADD CONSTRAINT "forms_blocks_range_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."forms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "forms_blocks_range_locales" ADD CONSTRAINT "forms_blocks_range_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."forms_blocks_range"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "forms_blocks_range_options_order_idx" ON "forms_blocks_range_options" USING btree ("_order");
  CREATE INDEX "forms_blocks_range_options_parent_id_idx" ON "forms_blocks_range_options" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "forms_blocks_range_options_locales_parent_id_locale_unique" ON "forms_blocks_range_options_locales" USING btree ("_parent_id","_locale");
  CREATE INDEX "forms_blocks_range_order_idx" ON "forms_blocks_range" USING btree ("_order");
  CREATE INDEX "forms_blocks_range_parent_id_idx" ON "forms_blocks_range" USING btree ("_parent_id");
  CREATE INDEX "forms_blocks_range_path_idx" ON "forms_blocks_range" USING btree ("_path");
  CREATE UNIQUE INDEX "forms_blocks_range_locales_parent_id_locale_unique" ON "forms_blocks_range_locales" USING btree ("_parent_id","_locale");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "forms_blocks_range_options" CASCADE;
  DROP TABLE "forms_blocks_range_options_locales" CASCADE;
  DROP TABLE "forms_blocks_range" CASCADE;
  DROP TABLE "forms_blocks_range_locales" CASCADE;`)
}
