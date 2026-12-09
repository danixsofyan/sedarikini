ALTER TABLE "core"."accounts" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "core"."verifications" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "core"."accounts" CASCADE;--> statement-breakpoint
DROP TABLE "core"."verifications" CASCADE;--> statement-breakpoint
DROP INDEX "core"."uix_sessions_token";--> statement-breakpoint
ALTER TABLE "core"."sessions" DROP COLUMN "token";--> statement-breakpoint
ALTER TABLE "core"."sessions" DROP COLUMN "impersonated_by";--> statement-breakpoint
ALTER TABLE "core"."users" DROP COLUMN "email_verified";--> statement-breakpoint
ALTER TABLE "core"."users" DROP COLUMN "image";--> statement-breakpoint
ALTER TABLE "core"."users" DROP COLUMN "banned";--> statement-breakpoint
ALTER TABLE "core"."users" DROP COLUMN "ban_reason";--> statement-breakpoint
ALTER TABLE "core"."users" DROP COLUMN "ban_expires";