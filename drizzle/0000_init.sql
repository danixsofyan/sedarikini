CREATE SCHEMA "core";
--> statement-breakpoint
CREATE SCHEMA "blog";
--> statement-breakpoint
CREATE SCHEMA "store";
--> statement-breakpoint
CREATE TABLE "core"."accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "core"."audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"changes" jsonb,
	"ip_address" "inet",
	"request_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "core"."media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"alt" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_media_size_bytes" CHECK ("core"."media"."size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "core"."sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"impersonated_by" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "core"."settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "core"."users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'agent' NOT NULL,
	"banned" boolean DEFAULT false NOT NULL,
	"ban_reason" text,
	"ban_expires" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_users_role" CHECK (role in ('owner', 'admin', 'editor', 'agent'))
);
--> statement-breakpoint
CREATE TABLE "core"."verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blog"."post_products" (
	"post_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	CONSTRAINT "pk_post_products" PRIMARY KEY("post_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "blog"."post_taxonomies" (
	"post_id" uuid NOT NULL,
	"taxonomy_id" uuid NOT NULL,
	CONSTRAINT "pk_post_taxonomies" PRIMARY KEY("post_id","taxonomy_id")
);
--> statement-breakpoint
CREATE TABLE "blog"."posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"excerpt" text,
	"content_markdown" text DEFAULT '' NOT NULL,
	"content_html" text DEFAULT '' NOT NULL,
	"faq" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cover_media_id" uuid,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"meta_title" text,
	"meta_description" text,
	"author_id" text,
	"updated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_posts_status" CHECK (status in ('draft', 'scheduled', 'published')),
	CONSTRAINT "chk_posts_published_at" CHECK ("blog"."posts"."status" = 'draft' or "blog"."posts"."published_at" is not null),
	CONSTRAINT "chk_posts_meta_title" CHECK (char_length("blog"."posts"."meta_title") <= 60),
	CONSTRAINT "chk_posts_meta_description" CHECK (char_length("blog"."posts"."meta_description") <= 160)
);
--> statement-breakpoint
CREATE TABLE "blog"."taxonomies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_taxonomies_type" CHECK (type in ('category', 'tag'))
);
--> statement-breakpoint
CREATE TABLE "store"."channel_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" text NOT NULL,
	"external_shop_id" text NOT NULL,
	"shop_name" text NOT NULL,
	"access_token_enc" text,
	"refresh_token_enc" text,
	"token_expires_at" timestamp with time zone,
	"status" text DEFAULT 'disconnected' NOT NULL,
	"last_synced_at" timestamp with time zone,
	"sync_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_channel_accounts_channel" CHECK (channel in ('shopee', 'tiktok')),
	CONSTRAINT "chk_channel_accounts_status" CHECK (status in ('connected', 'expired', 'disconnected', 'error'))
);
--> statement-breakpoint
CREATE TABLE "store"."channel_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" text NOT NULL,
	"event_key" text NOT NULL,
	"event_type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"processed_at" timestamp with time zone,
	"error" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_channel_events_channel" CHECK (channel in ('shopee', 'tiktok'))
);
--> statement-breakpoint
CREATE TABLE "store"."channel_listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel_account_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"external_item_id" text NOT NULL,
	"external_model_id" text DEFAULT '' NOT NULL,
	"last_pushed_stock" integer,
	"last_pushed_at" timestamp with time zone,
	"sync_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store"."conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" text NOT NULL,
	"channel_account_id" uuid,
	"external_conversation_id" text,
	"visitor_id" text,
	"customer_name" text,
	"order_id" uuid,
	"status" text DEFAULT 'open' NOT NULL,
	"is_bot_active" boolean DEFAULT true NOT NULL,
	"assigned_to" text,
	"unread_count" integer DEFAULT 0 NOT NULL,
	"last_message_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_conversations_channel" CHECK (channel in ('web', 'shopee', 'tiktok', 'whatsapp')),
	CONSTRAINT "chk_conversations_status" CHECK (status in ('open', 'pending', 'closed')),
	CONSTRAINT "chk_conversations_unread_count" CHECK ("store"."conversations"."unread_count" >= 0),
	CONSTRAINT "chk_conversations_identity" CHECK ("store"."conversations"."visitor_id" is not null or "store"."conversations"."external_conversation_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "store"."inventory_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"variant_id" uuid NOT NULL,
	"qty_change" integer NOT NULL,
	"qty_after" integer NOT NULL,
	"reason" text NOT NULL,
	"channel" text,
	"reference" text,
	"note" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_inventory_movements_reason" CHECK (reason in ('order', 'cancel', 'restock', 'adjustment', 'marketplace')),
	CONSTRAINT "chk_inventory_movements_channel" CHECK (channel in ('web', 'shopee', 'tiktok')),
	CONSTRAINT "chk_inventory_movements_qty_change" CHECK ("store"."inventory_movements"."qty_change" <> 0),
	CONSTRAINT "chk_inventory_movements_qty_after" CHECK ("store"."inventory_movements"."qty_after" >= 0)
);
--> statement-breakpoint
CREATE TABLE "store"."messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender" text NOT NULL,
	"author_id" text,
	"body" text NOT NULL,
	"attachments" jsonb,
	"external_message_id" text,
	"delivery_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_messages_sender" CHECK (sender in ('customer', 'bot', 'agent', 'system')),
	CONSTRAINT "chk_messages_body" CHECK (char_length("store"."messages"."body") between 1 and 4000)
);
--> statement-breakpoint
CREATE TABLE "store"."order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"variant_id" uuid,
	"product_name" text NOT NULL,
	"variant_name" text NOT NULL,
	"sku" text NOT NULL,
	"unit_price" bigint NOT NULL,
	"qty" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_order_items_qty" CHECK ("store"."order_items"."qty" > 0),
	CONSTRAINT "chk_order_items_unit_price" CHECK ("store"."order_items"."unit_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "store"."orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"channel" text DEFAULT 'web' NOT NULL,
	"channel_account_id" uuid,
	"external_order_id" text,
	"status" text DEFAULT 'pending_payment' NOT NULL,
	"customer_name" text NOT NULL,
	"customer_email" text,
	"customer_phone_enc" text,
	"shipping_address_enc" text,
	"shipping_city" text,
	"shipping_postal_code" text,
	"shipping_courier" text,
	"shipping_service" text,
	"tracking_number" text,
	"subtotal" bigint NOT NULL,
	"shipping_cost" bigint DEFAULT 0 NOT NULL,
	"discount" bigint DEFAULT 0 NOT NULL,
	"total" bigint NOT NULL,
	"note" text,
	"visitor_id" text,
	"paid_at" timestamp with time zone,
	"shipped_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_orders_channel" CHECK (channel in ('web', 'shopee', 'tiktok')),
	CONSTRAINT "chk_orders_status" CHECK (status in ('pending_payment', 'paid', 'processing', 'shipped', 'completed', 'cancelled', 'expired')),
	CONSTRAINT "chk_orders_amounts" CHECK ("store"."orders"."subtotal" >= 0 and "store"."orders"."shipping_cost" >= 0 and "store"."orders"."discount" >= 0),
	CONSTRAINT "chk_orders_total" CHECK ("store"."orders"."total" = "store"."orders"."subtotal" + "store"."orders"."shipping_cost" - "store"."orders"."discount"),
	CONSTRAINT "chk_orders_marketplace_ref" CHECK ("store"."orders"."channel" = 'web' or ("store"."orders"."channel_account_id" is not null and "store"."orders"."external_order_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "store"."payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"provider" text DEFAULT 'midtrans' NOT NULL,
	"provider_transaction_id" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"method" text,
	"gross_amount" bigint NOT NULL,
	"redirect_url" text,
	"last_notification" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_payments_status" CHECK (status in ('pending', 'settlement', 'capture', 'deny', 'cancel', 'expire', 'refund', 'failure')),
	CONSTRAINT "chk_payments_gross_amount" CHECK ("store"."payments"."gross_amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "store"."product_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"alt" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store"."product_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"sku" text NOT NULL,
	"name" text NOT NULL,
	"price" bigint NOT NULL,
	"compare_at_price" bigint,
	"stock_qty" integer DEFAULT 0 NOT NULL,
	"weight_grams" integer NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_product_variants_price" CHECK ("store"."product_variants"."price" >= 0),
	CONSTRAINT "chk_product_variants_compare_at_price" CHECK ("store"."product_variants"."compare_at_price" > "store"."product_variants"."price"),
	CONSTRAINT "chk_product_variants_stock_qty" CHECK ("store"."product_variants"."stock_qty" >= 0),
	CONSTRAINT "chk_product_variants_weight_grams" CHECK ("store"."product_variants"."weight_grams" > 0)
);
--> statement-breakpoint
CREATE TABLE "store"."products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"summary" text,
	"description_markdown" text DEFAULT '' NOT NULL,
	"description_html" text DEFAULT '' NOT NULL,
	"category" text,
	"specs" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"faq" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"meta_title" text,
	"meta_description" text,
	"created_by" text,
	"updated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_products_status" CHECK (status in ('draft', 'active', 'archived')),
	CONSTRAINT "chk_products_meta_title" CHECK (char_length("store"."products"."meta_title") <= 60),
	CONSTRAINT "chk_products_meta_description" CHECK (char_length("store"."products"."meta_description") <= 160)
);
--> statement-breakpoint
ALTER TABLE "core"."accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."media" ADD CONSTRAINT "media_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog"."post_products" ADD CONSTRAINT "post_products_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "blog"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog"."post_products" ADD CONSTRAINT "post_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "store"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog"."post_taxonomies" ADD CONSTRAINT "post_taxonomies_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "blog"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog"."post_taxonomies" ADD CONSTRAINT "post_taxonomies_taxonomy_id_taxonomies_id_fk" FOREIGN KEY ("taxonomy_id") REFERENCES "blog"."taxonomies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog"."posts" ADD CONSTRAINT "posts_cover_media_id_media_id_fk" FOREIGN KEY ("cover_media_id") REFERENCES "core"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog"."posts" ADD CONSTRAINT "posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog"."posts" ADD CONSTRAINT "posts_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."channel_listings" ADD CONSTRAINT "channel_listings_channel_account_id_channel_accounts_id_fk" FOREIGN KEY ("channel_account_id") REFERENCES "store"."channel_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."channel_listings" ADD CONSTRAINT "channel_listings_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "store"."product_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."conversations" ADD CONSTRAINT "conversations_channel_account_id_channel_accounts_id_fk" FOREIGN KEY ("channel_account_id") REFERENCES "store"."channel_accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."conversations" ADD CONSTRAINT "conversations_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "store"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."conversations" ADD CONSTRAINT "conversations_assigned_to_users_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."inventory_movements" ADD CONSTRAINT "inventory_movements_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "store"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."inventory_movements" ADD CONSTRAINT "inventory_movements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "store"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."messages" ADD CONSTRAINT "messages_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "store"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."order_items" ADD CONSTRAINT "order_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "store"."product_variants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."orders" ADD CONSTRAINT "orders_channel_account_id_channel_accounts_id_fk" FOREIGN KEY ("channel_account_id") REFERENCES "store"."channel_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "store"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."product_images" ADD CONSTRAINT "product_images_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "store"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."product_images" ADD CONSTRAINT "product_images_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "core"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "store"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."products" ADD CONSTRAINT "products_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store"."products" ADD CONSTRAINT "products_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "core"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_accounts_user_id" ON "core"."accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_entity" ON "core"."audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_actor_id" ON "core"."audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_created_at" ON "core"."audit_logs" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "uix_media_storage_key" ON "core"."media" USING btree ("storage_key");--> statement-breakpoint
CREATE INDEX "idx_media_created_by" ON "core"."media" USING btree ("created_by");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_sessions_token" ON "core"."sessions" USING btree ("token");--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id" ON "core"."sessions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_users_email" ON "core"."users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "idx_verifications_identifier" ON "core"."verifications" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "idx_post_products_product_id" ON "blog"."post_products" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_post_taxonomies_taxonomy_id" ON "blog"."post_taxonomies" USING btree ("taxonomy_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_posts_slug" ON "blog"."posts" USING btree ("slug") WHERE "blog"."posts"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_posts_status_published_at" ON "blog"."posts" USING btree ("status","published_at" DESC NULLS LAST) WHERE "blog"."posts"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_posts_author_id" ON "blog"."posts" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "idx_posts_updated_by" ON "blog"."posts" USING btree ("updated_by");--> statement-breakpoint
CREATE INDEX "idx_posts_cover_media_id" ON "blog"."posts" USING btree ("cover_media_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_taxonomies_type_slug" ON "blog"."taxonomies" USING btree ("type","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_channel_accounts_channel_shop" ON "store"."channel_accounts" USING btree ("channel","external_shop_id") WHERE "store"."channel_accounts"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "uix_channel_events_channel_key" ON "store"."channel_events" USING btree ("channel","event_key");--> statement-breakpoint
CREATE INDEX "idx_channel_events_pending" ON "store"."channel_events" USING btree ("created_at") WHERE "store"."channel_events"."processed_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "uix_channel_listings_external" ON "store"."channel_listings" USING btree ("channel_account_id","external_item_id","external_model_id");--> statement-breakpoint
CREATE INDEX "idx_channel_listings_variant_id" ON "store"."channel_listings" USING btree ("variant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_conversations_channel_external" ON "store"."conversations" USING btree ("channel","external_conversation_id") WHERE "store"."conversations"."external_conversation_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_conversations_inbox" ON "store"."conversations" USING btree ("status","last_message_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_conversations_visitor_id" ON "store"."conversations" USING btree ("visitor_id");--> statement-breakpoint
CREATE INDEX "idx_conversations_channel_account_id" ON "store"."conversations" USING btree ("channel_account_id");--> statement-breakpoint
CREATE INDEX "idx_conversations_order_id" ON "store"."conversations" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_conversations_assigned_to" ON "store"."conversations" USING btree ("assigned_to");--> statement-breakpoint
CREATE INDEX "idx_inventory_movements_variant_id" ON "store"."inventory_movements" USING btree ("variant_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_inventory_movements_created_by" ON "store"."inventory_movements" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "idx_messages_conversation_id" ON "store"."messages" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_messages_author_id" ON "store"."messages" USING btree ("author_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_messages_conversation_external" ON "store"."messages" USING btree ("conversation_id","external_message_id") WHERE "store"."messages"."external_message_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_order_items_order_id" ON "store"."order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_order_items_variant_id" ON "store"."order_items" USING btree ("variant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_orders_code" ON "store"."orders" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_orders_channel_external" ON "store"."orders" USING btree ("channel","external_order_id") WHERE "store"."orders"."external_order_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_orders_status_created_at" ON "store"."orders" USING btree ("status","created_at" DESC NULLS LAST) WHERE "store"."orders"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_orders_channel_account_id" ON "store"."orders" USING btree ("channel_account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_payments_order_provider" ON "store"."payments" USING btree ("order_id","provider");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_payments_provider_transaction" ON "store"."payments" USING btree ("provider","provider_transaction_id") WHERE "store"."payments"."provider_transaction_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_product_images_product_id" ON "store"."product_images" USING btree ("product_id","sort_order");--> statement-breakpoint
CREATE INDEX "idx_product_images_media_id" ON "store"."product_images" USING btree ("media_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_product_variants_sku" ON "store"."product_variants" USING btree ("sku") WHERE "store"."product_variants"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_product_variants_product_id" ON "store"."product_variants" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uix_products_slug" ON "store"."products" USING btree ("slug") WHERE "store"."products"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_products_status" ON "store"."products" USING btree ("status") WHERE "store"."products"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_products_created_by" ON "store"."products" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "idx_products_updated_by" ON "store"."products" USING btree ("updated_by");