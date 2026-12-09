import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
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

export const USER_ROLES = ['owner', 'admin', 'editor', 'agent'] as const

export const users = coreSchema.table(
  'users',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    role: text('role', { enum: USER_ROLES }).notNull().default('agent'),
    banned: boolean('banned').notNull().default(false),
    banReason: text('ban_reason'),
    banExpires: tz('ban_expires'),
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
    token: text('token').notNull(),
    expiresAt: tz('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    impersonatedBy: text('impersonated_by'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (t) => [uniqueIndex('uix_sessions_token').on(t.token), index('idx_sessions_user_id').on(t.userId)]
)

export const accounts = coreSchema.table(
  'accounts',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: tz('access_token_expires_at'),
    refreshTokenExpiresAt: tz('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    ...timestamps,
  },
  (t) => [index('idx_accounts_user_id').on(t.userId)]
)

export const verifications = coreSchema.table(
  'verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: tz('expires_at').notNull(),
    ...timestamps,
  },
  (t) => [index('idx_verifications_identifier').on(t.identifier)]
)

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
    sizeBytes: integer('size_bytes').notNull(),
    width: integer('width'),
    height: integer('height'),
    alt: text('alt'),
    createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
    ...lifecycle,
  },
  (t) => [
    uniqueIndex('uix_media_storage_key').on(t.storageKey),
    index('idx_media_created_by').on(t.createdBy),
    check('chk_media_size_bytes', sql`${t.sizeBytes} > 0`),
  ]
)

export const auditLogs = coreSchema.table(
  'audit_logs',
  {
    ...id,
    actorId: text('actor_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    changes: jsonb('changes'),
    ipAddress: inet('ip_address'),
    requestId: uuid('request_id'),
    createdAt: tz('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('idx_audit_logs_entity').on(t.entityType, t.entityId),
    index('idx_audit_logs_actor_id').on(t.actorId),
    index('idx_audit_logs_created_at').on(t.createdAt.desc()),
  ]
)
