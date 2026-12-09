CREATE TABLE "core"."rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" integer NOT NULL,
	"window_ends_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "core"."media" DROP CONSTRAINT "chk_media_size_bytes";--> statement-breakpoint
ALTER TABLE "core"."media" ADD COLUMN "data" "bytea" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."sessions" ADD COLUMN "token_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."users" ADD COLUMN "password_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."users" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."users" ADD COLUMN "last_login_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "uix_sessions_token_hash" ON "core"."sessions" USING btree ("token_hash");--> statement-breakpoint
ALTER TABLE "core"."media" ADD CONSTRAINT "chk_media_mime_type" CHECK ("core"."media"."mime_type" in ('image/jpeg', 'image/png', 'image/webp'));--> statement-breakpoint
ALTER TABLE "core"."media" ADD CONSTRAINT "chk_media_size_bytes" CHECK ("core"."media"."size_bytes" between 1 and 5242880);