-- Research pipeline state: verified events waiting for their live window,
-- source items already processed, and per-run monitoring records.

-- Verified canonical events (without live-window timestamps) queued for publication.
-- The publisher drips them into active_events so the live window stays populated.
CREATE TABLE research_queue (
  dedupe_key    text        PRIMARY KEY,
  event_id      text        NOT NULL UNIQUE,
  verified_at   timestamptz NOT NULL,
  status        text        NOT NULL DEFAULT 'queued',
  published_at  timestamptz,
  publish_count integer     NOT NULL DEFAULT 0,
  payload       jsonb       NOT NULL,
  CONSTRAINT research_queue_status_check CHECK (status IN ('queued', 'published', 'retired')),
  CONSTRAINT research_queue_payload_object_check CHECK (jsonb_typeof(payload) = 'object')
);
CREATE INDEX research_queue_status_idx ON research_queue (status, verified_at);

-- Source items the pipeline has already evaluated, so a run never pays to re-extract them.
CREATE TABLE research_seen_items (
  url_hash    text        PRIMARY KEY,
  url         text        NOT NULL,
  publisher   text        NOT NULL,
  seen_at     timestamptz NOT NULL,
  outcome     text        NOT NULL
);
CREATE INDEX research_seen_items_seen_at_idx ON research_seen_items (seen_at);

-- One row per research run, for monitoring and the health endpoint.
CREATE TABLE research_runs (
  id              bigserial   PRIMARY KEY,
  started_at      timestamptz NOT NULL,
  finished_at     timestamptz,
  status          text        NOT NULL DEFAULT 'running',
  model           text,
  sources_polled  integer     NOT NULL DEFAULT 0,
  sources_failed  integer     NOT NULL DEFAULT 0,
  items_fetched   integer     NOT NULL DEFAULT 0,
  items_new       integer     NOT NULL DEFAULT 0,
  candidates      integer     NOT NULL DEFAULT 0,
  verified        integer     NOT NULL DEFAULT 0,
  rejected        integer     NOT NULL DEFAULT 0,
  detail          jsonb       NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT research_runs_status_check CHECK (status IN ('running', 'completed', 'failed'))
);
CREATE INDEX research_runs_started_at_idx ON research_runs (started_at DESC);
