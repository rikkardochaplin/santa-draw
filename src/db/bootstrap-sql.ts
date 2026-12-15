// Idempotent PostgreSQL DDL matching src/db/schema.ts.
// Used for first-run local PGlite preview and zero-friction Neon boot if drizzle-kit push hasn't been run yet.
export const BOOTSTRAP_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS parties (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code TEXT NOT NULL,
    organizer_token TEXT NOT NULL,
    name TEXT NOT NULL,
    organizer_name TEXT NOT NULL,
    organizer_email TEXT,
    event_date DATE,
    budget_amount NUMERIC(12, 2),
    budget_currency TEXT NOT NULL DEFAULT 'IDR',
    location TEXT,
    notes TEXT,
    draw_mode TEXT NOT NULL DEFAULT 'auto' CHECK (draw_mode IN ('auto', 'manual')),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'drawn')),
    drawn_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (budget_amount IS NULL OR budget_amount >= 0)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS parties_code_uidx ON parties (code)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS parties_organizer_token_uidx ON parties (organizer_token)`,
  `CREATE INDEX IF NOT EXISTS parties_created_at_idx ON parties (created_at)`,
  `ALTER TABLE parties ADD COLUMN IF NOT EXISTS draw_mode TEXT NOT NULL DEFAULT 'auto' CHECK (draw_mode IN ('auto', 'manual'))`,

  `CREATE TABLE IF NOT EXISTS participants (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    party_id BIGINT NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    is_organizer BOOLEAN NOT NULL DEFAULT false,
    revealed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS participants_access_token_uidx ON participants (access_token)`,
  `CREATE INDEX IF NOT EXISTS participants_party_id_idx ON participants (party_id)`,

  `CREATE TABLE IF NOT EXISTS exclusions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    party_id BIGINT NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
    giver_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    excluded_receiver_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (giver_id <> excluded_receiver_id)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS exclusions_party_pair_uidx ON exclusions (party_id, giver_id, excluded_receiver_id)`,
  `CREATE INDEX IF NOT EXISTS exclusions_party_id_idx ON exclusions (party_id)`,
  `CREATE INDEX IF NOT EXISTS exclusions_giver_id_idx ON exclusions (giver_id)`,
  `CREATE INDEX IF NOT EXISTS exclusions_excluded_receiver_id_idx ON exclusions (excluded_receiver_id)`,

  `CREATE TABLE IF NOT EXISTS assignments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    party_id BIGINT NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
    giver_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    receiver_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (giver_id <> receiver_id)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS assignments_party_giver_uidx ON assignments (party_id, giver_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS assignments_party_receiver_uidx ON assignments (party_id, receiver_id)`,
  `CREATE INDEX IF NOT EXISTS assignments_party_id_idx ON assignments (party_id)`,
  `CREATE INDEX IF NOT EXISTS assignments_giver_id_idx ON assignments (giver_id)`,
  `CREATE INDEX IF NOT EXISTS assignments_receiver_id_idx ON assignments (receiver_id)`,

  `CREATE TABLE IF NOT EXISTS wishlist_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    participant_id BIGINT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    url TEXT,
    price_hint TEXT,
    notes TEXT,
    is_claimed_by_santa BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS wishlist_items_participant_id_idx ON wishlist_items (participant_id)`,

  `CREATE TABLE IF NOT EXISTS anonymous_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    party_id BIGINT NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
    assignment_id BIGINT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('santa', 'giftee')),
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS anonymous_messages_party_id_idx ON anonymous_messages (party_id)`,
  `CREATE INDEX IF NOT EXISTS anonymous_messages_assignment_id_idx ON anonymous_messages (assignment_id)`,

  `CREATE TABLE IF NOT EXISTS admin_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'superadmin',
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS admin_users_email_uidx ON admin_users (email)`,
]
