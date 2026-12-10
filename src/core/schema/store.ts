import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { id, inList, lifecycle, rupiah, timestamps, tz } from './columns'
import { media, users } from './core'
import type { FaqItem } from './blog'

export const storeSchema = pgSchema('store')

export const PRODUCT_STATUSES = ['draft', 'active', 'archived'] as const
export const SALES_CHANNELS = ['web', 'shopee', 'tiktok'] as const
export const MARKETPLACE_CHANNELS = ['shopee', 'tiktok'] as const
export const CHAT_CHANNELS = ['web', 'shopee', 'tiktok', 'whatsapp'] as const
export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'completed',
  'cancelled',
  'expired',
] as const
export const ORDER_FEE_TYPES = ['commission', 'service_fee', 'ams', 'voucher', 'other'] as const
export const PAYMENT_STATUSES = [
  'pending',
  'settlement',
  'capture',
  'deny',
  'cancel',
  'expire',
  'refund',
  'failure',
] as const
export const MOVEMENT_REASONS = ['order', 'cancel', 'restock', 'adjustment', 'marketplace'] as const
export const ACCOUNT_STATUSES = ['connected', 'expired', 'disconnected', 'error'] as const
export const CONVERSATION_STATUSES = ['open', 'pending', 'closed'] as const
export const MESSAGE_SENDERS = ['customer', 'bot', 'agent', 'system'] as const

export type ProductSpecs = Record<string, string>

const statusCheck = (name: string, column: string, values: readonly string[]) =>
  check(name, sql.raw(`${column} in (${inList(values)})`))

export const products = storeSchema.table(
  'products',
  {
    ...id,
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    summary: text('summary'),
    descriptionMarkdown: text('description_markdown').notNull().default(''),
    descriptionHtml: text('description_html').notNull().default(''),
    category: text('category'),
    specs: jsonb('specs').$type<ProductSpecs>().notNull().default({}),
    faq: jsonb('faq').$type<FaqItem[]>().notNull().default([]),
    status: text('status', { enum: PRODUCT_STATUSES }).notNull().default('draft'),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    createdBy: text('created_by'),
    updatedBy: text('updated_by'),
    ...lifecycle,
  },
  (t) => [
    foreignKey({
      name: 'fk_products_created_by',
      columns: [t.createdBy],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_products_updated_by',
      columns: [t.updatedBy],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    uniqueIndex('uix_products_slug')
      .on(t.slug)
      .where(sql`${t.deletedAt} is null`),
    index('idx_products_status')
      .on(t.status)
      .where(sql`${t.deletedAt} is null`),
    index('idx_products_created_by').on(t.createdBy),
    index('idx_products_updated_by').on(t.updatedBy),
    statusCheck('chk_products_status', 'status', PRODUCT_STATUSES),
    check('chk_products_meta_title', sql`char_length(${t.metaTitle}) <= 60`),
    check('chk_products_meta_description', sql`char_length(${t.metaDescription}) <= 160`),
  ]
)

export const productVariants = storeSchema.table(
  'product_variants',
  {
    ...id,
    productId: uuid('product_id').notNull(),
    sku: text('sku').notNull(),
    name: text('name').notNull(),
    price: rupiah('price').notNull(),
    compareAtPrice: rupiah('compare_at_price'),
    unitCost: rupiah('unit_cost'),
    stockQty: integer('stock_qty').notNull().default(0),
    weightGrams: integer('weight_grams').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    ...lifecycle,
  },
  (t) => [
    foreignKey({
      name: 'fk_product_variants_product_id',
      columns: [t.productId],
      foreignColumns: [products.id],
    }).onDelete('cascade'),
    uniqueIndex('uix_product_variants_sku')
      .on(t.sku)
      .where(sql`${t.deletedAt} is null`),
    index('idx_product_variants_product_id').on(t.productId),
    check('chk_product_variants_price', sql`${t.price} >= 0`),
    check('chk_product_variants_compare_at_price', sql`${t.compareAtPrice} > ${t.price}`),
    check('chk_product_variants_stock_qty', sql`${t.stockQty} >= 0`),
    check('chk_product_variants_unit_cost', sql`${t.unitCost} is null or ${t.unitCost} >= 0`),
    check('chk_product_variants_weight_grams', sql`${t.weightGrams} > 0`),
  ]
)

export const productImages = storeSchema.table(
  'product_images',
  {
    ...id,
    productId: uuid('product_id').notNull(),
    mediaId: uuid('media_id').notNull(),
    alt: text('alt').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'fk_product_images_product_id',
      columns: [t.productId],
      foreignColumns: [products.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_product_images_media_id',
      columns: [t.mediaId],
      foreignColumns: [media.id],
    }).onDelete('restrict'),
    index('idx_product_images_product_id').on(t.productId, t.sortOrder),
    index('idx_product_images_media_id').on(t.mediaId),
  ]
)

export const inventoryMovements = storeSchema.table(
  'inventory_movements',
  {
    ...id,
    variantId: uuid('variant_id').notNull(),
    qtyChange: integer('qty_change').notNull(),
    qtyAfter: integer('qty_after').notNull(),
    reason: text('reason', { enum: MOVEMENT_REASONS }).notNull(),
    channel: text('channel', { enum: SALES_CHANNELS }),
    reference: text('reference'),
    note: text('note'),
    createdBy: text('created_by'),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'fk_inventory_movements_variant_id',
      columns: [t.variantId],
      foreignColumns: [productVariants.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'fk_inventory_movements_created_by',
      columns: [t.createdBy],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    index('idx_inventory_movements_variant_id').on(t.variantId, t.createdAt.desc()),
    index('idx_inventory_movements_created_by').on(t.createdBy),
    statusCheck('chk_inventory_movements_reason', 'reason', MOVEMENT_REASONS),
    statusCheck('chk_inventory_movements_channel', 'channel', SALES_CHANNELS),
    check('chk_inventory_movements_qty_change', sql`${t.qtyChange} <> 0`),
    check('chk_inventory_movements_qty_after', sql`${t.qtyAfter} >= 0`),
  ]
)

export const channelAccounts = storeSchema.table(
  'channel_accounts',
  {
    ...id,
    channel: text('channel', { enum: MARKETPLACE_CHANNELS }).notNull(),
    externalShopId: text('external_shop_id').notNull(),
    shopName: text('shop_name').notNull(),
    accessTokenEnc: text('access_token_enc'),
    refreshTokenEnc: text('refresh_token_enc'),
    tokenExpiresAt: tz('token_expires_at'),
    status: text('status', { enum: ACCOUNT_STATUSES }).notNull().default('disconnected'),
    lastSyncedAt: tz('last_synced_at'),
    syncError: text('sync_error'),
    ...lifecycle,
  },
  (t) => [
    uniqueIndex('uix_channel_accounts_channel_shop')
      .on(t.channel, t.externalShopId)
      .where(sql`${t.deletedAt} is null`),
    statusCheck('chk_channel_accounts_channel', 'channel', MARKETPLACE_CHANNELS),
    statusCheck('chk_channel_accounts_status', 'status', ACCOUNT_STATUSES),
  ]
)

export const channelListings = storeSchema.table(
  'channel_listings',
  {
    ...id,
    channelAccountId: uuid('channel_account_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    externalItemId: text('external_item_id').notNull(),
    externalModelId: text('external_model_id').notNull().default(''),
    lastPushedStock: integer('last_pushed_stock'),
    lastPushedAt: tz('last_pushed_at'),
    syncError: text('sync_error'),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: 'fk_channel_listings_channel_account_id',
      columns: [t.channelAccountId],
      foreignColumns: [channelAccounts.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_channel_listings_variant_id',
      columns: [t.variantId],
      foreignColumns: [productVariants.id],
    }).onDelete('cascade'),
    uniqueIndex('uix_channel_listings_external').on(
      t.channelAccountId,
      t.externalItemId,
      t.externalModelId
    ),
    index('idx_channel_listings_variant_id').on(t.variantId),
  ]
)

export const channelEvents = storeSchema.table(
  'channel_events',
  {
    ...id,
    channel: text('channel', { enum: MARKETPLACE_CHANNELS }).notNull(),
    eventKey: text('event_key').notNull(),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').notNull(),
    processedAt: tz('processed_at'),
    error: text('error'),
    attempts: integer('attempts').notNull().default(0),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uix_channel_events_channel_key').on(t.channel, t.eventKey),
    index('idx_channel_events_pending')
      .on(t.createdAt)
      .where(sql`${t.processedAt} is null`),
    statusCheck('chk_channel_events_channel', 'channel', MARKETPLACE_CHANNELS),
  ]
)

export const orders = storeSchema.table(
  'orders',
  {
    ...id,
    code: text('code').notNull(),
    channel: text('channel', { enum: SALES_CHANNELS }).notNull().default('web'),
    channelAccountId: uuid('channel_account_id'),
    externalOrderId: text('external_order_id'),
    status: text('status', { enum: ORDER_STATUSES }).notNull().default('pending_payment'),
    customerId: uuid('customer_id'),
    customerName: text('customer_name').notNull(),
    /** Legacy plain-text email; the daily cron moves it into `customerEmailEnc`. */
    customerEmail: text('customer_email'),
    customerEmailEnc: text('customer_email_enc'),
    customerEmailHash: text('customer_email_hash'),
    customerPhoneEnc: text('customer_phone_enc'),
    customerPhoneHash: text('customer_phone_hash'),
    shippingAddressEnc: text('shipping_address_enc'),
    shippingCity: text('shipping_city'),
    shippingPostalCode: text('shipping_postal_code'),
    shippingCourier: text('shipping_courier'),
    shippingService: text('shipping_service'),
    trackingNumber: text('tracking_number'),
    subtotal: rupiah('subtotal').notNull(),
    shippingCost: rupiah('shipping_cost').notNull().default(0),
    discount: rupiah('discount').notNull().default(0),
    total: rupiah('total').notNull(),
    note: text('note'),
    marketplacePayload: jsonb('marketplace_payload'),
    visitorId: text('visitor_id'),
    idempotencyKey: uuid('idempotency_key'),
    paidAt: tz('paid_at'),
    shippedAt: tz('shipped_at'),
    cancelledAt: tz('cancelled_at'),
    ...lifecycle,
  },
  (t) => [
    foreignKey({
      name: 'fk_orders_channel_account_id',
      columns: [t.channelAccountId],
      foreignColumns: [channelAccounts.id],
    }).onDelete('restrict'),
    uniqueIndex('uix_orders_code').on(t.code),
    uniqueIndex('uix_orders_idempotency_key')
      .on(t.idempotencyKey)
      .where(sql`${t.idempotencyKey} is not null`),
    uniqueIndex('uix_orders_channel_external')
      .on(t.channel, t.externalOrderId)
      .where(sql`${t.externalOrderId} is not null`),
    index('idx_orders_status_created_at')
      .on(t.status, t.createdAt.desc())
      .where(sql`${t.deletedAt} is null`),
    index('idx_orders_channel_account_id').on(t.channelAccountId),
    foreignKey({
      name: 'fk_orders_customer_id',
      columns: [t.customerId],
      foreignColumns: [customers.id],
    }).onDelete('set null'),
    index('idx_orders_customer_id').on(t.customerId),
    index('idx_orders_customer_email_hash').on(t.customerEmailHash),
    index('idx_orders_customer_phone_hash').on(t.customerPhoneHash),
    statusCheck('chk_orders_channel', 'channel', SALES_CHANNELS),
    statusCheck('chk_orders_status', 'status', ORDER_STATUSES),
    check(
      'chk_orders_amounts',
      sql`${t.subtotal} >= 0 and ${t.shippingCost} >= 0 and ${t.discount} >= 0`
    ),
    check('chk_orders_total', sql`${t.total} = ${t.subtotal} + ${t.shippingCost} - ${t.discount}`),
    check(
      'chk_orders_marketplace_ref',
      sql`${t.channel} = 'web' or (${t.channelAccountId} is not null and ${t.externalOrderId} is not null)`
    ),
  ]
)

export const orderItems = storeSchema.table(
  'order_items',
  {
    ...id,
    orderId: uuid('order_id').notNull(),
    variantId: uuid('variant_id'),
    productName: text('product_name').notNull(),
    variantName: text('variant_name').notNull(),
    sku: text('sku').notNull(),
    unitPrice: rupiah('unit_price').notNull(),
    unitCost: rupiah('unit_cost'),
    qty: integer('qty').notNull(),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'fk_order_items_order_id',
      columns: [t.orderId],
      foreignColumns: [orders.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_order_items_variant_id',
      columns: [t.variantId],
      foreignColumns: [productVariants.id],
    }).onDelete('set null'),
    index('idx_order_items_order_id').on(t.orderId),
    index('idx_order_items_variant_id').on(t.variantId),
    check('chk_order_items_qty', sql`${t.qty} > 0`),
    check('chk_order_items_unit_price', sql`${t.unitPrice} >= 0`),
    check('chk_order_items_unit_cost', sql`${t.unitCost} is null or ${t.unitCost} >= 0`),
  ]
)

export const orderFees = storeSchema.table(
  'order_fees',
  {
    ...id,
    orderId: uuid('order_id').notNull(),
    feeType: text('fee_type', { enum: ORDER_FEE_TYPES }).notNull(),
    label: text('label').notNull(),
    amount: rupiah('amount').notNull(),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'fk_order_fees_order_id',
      columns: [t.orderId],
      foreignColumns: [orders.id],
    }).onDelete('cascade'),
    index('idx_order_fees_order_id').on(t.orderId),
    statusCheck('chk_order_fees_fee_type', 'fee_type', ORDER_FEE_TYPES),
  ]
)

export const payments = storeSchema.table(
  'payments',
  {
    ...id,
    orderId: uuid('order_id').notNull(),
    provider: text('provider').notNull().default('midtrans'),
    providerTransactionId: text('provider_transaction_id'),
    status: text('status', { enum: PAYMENT_STATUSES }).notNull().default('pending'),
    method: text('method'),
    grossAmount: rupiah('gross_amount').notNull(),
    redirectUrl: text('redirect_url'),
    lastNotification: jsonb('last_notification'),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: 'fk_payments_order_id',
      columns: [t.orderId],
      foreignColumns: [orders.id],
    }).onDelete('restrict'),
    uniqueIndex('uix_payments_order_provider').on(t.orderId, t.provider),
    uniqueIndex('uix_payments_provider_transaction')
      .on(t.provider, t.providerTransactionId)
      .where(sql`${t.providerTransactionId} is not null`),
    statusCheck('chk_payments_status', 'status', PAYMENT_STATUSES),
    check('chk_payments_gross_amount', sql`${t.grossAmount} > 0`),
  ]
)

export const conversations = storeSchema.table(
  'conversations',
  {
    ...id,
    channel: text('channel', { enum: CHAT_CHANNELS }).notNull(),
    channelAccountId: uuid('channel_account_id'),
    externalConversationId: text('external_conversation_id'),
    visitorId: text('visitor_id'),
    customerName: text('customer_name'),
    orderId: uuid('order_id'),
    status: text('status', { enum: CONVERSATION_STATUSES }).notNull().default('open'),
    isBotActive: boolean('is_bot_active').notNull().default(true),
    assignedTo: text('assigned_to'),
    unreadCount: integer('unread_count').notNull().default(0),
    lastMessageAt: tz('last_message_at').notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: 'fk_conversations_channel_account_id',
      columns: [t.channelAccountId],
      foreignColumns: [channelAccounts.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_conversations_order_id',
      columns: [t.orderId],
      foreignColumns: [orders.id],
    }).onDelete('set null'),
    foreignKey({
      name: 'fk_conversations_assigned_to',
      columns: [t.assignedTo],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    uniqueIndex('uix_conversations_channel_external')
      .on(t.channel, t.externalConversationId)
      .where(sql`${t.externalConversationId} is not null`),
    index('idx_conversations_inbox').on(t.status, t.lastMessageAt.desc()),
    index('idx_conversations_visitor_id').on(t.visitorId),
    index('idx_conversations_channel_account_id').on(t.channelAccountId),
    index('idx_conversations_order_id').on(t.orderId),
    index('idx_conversations_assigned_to').on(t.assignedTo),
    statusCheck('chk_conversations_channel', 'channel', CHAT_CHANNELS),
    statusCheck('chk_conversations_status', 'status', CONVERSATION_STATUSES),
    check('chk_conversations_unread_count', sql`${t.unreadCount} >= 0`),
    check(
      'chk_conversations_identity',
      sql`${t.visitorId} is not null or ${t.externalConversationId} is not null`
    ),
  ]
)

export const messages = storeSchema.table(
  'messages',
  {
    ...id,
    conversationId: uuid('conversation_id').notNull(),
    sender: text('sender', { enum: MESSAGE_SENDERS }).notNull(),
    authorId: text('author_id'),
    body: text('body').notNull(),
    attachments: jsonb('attachments').$type<{ url: string; mimeType: string }[]>(),
    externalMessageId: text('external_message_id'),
    deliveryError: text('delivery_error'),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'fk_messages_conversation_id',
      columns: [t.conversationId],
      foreignColumns: [conversations.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_messages_author_id',
      columns: [t.authorId],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    index('idx_messages_conversation_id').on(t.conversationId, t.createdAt),
    index('idx_messages_author_id').on(t.authorId),
    uniqueIndex('uix_messages_conversation_external')
      .on(t.conversationId, t.externalMessageId)
      .where(sql`${t.externalMessageId} is not null`),
    statusCheck('chk_messages_sender', 'sender', MESSAGE_SENDERS),
    check('chk_messages_body', sql`char_length(${t.body}) between 1 and 4000`),
  ]
)

/** JNE origin codes (list_origin); the store's origin is picked in Pengaturan. */
export const jneOrigins = storeSchema.table('jne_origins', {
  code: text('code').primaryKey(),
  name: text('name').notNull(),
})

/** JNE destinations by village (list_dest); `search` backs the checkout area search. */
export const jneAreas = storeSchema.table(
  'jne_areas',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    province: text('province').notNull(),
    city: text('city').notNull(),
    district: text('district').notNull(),
    subdistrict: text('subdistrict').notNull(),
    zipCode: text('zip_code').notNull(),
    tariffCode: text('tariff_code').notNull(),
    search: text('search')
      .notNull()
      .generatedAlwaysAs(
        sql`lower(subdistrict || ' ' || district || ' ' || city || ' ' || province || ' ' || zip_code)`
      ),
  },
  (t) => [index('idx_jne_areas_search').using('gin', sql`${t.search} gin_trgm_ops`)]
)

export type JneArea = typeof jneAreas.$inferSelect

export type Product = typeof products.$inferSelect
export type ProductVariant = typeof productVariants.$inferSelect
export type Order = typeof orders.$inferSelect
export type Conversation = typeof conversations.$inferSelect
export type Message = typeof messages.$inferSelect

/**
 * Buyers who signed in with Google; `googleSub` is Google's stable account id. The email is
 * stored encrypted, with a keyed hash for lookups.
 */
export const customers = storeSchema.table(
  'customers',
  {
    ...id,
    googleSub: text('google_sub').notNull(),
    emailEnc: text('email_enc').notNull(),
    emailHash: text('email_hash').notNull(),
    name: text('name').notNull(),
    lastLoginAt: tz('last_login_at'),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('uix_customers_google_sub').on(t.googleSub),
    index('idx_customers_email_hash').on(t.emailHash),
  ]
)

export const customerSessions = storeSchema.table(
  'customer_sessions',
  {
    ...id,
    customerId: uuid('customer_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: tz('expires_at').notNull(),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: 'fk_customer_sessions_customer_id',
      columns: [t.customerId],
      foreignColumns: [customers.id],
    }).onDelete('cascade'),
    uniqueIndex('uix_customer_sessions_token_hash').on(t.tokenHash),
    index('idx_customer_sessions_customer_id').on(t.customerId),
  ]
)

export type Customer = typeof customers.$inferSelect
