ALTER TABLE "store"."orders" ADD COLUMN "customer_email_enc" text;--> statement-breakpoint
ALTER TABLE "store"."orders" ADD COLUMN "customer_email_hash" text;--> statement-breakpoint
ALTER TABLE "store"."orders" ADD COLUMN "customer_phone_hash" text;--> statement-breakpoint
CREATE INDEX "idx_orders_customer_email_hash" ON "store"."orders" USING btree ("customer_email_hash");--> statement-breakpoint
CREATE INDEX "idx_orders_customer_phone_hash" ON "store"."orders" USING btree ("customer_phone_hash");