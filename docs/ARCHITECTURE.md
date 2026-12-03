# Never Sleep — Architecture

This document defines the stable boundaries shared by all implementation phases. Update it whenever a phase changes a contract or system boundary.

## 1. Product shape

Never Sleep is a live economic-activity discovery and visualization system. Its core loop:

1. Public information appears in a monitored source.
2. A source-specific collector retrieves a permitted public signal.
3. The signal is normalized into a common candidate-event format.
4. Deduplication groups multiple reports about the same underlying event.
5. Enrichment extracts entities, event type, amount/currency, geography, dates, counterparties, and claims.
6. Evidence evaluation assigns a transparent status and confidence with source references.
7. Accepted events are published to the live event stream.
8. The globe, feed, and detail panel render the same event record.
9. Live presentation expires after 60 seconds; short-lived deduplication prevents immediate rediscovery loops.

## 2. Frontend boundaries

- Next.js App Router and React with TypeScript.
- `app/` owns routes and root layout.
- `components/` owns reusable presentation and interaction.
- `lib/` owns shared domain types, schemas, and pure utilities.
- UI components consume typed event data; they do not scrape, call model providers, or invent event facts.
- Shared view state (search query, category filter, selected event, mobile feed drawer) is owned by `app/page.tsx` and passed down via props and callbacks. Components own only local disclosure/view state (e.g. filter menu open, globe rotation, map key).
- Category labels, filter options, search matching, and count formatting are defined once in `lib/event-format.ts`. Components must not redefine them.
- Globe view state, orthographic marker projection, zoom/rotation maths, viewport checks, and screen-space clustering live in `lib/globe-geometry.ts`. `components/GlobePanel.tsx` is the replaceable renderer boundary with the stable props `events`, `selectedId`, and `onSelect`.
- Globe rendering is replaceable and lazy-loaded in `components/GlobeRenderer.tsx`. The visual sphere is rendered in WebGL by `components/EarthTextureCanvas.tsx`; the existing d3-geo orthographic SVG remains the accessible geographic overlay for country borders, event markers and clusters. Both layers use the same measured frame and view rotation. `GlobePanel` owns view state, synchronizes selected events, honours reduced motion, and provides an error-boundary text fallback.
- The initial prototype uses `lib/demo-data.ts`. Demo fixtures must be removed from production data paths when a real API is introduced.

### Globe renderer v2 — textured glass Earth

- The globe combines a WebGL textured sphere and an SVG geographic interaction layer. The WebGL shader maps equirectangular day imagery and night city lights onto an orthographic sphere, computes a solar terminator from UTC, and adds a restrained atmospheric limb.
- The day and night texture files currently load from the Three.js examples texture repository. They are runtime assets rather than committed local files; the app falls back to the existing SVG geography if WebGL or cross-origin image loading fails. Vendor and pin these assets before treating external texture delivery as production-critical.
- The SVG layer retains the Visionscarto World Atlas 1:110m topology with UN-style boundaries, including Crimea within Ukraine. It renders country edges, graticule and keyboard-operable event markers/clusters over the textured sphere. The view math and marker projection remain in `lib/globe-geometry.ts`.
- The shader's geographic rotation is aligned with the orthographic projection: centred longitude and latitude rotate the sphere texture and marker layer together. `GlobePanel` continues to own view state; no change to its public event props is required.
- Solar palette is derived from UTC plus the longitude at the centre of the globe. `lib/solar-theme.ts` defines daylight, twilight and night phases; the root document's `data-sky` attribute drives ambient glass gradients. It does not depend on device timezone or user location.
- The UI uses layered frosted glass with solar-tinted gradient mesh. Desktop keeps the globe dominant; mobile positions it in the upper-right area while keeping activity and detail surfaces accessible.
- New records may receive a one-shot arrival animation; static demo fixtures are not presented as a live feed. All animation must respect reduced-motion preferences.
- The renderer continues to consume the prototype `ActivityEvent` fixture type. No SSE or canonical API integration is implied by the visual redesign.

## 3. Canonical event contract

The current UI prototype contract is `ActivityEvent` in `lib/demo-data.ts`. The production contract should evolve into a versioned schema with at least:

- `id`: stable event identifier.
- `schemaVersion`: contract version.
- `eventType`: funding, acquisition, commercial_deal, partnership, launch, public_market, or other supported taxonomy.
- `title`, `summary`: concise display text.
- `entities[]`: canonical entities with roles (issuer, investor, buyer, seller, partner, customer).
- `amount`: nullable numeric value, ISO currency, amount type (disclosed, estimated, undisclosed).
- `location`: nullable country/region/city and optional coordinates with provenance.
- `occurredAt`, `detectedAt`, `publishedAt`: distinct timestamps.
- `evidenceStatus`: unverified, reported, corroborated, or confirmed; define criteria before use.
- `confidence`: calibrated score plus explanation; never a substitute for evidence status.
- `sources[]`: canonical URL, publisher/account, publication time, retrieved time, source type, relevant excerpt/hash where legally permitted.
- `claims[]`: individually attributable claims and supporting/contradicting evidence.
- `firstSeenAt`, `expiresAt`: live-window timestamps.
- `dedupeKey`: normalized key for grouping reports about one event.

The versioned production contract is now implemented as **schema version 1** in `lib/event-schema.ts` using Zod 4. The prototype contract remains `ActivityEvent` in `lib/demo-data.ts`; `lib/event-adapter.ts` is the explicit conversion boundary. Existing UI components continue to consume `ActivityEvent` unchanged, and the page still renders static demo fixtures until a later API phase deliberately wires in canonical events.

Schema v1 details:

- Event taxonomy: funding, acquisition, commercial deal, partnership, launch, public market, and other. `PRIMARY_ROLES` defines which entity role identifies the event's principal company; the adapter uses this mapping.
- Entity records carry a nullable resolved `entityId`, display name, and semantic role (issuer, investor, buyer, seller, target, partner, customer, supplier, subject).
- Amount is either `null` (unknown) or a typed object: disclosed, estimated (with estimate source), or undisclosed. Currency is checked against the runtime ICU currency registry via `Intl.supportedValuesOf("currency")`.
- Location is nullable. Known geography can have nullable country/region/city/market and nullable coordinates with precision and provenance.
- `occurredAt`, `publishedAt`, and `detectedAt` are separate. `firstSeenAt` and `expiresAt` define a positive live window no longer than `LIVE_WINDOW_MS` (60 seconds).
- Evidence status is unverified, reported, corroborated, or confirmed. Schema v1 enforces structural minimums: at least one source for unverified; a non-social source for reported; two distinct publishers for corroborated; and a primary source type for confirmed. These checks do not prove source independence or claim truth. Phase 12 owns substantive evidence evaluation.
- Confidence is a 0–1 score with rationale, separate from evidence status. Sources and claims retain attribution and supporting/contradicting source IDs. Fixture-only source, coordinate, and analysis provenance cannot be mixed into pipeline events.
- Every nullable/unknown field must be present as explicit `null`; objects are strict and reject unexpected keys. `parseCanonicalEvent` and `parseCanonicalEventJson` return structured issues with field paths, including malformed JSON, rather than throwing.

`deriveDedupeKey` builds a deterministic v1 key from event type, sorted role/name pairs, and the UTC occurrence date (or `undated`). Validation requires the supplied key to equal the derived key. Names are Unicode-normalized and case/diacritic-folded, but this is not entity resolution: aliases and fuzzy matching are deferred to Phases 8 and 14.

The adapter maps supported canonical types to the existing UI categories. It skips records with no coordinates or unsupported UI event types instead of inventing map positions/categories; unknown amount, counterparty, market, and analysis values receive explicit labels. It maps `corroborated` down to the UI's `reported` status rather than overstating evidence. The adapter is intentionally not wired into the page in Phase 3.

## 4. Agent architecture

Use role-specialized workers, not a swarm of unconstrained agents.

Suggested logical roles:
- **Source monitors:** one adapter per source family (official company/investor newsrooms, regulatory/filings sources, reputable business media, permitted public X accounts/RSS).
- **Classifier/extractor:** maps raw signals to candidate events and structured claims.
- **Entity resolver:** resolves aliases, company identities, people, locations, and counterparties.
- **Evidence evaluator:** checks whether independent sources support the same claims and records contradictions.
- **Publisher:** validates the event schema and sends accepted records to the event bus.

A lightweight orchestration service schedules workers, applies budgets/rate limits, retries transient failures, and records health. Models are replaceable behind a provider interface. Groq free-tier model availability, rate limits, context limits, and terms can change; never hard-code an assumption that a particular 20B model or free quota will remain available. Make model/provider selection configurable.

## 5. Data flow and infrastructure

Target architecture (phased, not all part of the base app):

`source adapters → queue → normalization → deduplication → enrichment → evidence evaluation → event bus → WebSocket/SSE gateway → clients`

- **Queue:** buffers bursts and isolates collectors from inference latency.
- **Event bus:** distributes accepted events to connected clients.
- **Live store:** holds active events with TTL; initial UI visibility is 60 seconds.
- **Deduplication store:** short-lived keys/fingerprints outlive the visible event window long enough to avoid repeat alerts. TTL is configurable and should be materially longer than 60 seconds.
- **Provenance store:** retains minimal source references and audit metadata according to a documented retention policy. It is not the same as retaining raw scraped content.
- **Metrics:** collector health, source freshness, processing latency, duplicate rate, evidence coverage, publish rate, and error rate.

Do not implement all infrastructure before proving source quality and event normalization. Start with a small set of high-quality sources and scale horizontally only when measured load requires it.

## 6. The 60-second rule

The globe/feed is a real-time surface, not an archive. An event should be removed from the live presentation when `expiresAt <= now`. The server should enforce expiry in the active-event store, and clients should also filter expired records defensively.

Important distinctions:
- 60 seconds is the visible live-window lifetime.
- Deduplication TTL is a separate, longer configurable interval.
- Source provenance and compliance/audit records have a separate retention policy.
- A user opening an event should not lose the detail view merely because the live marker expires; the detail can remain in local UI state for that session, but the event should no longer be advertised as live.
- Do not silently delete records required for legal compliance, security, abuse investigation, or source attribution.

## 7. Trust, safety, and source policy

- Publicly accessible does not automatically mean unrestricted for scraping, republishing, or commercial use.
- Prefer official announcements, regulatory disclosures, investor/portfolio newsrooms, RSS, and licensed feeds.
- X monitoring must use permitted API access or another explicitly authorized source. Do not build around scraping that violates platform terms.
- Store source URLs and minimal metadata; avoid reproducing copyrighted article text.
- Separate disclosed transaction values from estimates and model-derived estimates.
- A detected rumor is not a deal. Label unverified claims and keep them off high-confidence views by default.
- Preserve source attribution and explain why a record has its evidence status.
- Never infer private financial activity or expose personal financial data.
- Avoid gamification that shames individuals or encourages risky investment decisions. Aggregate market activity is the default.

## 8. Realtime delivery

Start with Server-Sent Events (SSE) for one-way event publication if requirements remain one-way. Consider WebSockets only when genuine bidirectional low-latency interactions are needed. Clients should reconnect with backoff, deduplicate by event ID, and handle stale/expired messages.

## 9. Performance and UX

The binding visual and interaction requirements live in `docs/DESIGN_DIRECTION.md`. They are part of the product architecture because the globe, feed, and progressive-disclosure model define how users understand live economic activity.

- The interface uses an atmospheric frosted-glass system, not the retired paper-style prototype.
- The textured globe is a functional geographic visualization; all surrounding UI is subordinate to the data.
- Default view prioritizes the globe, concise activity stream and essential status. Deep detail opens on demand.
- Keep source evidence, counterparties and capital paths accessible without permanently occupying the main canvas.
- Do not show decorative charts, arbitrary metrics, simulated activity as live, or agent “magic” visualizations without real underlying state.
- Keep gradients and glow controlled; glass must preserve contrast and never obscure data.


- Keep the globe renderer isolated and lazy-load it if bundle size warrants it.
- Follow `docs/DESIGN_DIRECTION.md`; visual quality is an acceptance criterion, not a finishing pass.
- Prefer instanced markers and batched route geometry at scale.
- Cluster or aggregate markers when zoomed out.
- Respect reduced-motion preferences; motion must communicate new information, not become noise.
- The feed and details remain usable if globe rendering fails.
- Support keyboard navigation, visible focus, semantic controls, contrast, and mobile layouts.
- Provide clear loading, empty, stale, disconnected, and error states.

### 9.1 Accessibility, responsive state, and focus

- `lib/use-media-query.ts` provides a shared `useSyncExternalStore`-based media-query hook with an explicit server snapshot to keep SSR and hydration deterministic. The compact-layout query is 760px and must remain aligned with the CSS breakpoint; reduced-motion preference is read through the same hook.
- At compact widths, the activity feed drawer and selected-event bottom sheet are modal dialogs. While either is open, non-dialog page regions are marked `inert`; focus moves into the dialog, Tab and Shift+Tab wrap within its focusable controls, Escape and backdrop/close controls dismiss it, and focus returns to the invoking control or a safe fallback. The selected-event side panel remains non-modal on desktop.
- Search Escape clears a non-empty query before the page-level Escape handler dismisses an overlay or desktop detail panel. Search/filter reset returns focus to the search field.
- Keep the feed as a semantic list, expose selected states on event rows and category filters, use visible text and marker shapes as well as colour to communicate categories, and announce result-count/loading/empty-state changes with status regions.
- Maintain WCAG AA text contrast and usable mobile touch targets. Any future changes to modal state must preserve the inert-background and focus-restoration contract.

## 10. Security and operations

- Secrets are server-only.
- Validate all external input at ingestion boundaries.
- Rate-limit public endpoints and protect ingestion/admin endpoints.
- Treat model output and source content as untrusted.
- Add observability before increasing agent count.
- Record model/provider, prompt/schema version, latency, token usage, and outcome metadata without retaining unnecessary raw content.
- Add spend/rate budgets and a circuit breaker for provider failures.


## 11. Source registry and ingestion policy

Phase 6 establishes a versioned source registry in `lib/source-registry.ts` with seed entries in `lib/source-registry-data.ts`. The registry describes source ownership, coverage, event types, access/authentication, documentation and terms, rate limits, costs, attribution, retention, freshness, reliability, review date, selection status and enablement. It reuses the event schema's source taxonomy but excludes demo fixtures. Registry objects are strict, source IDs are unique, unknown values are explicit `null`, and an enabled entry must be selected, have reviewed terms and a verified rate budget, resolved cost/licensing, and a concrete retention period. The enablement gate fails closed if the registry has not been parsed and validated.

The registry is a planning and policy gate; it is not an adapter or ingestion runtime. Every seeded source remains disabled. No collector, queue, API route, scheduler, model extraction or event publishing is introduced in Phase 6. See `docs/SOURCE_INVENTORY.md` for source research and `docs/INGESTION_POLICY.md` for access, licence, rate-limit, retention, privacy, AI and operational requirements.

Important source distinctions:
- SEC EDGAR and official SEC feeds are primary public-company records; follow the SEC's 10 requests/second fair-access ceiling and declared User-Agent requirements.
- TED's Search API is a read-only public-notice reuse API; distinguish contract awards from tender opportunities and preserve notice semantics.
- Companies House streaming is a resumable change stream, not a full snapshot; two concurrent connections per account and explicit 429 backoff apply. Reuse terms and personal-data controls remain an enablement blocker.
- GLEIF is entity-reference enrichment, not a live event source.
- USAspending records federal awards/obligations, not private transactions or necessarily cash disbursement.
- GDELT is a discovery/index layer; its dataset reuse terms do not grant rights to the original linked news content.
- X remains deferred until current developer terms, content deletion and spend controls are approved.

The source registry does not change the canonical event contract. Individual canonical events continue to cite the evidence they rely on through `sources[]`. Source registry IDs should be added to collector provenance when adapters are implemented; do not silently overload event source IDs or mark a social/discovery source as primary evidence.


## 12. Backend API boundary (Phase 7)

- Runtime: Next.js App Router route handlers using the Node.js runtime, deployed as Netlify functions. There is no separate backend service in Phase 7.
- Public read-only endpoints: `GET /api/events` and `GET /api/health`. Both are force-dynamic and return `Cache-Control: no-store`; response envelopes are defined in `lib/api-contract.ts`.
- `/api/events` validates every repository record against canonical event schema v1, excludes demo fixtures, duplicates, future records and records whose `expiresAt <= now`. If the store is unconfigured, it returns an explicit empty `not_configured` envelope. It never falls back to demo data.
- `/api/health` reports process liveness separately from readiness to deliver live events. It exposes status/counts only, not credentials or environment values.
- Server-only configuration, repository implementations, HTTP helpers and structured logging live in `lib/server/`. Client imports from this boundary are prohibited by ESLint.
- `ActiveEventRepository` is the storage seam for Phase 8. The only Phase 7 implementation is `UnconfiguredEventRepository`; no database, TTL store, queue, collector or live publishing is present.
- Server configuration is parsed per request and rejects credential-like `NEXT_PUBLIC_*` names. JSON logs are bounded and redact sensitive keys, bearer credentials and URL userinfo.
- Cartography convention: the globe uses the Visionscarto World Atlas 1:110m topology, a Natural Earth-derived dataset distributed under BSD-3-Clause. It follows UN-style boundaries and places Crimea within Ukraine. This is an explicit internationally recognized/de jure presentation, not a claim about current de facto control. Retain the dataset attribution, licence and convention when updating the topology.

## 13. Persistent event store and publishing (Phase 8)

- Netlify Database is managed PostgreSQL. `@netlify/database` supplies the runtime-aware pool through `getDatabase().pool`; deploy previews use their isolated database branch. The server repository lives in `lib/server/netlify-event-store.ts`. The driver is selected as `netlify` on Netlify deployments (or explicitly through `EVENT_STORE_DRIVER`); `none` remains an honest empty local/unconfigured mode.
- `GET /api/events` reads the active table. SQL filters `first_seen_at <= now AND expires_at > now` on every request, and canonical-schema validation remains a second defensive boundary. A delayed cleanup job cannot extend the live presentation window.
- `publishPipelineEvent` is an internal server-only entry point; there is no public ingestion route. It validates canonical schema v1, accepts only `origin: pipeline`, rejects future/expired candidates, and stores the complete canonical payload plus timestamps and dedupe key.
- Publication uses one checked-out PostgreSQL client and one transaction. An atomic `INSERT ... ON CONFLICT ... DO UPDATE WHERE expires_at <= now RETURNING` reserves the dedupe key only when the previous reservation has expired. Concurrent rediscoveries serialize on the unique key: one transaction publishes; the others return `duplicate`. The reservation and active payload commit together; failures roll back both.
- The default dedupe reservation is 86,400 seconds (24 hours), configurable with `DEDUPE_TTL_SECONDS` from 300 seconds to 2,592,000 seconds (30 days). It stores identifiers and timestamps only, not source text or event payload. The active event table is separately constrained to schema v1 and a maximum 60-second window.
- Netlify scheduled function `cleanup-expired-events` runs every minute and deletes expired active rows and expired dedupe reservations in bounded batches. Cleanup is idempotent and independent: active rows expire at 60 seconds; dedupe reservations remain until their own TTL. Cleanup is housekeeping, not the visibility mechanism.
- Physical active-event cleanup does not remove the dedupe reservation. An expired reservation is treated as free even before cleanup. A rediscovery after dedupe expiry can reserve the key and publish again.
- Provenance and audit retention remain outside this live event store. This phase stores the minimal canonical event payload for the live window and a minimal dedupe reservation for its configured TTL; it does not create a long-term archive.
- Verification entry points: `tests/event-store.test.ts` exercises validation, transaction ordering, duplicate handling, rollback and bounded cleanup with injected database clients. `tests/netlify-db.integration.test.ts` is opt-in with `RUN_NETLIFY_DB_INTEGRATION=1` under a provisioned Netlify Postgres environment; it verifies concurrent uniqueness and expiry against the real database.
