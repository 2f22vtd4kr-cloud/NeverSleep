-- Phase 8: ephemeral active-event store and separate deduplication reservations.
-- Applied automatically by Netlify on deploy previews and production deploys.
-- Never edit this file after it has been applied; roll forward with a new migration.

-- Live-window events. One row per published canonical schema v1 event.
-- Rows are visible only while first_seen_at <= now < expires_at; every read
-- enforces that predicate, so physical deletion (cleanup) is never what hides
-- an expired event.
CREATE TABLE active_events (
  id             text        PRIMARY KEY,
  dedupe_key     text        NOT NULL,
  schema_version smallint    NOT NULL,
  first_seen_at  timestamptz NOT NULL,
  expires_at     timestamptz NOT NULL,
  stored_at      timestamptz NOT NULL,
  -- The complete validated canonical event, including sources and claims.
  payload        jsonb       NOT NULL,
  CONSTRAINT active_events_schema_version_check CHECK (schema_version = 1),
  CONSTRAINT active_events_window_positive_check CHECK (expires_at > first_seen_at),
  CONSTRAINT active_events_window_max_check CHECK (expires_at <= first_seen_at + interval '60 seconds'),
  CONSTRAINT active_events_payload_object_check CHECK (jsonb_typeof(payload) = 'object'),
  CONSTRAINT active_events_payload_id_check CHECK (payload ->> 'id' = id),
  CONSTRAINT active_events_payload_dedupe_check CHECK (payload ->> 'dedupeKey' = dedupe_key)
);

-- At most one stored event per underlying event, live or awaiting cleanup.
-- The publisher removes an expired row for the same key before re-publishing.
CREATE UNIQUE INDEX active_events_dedupe_key_unique ON active_events (dedupe_key);

-- Active-event reads (expires_at > now, newest first) and cleanup (expires_at <= now).
CREATE INDEX active_events_expires_at_idx ON active_events (expires_at);
CREATE INDEX active_events_first_seen_at_idx ON active_events (first_seen_at DESC, id);

-- Deduplication reservations, independent of the 60-second live window.
-- A reservation whose expires_at is in the past is treated as free even before
-- cleanup deletes it. Holds identifiers and timestamps only, no event content.
CREATE TABLE event_dedupe_keys (
  dedupe_key      text        PRIMARY KEY,
  event_id        text        NOT NULL,
  reserved_at     timestamptz NOT NULL,
  expires_at      timestamptz NOT NULL,
  last_seen_at    timestamptz NOT NULL,
  duplicate_count integer     NOT NULL DEFAULT 0,
  CONSTRAINT event_dedupe_keys_ttl_check CHECK (expires_at > reserved_at),
  CONSTRAINT event_dedupe_keys_duplicate_count_check CHECK (duplicate_count >= 0)
);

CREATE INDEX event_dedupe_keys_expires_at_idx ON event_dedupe_keys (expires_at);
