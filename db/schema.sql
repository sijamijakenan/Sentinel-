-- SENTINEL schema (PostgreSQL 14+; also runs unchanged on embedded PGlite).
-- Applied automatically and idempotently on first request. Safe to run by hand.

-- Exactly one owner can ever exist: the primary key is pinned to 1.
CREATE TABLE IF NOT EXISTS owner (
  id            smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  username      text        NOT NULL,
  password_hash text        NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Only a SHA-256 of the session token is stored, never the token itself.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- Throttling for sign-in and setup. Stores a salted hash, not an IP address.
CREATE TABLE IF NOT EXISTS login_attempts (
  id  bigserial PRIMARY KEY,
  who text        NOT NULL,
  at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_who_at ON login_attempts (who, at);

-- Every user record. (collection, id) is the natural key, so replays of an
-- offline queue can never create duplicates. `rev` drives incremental sync.
CREATE SEQUENCE IF NOT EXISTS record_rev;
CREATE TABLE IF NOT EXISTS records (
  collection text    NOT NULL,
  id         text    NOT NULL,
  data       jsonb,
  updated_at bigint  NOT NULL,            -- client clock, ms; last write wins
  deleted    boolean NOT NULL DEFAULT false,
  rev        bigint  NOT NULL DEFAULT nextval('record_rev'),
  PRIMARY KEY (collection, id)
);
CREATE INDEX IF NOT EXISTS records_rev ON records (rev);

-- On Supabase the auto-generated REST API would otherwise expose these tables.
-- RLS with no policies denies every API role; the app connects as table owner.
ALTER TABLE owner          ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE records        ENABLE ROW LEVEL SECURITY;
