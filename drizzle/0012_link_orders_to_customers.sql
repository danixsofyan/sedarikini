ALTER TABLE "store"."orders" ADD COLUMN "customer_id" uuid;--> statement-breakpoint
ALTER TABLE "store"."orders" ADD CONSTRAINT "fk_orders_customer_id" FOREIGN KEY ("customer_id") REFERENCES "store"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_orders_customer_id" ON "store"."orders" USING btree ("customer_id");