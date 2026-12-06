# Source inventory

**Reviewed:** 2026-12-05

**Scope:** source research and planning. This document does not authorize collection, copying, storage, or redistribution beyond the source terms. Current enablement is recorded in `docs/INGESTION_POLICY.md`: SEC EDGAR 8-K is the sole operator-approved feed; all other registry entries remain disabled.

## Selection principles

Never Sleep needs evidence of business activity, not the largest possible stream of internet text. Prefer first-party announcements and public records. Use broad news/event indexes to discover leads, then verify the original publisher's source. Treat source access, reuse rights, and evidence quality as separate questions.

The registry in `lib/source-registry-data.ts` is a planning inventory. A source marked `recommended_initial` is a candidate for implementation review, not permission to turn it on. Unknown terms, costs, or limits stay explicit and block enablement.

## Source comparison

| Source | Owner / coverage | Access and authentication | Freshness / rate limits | Cost and reuse | Event value and limitations | Decision |
|---|---|---|---|---|---|---|
| **SEC EDGAR submissions, filings and XBRL** | U.S. Securities and Exchange Commission; U.S. and foreign issuers filing with the SEC | Public data.sec.gov JSON APIs; SEC filing search also offers RSS/Atom. No API key for data.sec.gov; identify automated clients with a descriptive User-Agent. | Submissions API updates as filings are disseminated, typically under a second; XBRL data typically under a minute. SEC fair-access ceiling is 10 requests/second across machines; SEC can throttle further. | Public access is free. Follow SEC fair-access and security policy. Preserve accession number, filing type, issuer, accepted/published timestamps and canonical filing URL. | Strong primary evidence for public-company disclosures. 8-K, Form D, S-4 and ownership filings may be useful, but require form/item-specific classification; not every filing is a de
…[1 chars truncated — re-run with head/grep/tail for full output]…
 700 HTTP requests/minute, 600 visualizations/downloads in under six minutes per IP, and three concurrent bulk downloads. | Procurement notices may be freely reused commercially and non-commercially unless otherwise noted. TED website editorial content is CC BY 4.0; clear additional rights for third-party content or identifiable people. Attribute the notice and link to TED. | Primary evidence of public procurement and contract awards. Distinguish contract-award notices from tender opportunities; framework/estimated values are not necessarily paid transaction values. | **Recommended initial source** for commercial contracts, with careful notice-type semantics. |
| **Companies House Streaming API** | Companies House, United Kingdom; companies registered in England, Wales, Scotland and Northern Ireland | Authenticated long-lived stream; API key. Stream events include resource URI, type, publication time and timepoint. Snapshots are needed for initial state; stream alone is not a full historical dataset. | Maximum two concurrent connections per account. On 429 wait at least one minute before reconnecting; retryable errors after ten seconds. REST API separately allows 600 requests per five minutes. Persist timepoints to resume without gaps. | No fee was stated in the reviewed API pages, but source-specific reuse/licensing and personal-data conditions have not been fully cleared. The UK Open Government Licence does not cover personal data. | Official corporate registry changes are useful signals, but most changes are administrative. Share allotments, charges and PSC changes are not automatically proof of a transaction. Minimize officer/PSC personal data. | **Candidate; do not enable** until source-specific reuse terms and data-protection handling are reviewed. |
| **GLEIF LEI and relationship data** | Global Legal Entity Identifier Foundation; global LEI-registered entities | GLEIF API and bulk Golden Copy files. No authentication is indicated for public lookups. | No numeric API rate limit was found in the reviewed primary terms/documentation. Prefer bulk files for bulk enrichment; do not invent a polling budget. | GLEIF states its Access Service is free and LEI/LE-RD data are CC0. Use only the offered Access Service; do not bypass technical controls or imply GLEIF endorsement. | Entity reference and relationship enrichment, not a real-time deal feed. LEI relationship records may lag events and are based on submitted/validated third-party information. | **Supporting enrichment candidate**, not a first event collector. |
| **USAspending.gov API** | U.S. Department of the Treasury; U.S. federal contracts, grants, loans and other awards | Public V2 API; documented endpoints do not currently require authentication. Search, award detail, transaction and bulk-download endpoints exist. | A general API rate limit was not established from the reviewed endpoint documentation. Check response headers and ask the API owner before setting a production polling budget. Data is agency-reported and updated on reporting schedules, not a real-time transaction tape. | Public API access is available without a stated fee on the documentation reviewed. Confirm reuse, attribution and retention terms before enabling. | Useful for government contracts and grants, including recipient, agency, obligation and geography. Federal obligations are not equivalent to private-sector deals or cash received; preserve award/transaction semantics. | **Candidate** after terms, data dictionary and rate budget review. |
| **GDELT Event Database / Global Knowledge Graph** | The GDELT Project; global news coverage and 65 live-translated languages | Public bulk files and analysis/query services; no API key is described for published data files. | Event and GKG streams update every 15 minutes. Do not treat the 15-minute batch cadence as a guarantee of article publication latency or source completeness. | GDELT says its datasets are free for academic, commercial and government use and may be redistributed with citation and a link to GDELT. That permission does not grant rights to republish the original linked news articles. | Broad multilingual discovery and geographic hints. Machine-coded events have false positives, actor/location ambiguity and uneven coverage. Follow each URL to the original publisher before extracting a claim. | **Candidate discovery layer**, never a corroborating source by itself. |
| **X API** | X Corp.; global social posts | Official API only, using the current developer console and documented authentication. No scraping or unofficial endpoints. | Endpoint-specific limits must be checked in the current developer console/docs at implementation time. Do not hard-code a generic cap. | Official developer pricing currently shows pay-per-use billing and $0.005 per post read; prices can change. Developer terms, content storage/deletion rules and policy access were not fully reviewed for this inventory. | Can surface first-party announcements and investor/company posts quickly, but impersonation, promotion, rumours and reposts are common. A social post alone must never establish corroboration. | **Deferred** pending terms review, budget controls and deletion compliance. |
| **Official company / investor newsroom RSS and press releases** | Individual companies, investors, portfolio companies and public bodies; coverage varies by publisher | Publisher-specific RSS/Atom, press-release pages, email alerts or documented APIs. Prefer explicit feeds and documented access; assess each publisher independently. | Publisher-specific cadence and limits. Poll conservatively with conditional requests and backoff; no universal rate limit exists. | No blanket licence. Review each publisher's terms and any wire-service rights. Link and attribute; retain only permitted metadata/excerpts. | Often the best first-party source for funding, acquisitions, partnerships, launches and portfolio activity. Coverage is selective and announcements may be promotional or incomplete. | **High-priority source family.** Approve publishers one by one; no generic allowlist. |
| **Licensed business-news feeds** | Commercial providers such as Reuters/LSEG, Bloomberg and other licensed news/data vendors; global but product-specific | Contracted APIs, feeds or terminals; authentication and permitted use vary by product. | Contract-specific latency, quotas and service levels. | Requires a written commercial licence. Confirm derived-data, model processing, excerpt display, storage, caching, redistribution, user display and audit rights before implementation. | Useful for discovery and independent coverage, but secondary reporting must be linked to the original evidence and source independence assessed. | **Not selected** until budget, vendor and rights are approved. |

## Recommended starting set

1. **SEC EDGAR submissions / filing RSS** — best first collector: primary, structured, free public access and a documented fair-access budget.
2. **TED Search API / RSS** — a second primary stream for public procurement awards, with documented reuse and published rate guidance.
3. **Selected official company and investor newsroom feeds** — strong direct announcements, but each publisher must pass an individual terms/access review.
4. **USAspending.gov** — add after its terms, rate budget and update semantics are confirmed; useful for U.S. government awards rather than private transactions.

Use GLEIF as enrichment rather than an event source. Keep Companies House pending legal/privacy review. Keep GDELT as discovery-only until false-positive controls are implemented. Defer X until policy and spend controls are settled. Do not subscribe to licensed news feeds without a contract.

## Assessment of existing commercial-news feed candidates (2026-12-05)

This review checked publisher-published terms pages, not merely whether a public RSS URL responds. It is a conservative engineering screen, not legal advice. None of these sources is approved for commercial collection, model processing, storage, or display by this review. Their current `FEEDS` definitions are not registry-authorized (`sourceId` is absent, except for SEC); `collectAll` therefore cannot poll them. Keep that fail-closed behavior.

| Existing feed | Terms/access finding | Decision for Never Sleep |
|---|---|---|
| **TechCrunch RSS** | TechCrunch's RSS terms allow displaying only feed-provided content with attribution and a link to the full article. They prohibit modifying feed content and advertising within the feed, and reserve the right to discontinue access. The terms do not grant a clear commercial aggregation, AI-processing, or metadata-retention licence. | **Hold; request written commercial permission** covering the intended workflow. Do not infer commercial rights from the existence of RSS. |
| **Crunchbase News RSS** | The current Crunchbase terms prohibit crawling/scraping/spidering and automated extraction; they restrict copying/storing significant portions and require prior written consent for other use. The narrow allowance for insubstantial excerpts does not authorize an automated commercial news-ingestion pipeline. | **Do not poll** the feed or site. Only revisit with an explicit written licence and an authorized access method. |
| **SiliconANGLE RSS** | SiliconANGLE's terms reserve its content rights and limit viewing/printing to personal use; they prohibit republishing, selling, copying, or redistributing material unless specifically designated for redistribution. No commercial RSS licence was found. | **Hold; no ingestion or display** absent specific written permission. Linking to an article is not a licence to copy its feed content. |
| **PR Newswire RSS** | PR Newswire's published terms and widget/feed guidance require express prior written consent for commercial use. A formal content-feed licence may specify permitted display, storage, attribution, and redistribution. | **Do not use without a signed commercial licence.** PR Newswire's written-permission gate is explicit. |
| **GlobeNewswire RSS** | GlobeNewswire exposes RSS/Atom feeds, but the public terms reviewed do not establish that feed availability grants this commercial product rights to retain, process with AI, or republish content. Public material also identifies unauthorized copying of distributed releases as a copyright concern. The exact commercial feed licence and permitted metadata/excerpt use remain unverified. | **Hold; ask GlobeNewswire for written feed terms/licensing** before polling. Do not treat RSS availability as authorization. |
| **Google News RSS (funding/acquisitions)** | Google News RSS is not a publisher feed or a documented commercial news API. Google Terms require respect for third-party content rights and prohibit automated access that violates machine-readable instructions; the feed does not grant rights to the linked publishers' reporting. The reported feed copyright notice limits reuse to personal feed-reader use. | **Remove from the commercial collector path.** Use licensed news search or publisher-direct sources instead; never treat Google News as the publisher or corroborating evidence. |

### Recommendation

Do **not** enable any of the above feeds as the next commercial collector on the current evidence. The most practical permitted path is a **small, curated set of company and investor newsroom RSS/Atom feeds**, selected one publisher at a time. Before adding each one, verify the exact publisher feed and terms, confirm commercial access plus metadata/AI/storage/display permissions, document a conservative poll budget and attribution, and set a short concrete retention window. Keep the publisher's canonical article URL and provenance; do not retain article bodies. If a newsroom has no documented feed permission, request written permission or use an explicitly licensed business-news API. A licensed wire or aggregator feed is a viable alternative only after budget and contract approval.

**Assessment date:** 2026-12-05. Terms and product offerings can change; re-check primary terms and obtain legal review where ambiguous before enabling a source. This assessment does not change the registry, feed allowlist, source enablement, or ingestion policy.

### Publisher terms reviewed
- [TechCrunch RSS Terms of Use](https://techcrunch.com/rss-terms-of-use/)
- [Crunchbase Terms of Service](https://about.crunchbase.com/terms-of-service/)
- [SiliconANGLE Terms of Use](https://siliconangle.com/terms-of-use/)
- [PR Newswire Terms of Use](https://www.prnewswire.com/terms-of-use/)
- [GlobeNewswire Terms and Conditions](https://www.globenewswire.com/terms-and-conditions/) — page could not be retrieved during this review; commercial feed rights remain unresolved.
- [Google Terms of Service](https://policies.google.com/terms) — not a standalone Google News RSS licence; linked publishers retain their own rights.

## Primary references

All URLs below were reviewed on 2026-12-03. Re-check live documentation and contracts immediately before an adapter is enabled.

### SEC
- [Accessing EDGAR Data and fair access](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data)
- [EDGAR APIs and update schedule](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- [SEC developer resources](https://www.sec.gov/about/developer-resources)
- [SEC RSS feeds](https://www.sec.gov/files/about/secrss.shtml)
- [SEC structured-disclosure RSS cadence](https://www.sec.gov/data-research/structured-data/structured-disclosure-rss-feeds)

### Companies House
- [Streaming API overview, connection limits and reconnect guidance](https://developer-specs.company-information.service.gov.uk/streaming-api/guides/overview)
- [REST API rate limits](https://developer-specs.company-information.service.gov.uk/guides/rateLimiting)
- [UK Open Government Licence and personal-data exclusion](https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/open-government-licence/)

### TED
- [TED Search API](https://docs.ted.europa.eu/api/latest/search.html)
- [TED reuse and bulk download](https://docs.ted.europa.eu/ODS/latest/reuse/index.html)
- [TED reuse guidance and publication schedule](https://ted.europa.eu/en/help/data-reuse)
- [TED developers' corner and fair-usage policy](https://ted.europa.eu/en/simap/developers-corner-for-reusers)
- [TED legal notice and reuse terms](https://ted.europa.eu/en/legal-notice)

### GLEIF
- [GLEIF API](https://www.gleif.org/en/lei-data/gleif-api)
- [LEI Data Terms of Use](https://www.gleif.org/en/meta/lei-data-terms-of-use)

### USAspending
- [USAspending API overview](https://api.usaspending.gov/)
- [V2 endpoint documentation](https://api.usaspending.gov/docs/endpoints)

### GDELT
- [GDELT terms of use](https://www.gdeltproject.org/about.html)
- [GDELT data and update cadence](https://www.gdeltproject.org/data.html)

### X
- [Official X Developer Platform and current pricing](https://developer.x.com/)
- [X API documentation](https://docs.x.com/)

### Other official feeds / licensing
- [European Central Bank RSS feeds](https://www.bankingsupervision.europa.eu/home/rss/html/index.en.html)
- [European Commission press releases and notifications](https://commission.europa.eu/about/contact/press-services/press-releases-and-notifications_en)
- [Commercial API rate-limit defaults are service-specific; api.data.gov guidance](https://api.data.gov/docs/rate-limits/)

## Open questions before Phase 10

- Confirm source-specific Companies House reuse terms and lawful handling of personal data in officer/PSC records.
- Confirm USAspending rate limits, data refresh schedules, API attribution and reuse/retention terms with its owner.
- Review X Developer Agreement and policy in full, including deletion, derived data, model processing and redistribution.
- Decide whether any paid news provider is commercially justified and obtain a written licence before storing or processing content.
- For each official newsroom feed, record the publisher, exact feed URL, terms page, polling budget, attribution format and retention permission as a separate registry entry.


## Official AI product-announcement feed candidates (2026-12-06)

The following first-party RSS endpoints were checked from the publisher URLs and returned HTTP 200 on 2026-12-06. They are registered as disabled candidates only. A working RSS endpoint is not, by itself, proof of permission for commercial ingestion, model processing, retention or display. The current registry deliberately leaves terms dates and rate limits unverified, so collectAll cannot poll these sources until the source owner documents the required permissions and poll budget.

| Publisher | Registered feed | What the LLM may accept | Current decision |
|---|---|---|---|
| OpenAI | https://openai.com/news/rss.xml | Explicitly released AI product/model announcements only | Candidate; terms and polling budget unresolved |
| Google The Keyword (AI) | https://blog.google/innovation-and-ai/technology/ai/rss/ | AI product launches with explicit availability | Candidate; terms and polling budget unresolved |
| Google DeepMind | https://deepmind.google/blog/rss.xml | Released models/products; exclude research papers and benchmarks | Candidate; terms and polling budget unresolved |
| Hugging Face | https://huggingface.co/blog/feed.xml | Official Hugging Face model/product releases only; exclude community tutorials | Candidate; mixed authorship and reuse rights need review |
| Mistral AI | https://mistral.ai/news/rss | Explicit Mistral product/model releases | Candidate; terms and polling budget unresolved |

The event extractor now has a strict AI product-release rule: a named model/product and an explicit launch, release or availability statement are required. Research papers, benchmarks, safety/policy updates, tutorials and commentary are excluded. No candidate is enabled by this change.
