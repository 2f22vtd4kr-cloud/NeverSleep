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
- Shared view state (search query, category filter, selected event, live/demo feed mode, new event IDs and solar-time palette) is owned by `app/page.tsx` and passed down via props and callbacks. The homepage feed is inline beneath the sticky globe, not a mobile drawer. Components own only local disclosure/view state (e.g. filter menu open, globe rotation, map key).
- Category labels, filter options, search matching, and count formatting are defined once in `lib/event-format.ts`. Components must not redefine them.
- Globe view state, orthographic marker projection, zoom/rotation maths, viewport checks, and screen-space clustering live in `lib/globe-geometry.ts`. `components/GlobePanel.tsx` is the replaceable renderer boundary with the stable props `events`, `selectedId`, and `onSelect`.
- Globe rendering is replaceable and lazy-loaded in `components/GlobeRenderer.tsx`. `components/GlobeLandSurface.tsx` projects a single Natural Earth land feature into a continuous orthographic SVG path; the d3-geo layer for event markers, capital routes and clusters uses the same measured frame and view rotation. `GlobePanel` owns view state, synchronizes selected events, honours reduced motion, and provides an error-boundary text fallback.
- The initial prototype uses `lib/demo-data.ts`. Demo fixtures must be removed from production data paths when a real API is introduced.

### Globe renderer — solid land surface and solar-time atmosphere

- `GlobeLandSurface` draws plain, connected Natural Earth land silhouettes as a single clipped SVG surface with a shallow sidewall; the orthographic SVG layer retains keyboard-operable round event markers, clusters, capital routes and event selection. Both layers share `GlobePanel` view state and the measured frame.
- Land shading varies gently with hemisphere depth. The whole interface changes between dawn/day/dusk/night from solar elevation at the current globe-facing centre; no external day/night texture or grain overlay is used.
- The interface uses clean, texture-free translucent glass with quiet borders, refraction highlights and soft depth shadows. Emerald arrival glare is limited to newly detected event windows; the fifth newest card has no glare. The globe remains the main visual.
- Mobile event selection opens a modal quick-look dialog above a low-opacity scrim. The map stays visible behind the glass. The dialog contains basic context and links to `/events/[id]` for the full demo record.
- Full record routes use the same `ActivityEvent` fixture and preserve the explicit demo/source caveats. Unknown event IDs return not found.
- Arrival and route motion respect reduced-motion preferences. Static demo fixtures are not presented as a live feed.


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

- The interface uses the binding dot-globe and cool-neutral glass direction in `docs/DESIGN_DIRECTION.md`.
- The solid land-surface globe is the functional geographic visualization; all surrounding UI is subordinate to the data.
- Default view prioritizes the globe, concise activity stream and essential status. Deep detail opens on demand.
- On mobile, marker selection opens a compact translucent quick-look over a softly dimmed, still-visible map; it shows basic context and links to `/events/[id]`.
- Keep source evidence, counterparties and capital paths accessible on the full event record without permanently occupying the main canvas.
- Do not show decorative charts, arbitrary metrics, simulated activity as live, or agent “magic” visualizations without real underlying state.
- Keep glass restrained and legible; avoid grainy textures, external Earth imagery, gratuitous blur, and surfaces that obscure data.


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
- At compact widths, the activity feed drawer and selected-event quick-look are modal dialogs. While either is open, non-dialog page regions are marked `inert`; focus moves into the dialog, Tab and Shift+Tab wrap within its focusable controls, Escape and backdrop/close controls dismiss it, and focus returns to the invoking control or a safe fallback. The selected-event side panel remains non-modal on desktop. The quick-look is translucent with a low-opacity scrim and retains map visibility.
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

The registry is authoritative for live collection. `lib/server/research/sources.ts` links each feed to a registry ID and polls only feeds whose entry passes validation and is explicitly enabled; an invalid registry or an unregistered feed fails closed. SEC EDGAR 8-K is the only enabled source, with metadata-only retention capped at seven days; all other registry sources remain disabled. SEC 8-K records enter extraction as the sole source, not merely as enrichment. The research runner records a failed run when no approved feeds are available instead of reporting an empty run as successful. See `docs/SOURCE_INVENTORY.md` for source research and `docs/INGESTION_POLICY.md` for access, licence, rate-limit, retention, privacy, AI and operational requirements.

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

- Runtime: Next.js App Router route handlers using the Node.js runtime. The handlers run in the app deployment; there is no separate backend service.
- Public read-only endpoints: `GET /api/events` and `GET /api/health`. Both are force-dynamic and return `Cache-Control: no-store`; response envelopes are defined in `lib/api-contract.ts`.
- `/api/events` validates every repository record against canonical event schema v1, excludes demo fixtures, duplicates, future records and records whose `expiresAt <= now`. If the store is unconfigured, it returns an explicit empty `not_configured` envelope. It never falls back to demo data.
- `/api/health` reports liveness and readiness based on valid config, an available event store, and at least one enabled implemented collector. It exposes status/counts only, not credentials or environment values; it does not probe AI Gateway credits or recurring research schedules.
- Server-only configuration, repository implementations, HTTP helpers and structured logging live in `lib/server/`. Client imports from this boundary are prohibited by ESLint.
- `ActiveEventRepository` is the storage seam for live reads. The server-only implementation is `PostgresEventRepository`; an unconfigured empty repository remains available for local/test mode.
- Server configuration is parsed per request and rejects credential-like `NEXT_PUBLIC_*` names. JSON logs are bounded and redact sensitive keys, bearer credentials and URL userinfo.
- Cartography convention: the globe uses the Visionscarto World Atlas 1:110m topology, a Natural Earth-derived dataset distributed under BSD-3-Clause. It follows UN-style boundaries and places Crimea within Ukraine. This is an explicit internationally recognized/de jure presentation, not a claim about current de facto control. Retain the dataset attribution, licence and convention when updating the topology.

## 13. Persistent event store and research pipeline

- Neon Postgres is the event store. `lib/server/postgres-event-store.ts` owns a server-only `pg` pool using `DATABASE_URL`; schema migrations live in `db/migrations/` and are applied by `scripts/migrate.mjs`. No user-auth or per-user data is stored in these global event tables.
- `GET /api/events` reads the active table and enforces `first_seen_at <= now AND expires_at > now` on every request. Canonical-schema validation remains a second defensive boundary. An empty live result is returned honestly; the route never falls back to demo fixtures.
- `publishPipelineEvent` is an internal server-only entry point; there is no public ingestion route. It validates canonical schema v1, accepts only `origin: pipeline`, rejects future/expired candidates, and stores the canonical payload plus timestamps and dedupe key.
- Publication uses one checked-out PostgreSQL client and one transaction. An atomic reservation protects the dedupe key; concurrent rediscoveries yield one publication and duplicates for competing attempts. Reservation and active payload commit together; failures roll back both.
- The default dedupe reservation is 86,400 seconds (24 hours), configurable with `DEDUPE_TTL_SECONDS` from 300 seconds to 2,592,000 seconds (30 days). The active-event API enforces the separate maximum 60-second window.
- `lib/server/event-cleanup.ts` performs bounded expiry cleanup for active events, dedupe keys, verified queue payloads and seen-item URLs. Source-derived queue payloads and seen-item metadata have a seven-day maximum retention; aged run-detail JSON is cleared after 60 seconds while aggregate run counters remain. Vercel Schedules invokes the protected `GET /api/cron/cleanup` path every 15 minutes; Hobby runs may be delayed by up to 15 minutes. The path target sends `Authorization: Bearer $CRON_SECRET`, and expiry filtering independently protects API reads. Serverless scheduling can be delayed or missed, so physical deletion is best-effort rather than a hard real-time guarantee.
- The bounded research runner is `lib/server/research/run.ts` (manual entry point: `scripts/research-once.ts`). Feed polling is gated by the validated source registry; only SEC EDGAR 8-K is enabled, and X remains deferred without authorized API access. The default extractor model is `openai/gpt-6.1-terra` through Vercel AI Gateway, configurable via `RESEARCH_MODEL`. It is a separate model call, not the v0 chat session. SEC feed metadata lists filing categories, not transaction details; it cannot independently verify a candidate and is not automatically attached as corroboration. No recurring research schedule is configured.
- SEC 8-K metadata is eligible for extraction as a primary source. The 60-second active-event window, 24-hour dedupe reservation, seven-day per-item metadata ceiling, and 60-second run-detail cleanup remain separate retention policies. A serverless cleanup cron is best-effort, not a hard real-time purge guarantee.
- The dashboard still uses labelled demo fixtures. It does not yet consume `/api/events`; realtime client delivery is also pending. Never describe the fixtures as live research.
- `GET /api/research-status` is a read-only operator endpoint protected by a separate `RESEARCH_MONITOR_SECRET` bearer token. It returns at most five recent run counters, flags a running record older than ten minutes, and aggregates queue statuses. It does not expose source details or error text, execute a run, verify cleanup, prove scheduler activity, or test model billing. Missing secrets fail closed. If `RESEARCH_MONITOR_SECRET` and `CRON_SECRET` match, both monitoring and cleanup fail closed; rotate the secrets to distinct values and restore a working cleanup schedule before ingesting data.
- Verification entry points: `tests/event-store.test.ts` covers atomicity and expiry with injected clients; `tests/postgres-db.integration.test.ts` is opt-in with `RUN_POSTGRES_INTEGRATION=1` and checks concurrent deduplication and expiry against Neon.

## 13. Intelligence Observatory

- The homepage's Intelligence Observatory is a secondary insight layer beneath the globe. It must never compete with the geographic surface or imply an investment recommendation.
- `GET /api/intelligence-stats` reads only the existing `research_queue` records whose `verified_at` falls within the last 24 hours and whose nested canonical event validates as `origin: "pipeline"` with no fixture sources. It does not fall back to `DEMO_EVENTS` or the 60-second `active_events` table. Accepted records may still carry `reported`, `corroborated`, or `confirmed` evidence status; the detail dialog exposes that classification and must not imply every record is confirmed.
- The current schema measures event categories, not industry/sector topics. The hottest signal is therefore labelled as the most active event category.
- Largest reported transaction compares funding, acquisition, and commercial-deal amounts. It prefers USD records; if none exist, it compares amounts only when every eligible record shares one currency. It prefers USD records; if none exist, it compares amounts only when every eligible record shares one currency. It does not invent FX rates. Estimated amounts remain labelled estimated.
- The outlier signal is a deterministic rarity cue (least frequent event category), shown only with at least four accepted events and two categories. It is not an AI-generated subjective score.
- Person age is not collected in schema v1 and must display as unavailable. Never infer age from names, photos, profiles, or model guesswork. Any future age field requires a permitted source, claim-level attribution, and privacy review.
- The client refreshes at a bounded 60-second interval, avoids background polling, and uses the existing Liquid Glass `GlassCard` implementation. Pointer dragging is presentation-only; it must not change metric values or trigger expensive live document snapshots. Reduced-motion users do not receive release/impulse animation. Expanded insight details remain on the homepage and support Escape, focus containment, and focus restoration.


## Globe-first event queue, reactive arrivals and solar-time atmosphere (2026-12-06)

- Rewired the homepage to poll the canonical /api/events envelope every 15 seconds. The initial live response establishes an arrival baseline; only subsequent newly accepted IDs receive arrival animation. A configured-but-empty live store stays empty; fixtures appear only when the live store is not configured/unavailable and are explicitly labelled illustrative.
- Replaced the obsolete dotted/circle lattice with one clipped Natural Earth orthographic SVG silhouette and a shallow sidewall. The SVG marker layer remains the interactive layer.
- Moved the activity queue into the globe-first vertical page. The globe is sticky on desktop and mobile; the feed is two rows of compact horizontal cards, each with amount, event type, location and a continuously moving sector/context line.
- Added one-time arrival glare with descending strength for the four newest newly detected events; rank five receives no glare. New globe markers pulse on arrival.
- Added scarce emerald classification for AI-related product launches and large disclosed financial events. Estimated amounts are excluded. This is text-grounded UI classification, not a new claim that a founder's age or other unsupported person data has been verified.
- Added solar elevation calculation at the current globe-centre latitude/longitude and dawn/day/dusk/night site palettes. Glass depth remains texture-free.
- Added tests for solar phases and event signal classification.
- Current verification in the Higgsfield browser sandbox: production build succeeded; typecheck and lint succeeded; 139 tests passed and 1 environment-dependent Postgres integration test was skipped. Desktop 1440×1000 and mobile 390×844 browser checks found no horizontal page overflow or console errors; the globe remained pinned at 8px desktop and 6px mobile after scrolling.
- Remaining integration boundary: AI product detection is supported by the LLM launch classifier and emerald presentation, but the current approved source registry still enables only its existing approved financial source(s). Official AI product RSS sources must remain candidates until their terms, attribution, rate limits and retention are reviewed; no unapproved feeds are silently activated.


## December 8 corrective contracts — solar time and Observatory

- Solar elevation is calculated from UTC timestamps, longitude and the equation of time. The browser/device timezone is not added: longitude already converts UTC into local solar time. Do not apply a global minute offset to move sunrise or sunset.
- Dawn versus dusk is determined by the sign of a short solar-elevation finite difference. Day begins above the 2.5° daylight threshold; night begins below -15°. This yields both sunrise and sunset phases at every longitude without a local-clock midpoint assumption.
- The app's registered solar colour tokens share one 3.2-second transition clock declared with sufficient cascade priority to supersede legacy transition-property rules. Token consumers (cards, controls, globe surfaces and the in-shell event detail window) must not add a second colour/background transition; the atmosphere opacity and wordmark filter are the only separate coordinated effects. Phase-specific hard-coded text/background colours must not bypass the tokens.
- The Intelligence Observatory reads `GET /api/intelligence-stats` and displays only the verified rolling 24-hour pipeline projection. It must never substitute fixture values. The four insight concepts are largest comparable financial event, youngest money-maker, most active event category, and measurable rare-category signal.
- Person age remains unavailable until the canonical event model can retain a permitted, explicitly stated age claim with provenance and the person's documented financial role. Never infer age from a name, photo, biography guess, or model output.
