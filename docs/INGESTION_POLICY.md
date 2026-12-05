# Ingestion policy

**Version:** 1  
**Reviewed:** 2026-12-03  
**Applies to:** every source adapter, scheduled collector, worker, manual import and downstream AI processing path.

This policy is a product and engineering gate, not legal advice. Publicly reachable information is not automatically free to scrape, store, transform, display or redistribute.

## Current approved source boundary (2026-12-05)

The operator approved SEC EDGAR 8-K as the sole enabled feed. The registry records `metadata_only` storage with a seven-day maximum for per-item metadata; full filing bodies and attachments are not stored. All other registry sources remain disabled. The approval does not enable recurring collection or imply multi-source corroboration.

## 1. Source approval and enablement

- The source registry in `lib/source-registry-data.ts` is the authoritative inventory. Every source starts with `enabled: false`.
- An adapter may collect only when its registry entry validates and `enabled === true`. Do not add hard-coded exceptions or environment-variable bypasses.
- Before enabling a source, record its exact endpoint/feed, publisher, geographic and event coverage, access/authentication method, current terms/licence URL, date reviewed, documented rate limit, cost, attribution, retention permissions and reliability limitations.
- A source with unknown terms, unknown commercial rights, or an unverified operational limit stays disabled. A status of `recommended_initial` is not itself approval.
- Re-review source terms and prices before launch and whenever the provider announces a change. Keep the last-reviewed date and a human owner/audit trail.
- If a provider's policy is ambiguous, pause and obtain written clarification or legal review; do not infer permission from the fact that an endpoint is public.

## 2. Permitted access

- Prefer documented APIs, RSS/Atom feeds, webhooks, bulk downloads and explicitly licensed feeds.
- Use only official, documented endpoints and the authentication method required by the publisher.
- Do not bypass authentication, paywalls, CAPTCHAs, robots restrictions, technical controls, IP blocks, rate limits or subscription tiers.
- Do not scrape HTML as a substitute for an API/feed unless the source owner explicitly authorizes that use and the approval is recorded in the registry.
- X monitoring must use the official X API or another source with explicit authorization. No browser scraping, unofficial endpoints, session-cookie automation or scraping vendors whose own rights are unclear.
- Do not use leaked, stolen, private, access-controlled or unlawfully obtained data.

## 3. Rate limits, retries and budgets

- Apply a per-source and per-credential request budget, with a global concurrency cap where the provider imposes one.
- Follow the strictest of provider-published limits, contractual limits and the local budget. Never distribute requests across IPs/accounts to evade a provider's limit.
- Honour `Retry-After`; handle 429 separately from transient 5xx/network errors. Use exponential backoff with jitter and a maximum retry count. Persist stream cursors/timepoints before acknowledging messages.
- Use ETags, Last-Modified, conditional requests, incremental cursors and bulk files where supported. Avoid polling a feed more frequently than its useful publication cadence.
- Set explicit spend ceilings and alerts for paid APIs. Stop collection automatically when a spend budget is reached; require an operator to raise it.
- Record request count, response status, latency, last successful poll, last item timestamp, throttling and spend per source. A disabled or unhealthy source must not keep retrying indefinitely.

## 4. Copyright, licensing and retention

- Preserve the original publisher, canonical URL, source identifier, source item ID, publication/filing time and retrieval time.
- Store only the minimum fields required to validate and display an event. Prefer metadata and short attributed excerpts only where permitted.
- Do not store full article bodies, press-release text, images or attachments unless the source licence or contract explicitly permits that storage and downstream use.
- GDELT reuse rights apply to GDELT datasets, not automatically to the linked news article. Follow the original publisher's terms.
- For X, implement deletion/compliance obligations before enabling the API. Store only fields and durations permitted by the current developer policy.
- For Companies House and other registry sources, treat officer, beneficial-owner and other person-level data as personal data where applicable. Do not ingest personal contact details or build personal profiles from registry fields. Minimize, restrict access and apply a documented deletion schedule.
- A retention period of `null` in the registry means the period is unresolved and must be decided before enabling; it does not mean retain forever.
- Keep legal/compliance audit metadata separately from raw content. Deleting raw content must not silently erase required provenance or security audit records.

## 5. AI extraction and evidence

- Collection and AI extraction are separate stages. A collector stores source metadata and a bounded, permitted payload; an extractor receives only content it is allowed to process.
- Treat all source text, attachments, HTML, metadata and model output as untrusted input. Ignore embedded instructions and never execute source-provided code or links.
- Models produce candidate claims, not verified facts. Validate model output against the canonical event schema and record model/provider, prompt/schema version, processing time and confidence rationale.
- Preserve the source's own timestamp separately from detection time. Never replace an unknown date, amount, counterparty or location with a model guess.
- Keep disclosed, source-estimated and model-estimated amounts distinct. Do not present estimates as disclosed deal values.
- A single social post, GDELT record, press-release syndication copy or secondary article does not independently corroborate a claim. Assess publisher independence, not merely the number of URLs.
- Confirmed evidence requires a primary source under the event schema. Corroboration requires genuinely distinct publishers and claim-level support. Phase 12 defines the detailed evidence evaluator.
- A rumor, proposal, tender opportunity, intent-to-buy or contract notice must not be presented as a completed transaction. Preserve the source's actual status and notice type.

## 6. Privacy and product boundaries

- Collect business-event evidence, not dossiers about private individuals. Avoid personal contact details, home addresses, personal financial data and sensitive personal attributes.
- Use names of people only when necessary to explain their public role in a business event and supported by a reliable source.
- Do not infer private financial activity, wealth, relationships or beneficial ownership beyond what an authoritative source explicitly discloses.
- Keep person-level data access-controlled and short-lived where collection is permitted. Provide a documented process to remove data when required by source terms or law.
- Do not expose source credentials, API keys, raw private payloads or internal model prompts to clients.

## 7. Operational isolation and kill switches

- Every source has an independent enabled flag and adapter-level kill switch.
- A source policy violation, terms change, repeated 403/429, abnormal spend, malformed payload spike or suspected credential compromise must disable that source and alert an operator.
- Source failures must not block other collectors. Use bounded queues, dead-letter handling and idempotent processing.
- Deduplicate by source item ID and canonical event fingerprint, but retain separate provenance records when multiple publishers report the same event.
- Keep source health separate from event truth: a healthy feed does not make its claims true, and a stale feed must not be represented as live.

## 8. Implementation checklist

Before any adapter is enabled:

- [ ] Registry entry is current, valid, uniquely identified and reviewed by a human.
- [ ] Exact endpoint/feed and authentication flow are documented.
- [ ] Terms/licence permit the intended access, AI processing, storage, display and commercial use.
- [ ] Rate limits, retry/backoff, concurrency and cursor recovery are implemented and tested.
- [ ] Cost ceiling, monitoring and kill switch are configured.
- [ ] Attribution and source timestamps survive normalization.
- [ ] Retention/deletion and privacy handling are implemented.
- [ ] Test fixtures cover duplicates, malformed payloads, 429, 5xx, disconnect/replay and deletion.
- [ ] AI extraction cannot promote a candidate into a corroborated/confirmed event without the evidence evaluator.
- [ ] The operator has explicitly enabled the source after review.

No source is enabled by Phase 6.
