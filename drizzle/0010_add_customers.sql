CREATE TABLE "store"."customer_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store"."customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"google_sub" text NOT NULL,
	"email_enc" text NOT NULL,
	"email_hash" text NOT NULL,
	"name" text NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "store"."customer_sessions" ADD CONSTRAINT "fk_customer_sessions_customer_id" FOREIGN KEY ("customer_id") REFERENCES "store"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uix_customer_sessions_token_hash" ON "store"."customer_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "idx_customer_sessions_customer_id" ON "store"."customer_sessions" USING btree ("customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_customers_google_sub" ON "store"."customers" USING btree ("google_sub");--> statement-breakpoint
CREATE INDEX "idx_customers_email_hash" ON "store"."customers" USING btree ("email_hash");