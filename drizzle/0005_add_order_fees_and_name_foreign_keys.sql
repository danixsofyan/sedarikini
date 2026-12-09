CREATE TABLE "store"."order_fees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"fee_type" text NOT NULL,
	"label" text NOT NULL,
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_order_fees_fee_type" CHECK (fee_type in ('commission', 'service_fee', 'ams', 'voucher', 'other'))
);
--> statement-breakpoint
ALTER TABLE "core"."audit_logs" RENAME CONSTRAINT "audit_logs_actor_id_users_id_fk" TO "fk_audit_logs_actor_id";
--> statement-breakpoint
ALTER TABLE "core"."media" RENAME CONSTRAINT "media_created_by_users_id_fk" TO "fk_media_created_by";
--> statement-breakpoint
ALTER TABLE "core"."sessions" RENAME CONSTRAINT "sessions_user_id_users_id_fk" TO "fk_sessions_user_id";
--> statement-breakpoint
ALTER TABLE "blog"."post_products" RENAME CONSTRAINT "post_products_post_id_posts_id_fk" TO "fk_post_products_post_id";
--> statement-breakpoint
ALTER TABLE "blog"."post_products" RENAME CONSTRAINT "post_products_product_id_products_id_fk" TO "fk_post_products_product_id";
--> statement-breakpoint
ALTER TABLE "blog"."post_taxonomies" RENAME CONSTRAINT "post_taxonomies_post_id_posts_id_fk" TO "fk_post_taxonomies_post_id";
--> statement-breakpoint
ALTER TABLE "blog"."post_taxonomies" RENAME CONSTRAINT "post_taxonomies_taxonomy_id_taxonomies_id_fk" TO "fk_post_taxonomies_taxonomy_id";
--> statement-breakpoint
ALTER TABLE "blog"."posts" RENAME CONSTRAINT "posts_cover_media_id_media_id_fk" TO "fk_posts_cover_media_id";
--> statement-breakpoint
ALTER TABLE "blog"."posts" RENAME CONSTRAINT "posts_author_id_users_id_fk" TO "fk_posts_author_id";
--> statement-breakpoint
ALTER TABLE "blog"."posts" RENAME CONSTRAINT "posts_updated_by_users_id_fk" TO "fk_posts_updated_by";
--> statement-breakpoint
ALTER TABLE "store"."channel_listings" RENAME CONSTRAINT "channel_listings_channel_account_id_channel_accounts_id_fk" TO "fk_channel_listings_channel_account_id";
--> statement-breakpoint
ALTER TABLE "store"."channel_listings" RENAME CONSTRAINT "channel_listings_variant_id_product_variants_id_fk" TO "fk_channel_listings_variant_id";
--> statement-breakpoint
ALTER TABLE "store"."conversations" RENAME CONSTRAINT "conversations_channel_account_id_channel_accounts_id_fk" TO "fk_conversations_channel_account_id";
--> statement-breakpoint
ALTER TABLE "store"."conversations" RENAME CONSTRAINT "conversations_order_id_orders_id_fk" TO "fk_conversations_order_id";
--> statement-breakpoint
ALTER TABLE "store"."conversations" RENAME CONSTRAINT "conversations_assigned_to_users_id_fk" TO "fk_conversations_assigned_to";
--> statement-breakpoint
ALTER TABLE "store"."inventory_movements" RENAME CONSTRAINT "inventory_movements_variant_id_product_variants_id_fk" TO "fk_inventory_movements_variant_id";
--> statement-breakpoint
ALTER TABLE "store"."inventory_movements" RENAME CONSTRAINT "inventory_movements_created_by_users_id_fk" TO "fk_inventory_movements_created_by";
--> statement-breakpoint
ALTER TABLE "store"."messages" RENAME CONSTRAINT "messages_conversation_id_conversations_id_fk" TO "fk_messages_conversation_id";
--> statement-breakpoint
ALTER TABLE "store"."messages" RENAME CONSTRAINT "messages_author_id_users_id_fk" TO "fk_messages_author_id";
--> statement-breakpoint
ALTER TABLE "store"."order_items" RENAME CONSTRAINT "order_items_order_id_orders_id_fk" TO "fk_order_items_order_id";
--> statement-breakpoint
ALTER TABLE "store"."order_items" RENAME CONSTRAINT "order_items_variant_id_product_variants_id_fk" TO "fk_order_items_variant_id";
--> statement-breakpoint
ALTER TABLE "store"."orders" RENAME CONSTRAINT "orders_channel_account_id_channel_accounts_id_fk" TO "fk_orders_channel_account_id";
--> statement-breakpoint
ALTER TABLE "store"."payments" RENAME CONSTRAINT "payments_order_id_orders_id_fk" TO "fk_payments_order_id";
--> statement-breakpoint
ALTER TABLE "store"."product_images" RENAME CONSTRAINT "product_images_product_id_products_id_fk" TO "fk_product_images_product_id";
--> statement-breakpoint
ALTER TABLE "store"."product_images" RENAME CONSTRAINT "product_images_media_id_media_id_fk" TO "fk_product_images_media_id";
--> statement-breakpoint
ALTER TABLE "store"."product_variants" RENAME CONSTRAINT "product_variants_product_id_products_id_fk" TO "fk_product_variants_product_id";
--> statement-breakpoint
ALTER TABLE "store"."products" RENAME CONSTRAINT "products_created_by_users_id_fk" TO "fk_products_created_by";
--> statement-breakpoint
ALTER TABLE "store"."products" RENAME CONSTRAINT "products_updated_by_users_id_fk" TO "fk_products_updated_by";
--> statement-breakpoint
ALTER TABLE "store"."order_items" ADD COLUMN "unit_cost" bigint;
--> statement-breakpoint
ALTER TABLE "store"."orders" ADD COLUMN "marketplace_payload" jsonb;
--> statement-breakpoint
CREATE INDEX "idx_order_fees_order_id" ON "store"."order_fees" USING btree ("order_id");
--> statement-breakpoint
ALTER TABLE "store"."order_items" ADD CONSTRAINT "chk_order_items_unit_cost" CHECK ("store"."order_items"."unit_cost" is null or "store"."order_items"."unit_cost" >= 0);
--> statement-breakpoint
ALTER TABLE "store"."order_fees" ADD CONSTRAINT "fk_order_fees_order_id" FOREIGN KEY ("order_id") REFERENCES "store"."orders"("id") ON DELETE cascade ON UPDATE no action;
