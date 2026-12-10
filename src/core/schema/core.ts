import { sql } from 'drizzle-orm'
import {
  boolean,
  customType,
  check,
  foreignKey,
  index,
  inet,
  integer,
  jsonb,
  pgSchema,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { id, inList, lifecycle, timestamps, tz } from './columns'

export const coreSchema = pgSchema('core')

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' })

export const USER_ROLES = ['owner', 'admin', 'editor', 'agent'] as const

export const users = coreSchema.table(
  'users',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: USER_ROLES }).notNull().default('agent'),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: tz('last_login_at'),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('uix_users_email').on(t.email),
    check('chk_users_role', sql.raw(`role in (${inList(USER_ROLES)})`)),
  ]
)

export const sessions = coreSchema.table(
  'sessions',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: tz('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id').notNull(),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: 'fk_sessions_user_id',
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete('cascade'),
    uniqueIndex('uix_sessions_token_hash').on(t.tokenHash),
    index('idx_sessions_user_id').on(t.userId),
  ]
)

export const passwordResetTokens = coreSchema.table(
  'password_reset_tokens',
  {
    ...id,
    userId: text('user_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: tz('expires_at').notNull(),
    usedAt: tz('used_at'),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: 'fk_password_reset_tokens_user_id',
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete('cascade'),
    uniqueIndex('uix_password_reset_tokens_token_hash').on(t.tokenHash),
    index('idx_password_reset_tokens_user_id').on(t.userId),
  ]
)

export const rateLimits = coreSchema.table('rate_limits', {
  key: text('key').primaryKey(),
  hits: integer('hits').notNull(),
  windowEndsAt: tz('window_ends_at').notNull(),
})

export const settings = coreSchema.table('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: tz('updated_at').notNull().defaultNow(),
})

export const media = coreSchema.table(
  'media',
  {
    ...id,
    storageKey: text('storage_key').notNull(),
    mimeType: text('mime_type').notNull(),
    data: bytea('data'),
    sizeBytes: integer('size_bytes').notNull(),
    width: integer('width'),
    height: integer('height'),
    alt: text('alt'),
    createdBy: text('created_by'),
    ...lifecycle,
  },
  (t) => [
    foreignKey({
      name: 'fk_media_created_by',
      columns: [t.createdBy],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    uniqueIndex('uix_media_storage_key').on(t.storageKey),
    index('idx_media_created_by').on(t.createdBy),
    check('chk_media_size_bytes', sql`${t.sizeBytes} between 1 and 5242880`),
    check('chk_media_mime_type', sql`${t.mimeType} in ('image/jpeg', 'image/png', 'image/webp')`),
  ]
)

export const auditLogs = coreSchema.table(
  'audit_logs',
  {
    ...id,
    actorId: text('actor_id'),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    changes: jsonb('changes'),
    ipAddress: inet('ip_address'),
    requestId: uuid('request_id'),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'fk_audit_logs_actor_id',
      columns: [t.actorId],
      foreignColumns: [users.id],
    }).onDelete('set null'),
    index('idx_audit_logs_entity').on(t.entityType, t.entityId),
    index('idx_audit_logs_actor_id').on(t.actorId),
    index('idx_audit_logs_created_at').on(t.createdAt.desc()),
  ]
)

export type User = typeof users.$inferSelect
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect
export type UserRole = (typeof USER_ROLES)[number]
