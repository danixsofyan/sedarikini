CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE TABLE "store"."jne_areas" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "store"."jne_areas_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"province" text NOT NULL,
	"city" text NOT NULL,
	"district" text NOT NULL,
	"subdistrict" text NOT NULL,
	"zip_code" text NOT NULL,
	"tariff_code" text NOT NULL,
	"search" text GENERATED ALWAYS AS (lower(subdistrict || ' ' || district || ' ' || city || ' ' || province || ' ' || zip_code)) STORED NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store"."jne_origins" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "idx_jne_areas_search" ON "store"."jne_areas" USING gin ("search" gin_trgm_ops);