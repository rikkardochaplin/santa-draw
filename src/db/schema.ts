import {
  bigint,
  boolean,
  check,
  date,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const parties = pgTable(
  'parties',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    code: text('code').notNull(),
    organizerToken: text('organizer_token').notNull(),
    name: text('name').notNull(),
    organizerName: text('organizer_name').notNull(),
    organizerEmail: text('organizer_email'),
    eventDate: date('event_date'),
    budgetAmount: numeric('budget_amount', { precision: 12, scale: 2 }),
    budgetCurrency: text('budget_currency').notNull().default('IDR'),
    location: text('location'),
    notes: text('notes'),
    drawMode: text('draw_mode').notNull().default('auto'),
    status: text('status').notNull().default('draft'),
    drawnAt: timestamp('drawn_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('parties_code_uidx').on(table.code),
    uniqueIndex('parties_organizer_token_uidx').on(table.organizerToken),
    index('parties_created_at_idx').on(table.createdAt),
    check('parties_draw_mode_check', sql`${table.drawMode} IN ('auto', 'manual')`),
    check('parties_status_check', sql`${table.status} IN ('draft', 'drawn')`),
    check(
      'parties_budget_non_negative_check',
      sql`${table.budgetAmount} IS NULL OR ${table.budgetAmount} >= 0`
    ),
  ]
)

export const participants = pgTable(
  'participants',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    partyId: bigint('party_id', { mode: 'number' })
      .notNull()
      .references(() => parties.id, { onDelete: 'cascade' }),
    accessToken: text('access_token').notNull(),
    name: text('name').notNull(),
    email: text('email'),
    isOrganizer: boolean('is_organizer').notNull().default(false),
    revealedAt: timestamp('revealed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('participants_access_token_uidx').on(table.accessToken),
    index('participants_party_id_idx').on(table.partyId),
  ]
)

export const exclusions = pgTable(
  'exclusions',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    partyId: bigint('party_id', { mode: 'number' })
      .notNull()
      .references(() => parties.id, { onDelete: 'cascade' }),
    giverId: bigint('giver_id', { mode: 'number' })
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    excludedReceiverId: bigint('excluded_receiver_id', { mode: 'number' })
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('exclusions_party_pair_uidx').on(
      table.partyId,
      table.giverId,
      table.excludedReceiverId
    ),
    index('exclusions_party_id_idx').on(table.partyId),
    index('exclusions_giver_id_idx').on(table.giverId),
    index('exclusions_excluded_receiver_id_idx').on(table.excludedReceiverId),
    check('exclusions_no_self_check', sql`${table.giverId} <> ${table.excludedReceiverId}`),
  ]
)

export const assignments = pgTable(
  'assignments',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    partyId: bigint('party_id', { mode: 'number' })
      .notNull()
      .references(() => parties.id, { onDelete: 'cascade' }),
    giverId: bigint('giver_id', { mode: 'number' })
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    receiverId: bigint('receiver_id', { mode: 'number' })
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('assignments_party_giver_uidx').on(table.partyId, table.giverId),
    uniqueIndex('assignments_party_receiver_uidx').on(table.partyId, table.receiverId),
    index('assignments_party_id_idx').on(table.partyId),
    index('assignments_giver_id_idx').on(table.giverId),
    index('assignments_receiver_id_idx').on(table.receiverId),
    check('assignments_no_self_check', sql`${table.giverId} <> ${table.receiverId}`),
  ]
)

export const wishlistItems = pgTable(
  'wishlist_items',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    participantId: bigint('participant_id', { mode: 'number' })
      .notNull()
      .references(() => participants.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    url: text('url'),
    priceHint: text('price_hint'),
    notes: text('notes'),
    isClaimedBySanta: boolean('is_claimed_by_santa').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('wishlist_items_participant_id_idx').on(table.participantId)]
)

export const anonymousMessages = pgTable(
  'anonymous_messages',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    partyId: bigint('party_id', { mode: 'number' })
      .notNull()
      .references(() => parties.id, { onDelete: 'cascade' }),
    assignmentId: bigint('assignment_id', { mode: 'number' })
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    senderRole: text('sender_role').notNull(),
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('anonymous_messages_party_id_idx').on(table.partyId),
    index('anonymous_messages_assignment_id_idx').on(table.assignmentId),
    check(
      'anonymous_messages_sender_role_check',
      sql`${table.senderRole} IN ('santa', 'giftee')`
    ),
  ]
)

export type Party = typeof parties.$inferSelect
export type Participant = typeof participants.$inferSelect
export type Exclusion = typeof exclusions.$inferSelect
export type Assignment = typeof assignments.$inferSelect
export type WishlistItem = typeof wishlistItems.$inferSelect
export type AnonymousMessage = typeof anonymousMessages.$inferSelect

export const adminUsers = pgTable(
  'admin_users',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').notNull().default('superadmin'),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('admin_users_email_uidx').on(table.email)]
)

export type AdminUser = typeof adminUsers.$inferSelect
