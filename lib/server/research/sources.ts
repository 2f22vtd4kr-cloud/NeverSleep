import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import type { SourceType } from "../../event-schema.ts";
import { SOURCE_REGISTRY } from "../../source-registry-data.ts";
import { isSourceEnabled, parseSourceRegistry } from "../../source-registry.ts";

/**
 * Live collectors. Only published machine-readable feeds and public APIs are used
 * (RSS/Atom/JSON); there is no HTML scraping. X (Twitter) is intentionally absent:
 * without paid API access there is no permitted way to read it.
 */

export interface SourceItem {
  url: string;
  title: string;
  /** Plain-text description from the feed, tags stripped, bounded. */
  description: string;
  publishedAt: string | null;
  publisher: string;
  sourceType: Exclude<SourceType, "fixture">;
  feedId: string;
  author: string | null;
}

export interface FeedDefinition {
  id: string;
  label: string;
  url: string;
  /** Registry entry authorizing this exact source. Unregistered feeds are never polled. */
  sourceId?: string;
  kind: "rss" | "atom" | "hn";
  /** Publisher used when the item itself does not name one. */
  publisher: string;
  sourceType: Exclude<SourceType, "fixture">;
  /** Wire services carry company-issued releases: primary evidence. */
  maxItems: number;
}

const GOOGLE_NEWS = (query: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:1d`)}&hl=en-US&gl=US&ceid=US:en`;

export const FEEDS: readonly FeedDefinition[] = [
  { id: "techcrunch", label: "TechCrunch", url: "https://techcrunch.com/feed/", kind: "rss", publisher: "TechCrunch", sourceType: "news_media", maxItems: 20 },
  { id: "crunchbase-news", label: "Crunchbase News", url: "https://news.crunchbase.com/feed/", kind: "rss", publisher: "Crunchbase News", sourceType: "news_media", maxItems: 20 },
  { id: "siliconangle", label: "SiliconANGLE", url: "https://siliconangle.com/feed/", kind: "rss", publisher: "SiliconANGLE", sourceType: "news_media", maxItems: 20 },
  { id: "prnewswire", label: "PR Newswire", url: "https://www.prnewswire.com/rss/news-releases-list.rss", kind: "rss", publisher: "PR Newswire", sourceType: "official_company", maxItems: 30 },
  { id: "globenewswire", label: "GlobeNewswire", url: "https://www.globenewswire.com/RssFeed/orgclass/1/feedTitle/GlobeNewswire%20-%20News%20about%20Public%20Companies", kind: "rss", publisher: "GlobeNewswire", sourceType: "official_company", maxItems: 30 },
  { id: "openai-news", label: "OpenAI News", url: "https://openai.com/news/rss.xml", sourceId: "openai-news-rss", kind: "rss", publisher: "OpenAI", sourceType: "official_company", maxItems: 30 },
  { id: "google-ai-news", label: "Google AI News", url: "https://blog.google/innovation-and-ai/technology/ai/rss/", sourceId: "google-ai-news-rss", kind: "rss", publisher: "Google", sourceType: "official_company", maxItems: 30 },
  { id: "deepmind-blog", label: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", sourceId: "deepmind-blog-rss", kind: "rss", publisher: "Google DeepMind", sourceType: "official_company", maxItems: 30 },
  { id: "huggingface-blog", label: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml", sourceId: "huggingface-blog-rss", kind: "rss", publisher: "Hugging Face", sourceType: "official_company", maxItems: 30 },
  { id: "mistral-news", label: "Mistral AI News", url: "https://mistral.ai/news/rss", sourceId: "mistral-news-rss", kind: "rss", publisher: "Mistral AI", sourceType: "official_company", maxItems: 30 },
  { id: "sec-8k", label: "SEC EDGAR 8-K", url: "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&count=60&output=atom", sourceId: "sec-edgar-filings", kind: "atom", publisher: "SEC EDGAR", sourceType: "regulatory_filing", maxItems: 60 },
  { id: "google-news-funding", label: "Google News: funding", url: GOOGLE_NEWS('raises funding "Series"'), kind: "rss", publisher: "Google News", sourceType: "news_media", maxItems: 25 },
  { id: "google-news-acquisitions", label: "Google News: acquisitions", url: GOOGLE_NEWS("acquires OR acquisition company deal"), kind: "rss", publisher: "Google News", sourceType: "news_media", maxItems: 25 },
  { id: "hacker-news", label: "Hacker News", url: "https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=40&query=raises%20OR%20acquires%20OR%20funding", kind: "hn", publisher: "Hacker News", sourceType: "social", maxItems: 40 },
];

/** SEC asks automated clients to declare who they are. */
const USER_AGENT = "NeverSleep/0.1 business-activity research (ops@neversleep.app)";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  textNodeName: "#text",
  processEntities: true,
  htmlEntities: true,
  trimValues: true,
});

const ENTITY_MAP: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&nbsp;": " " };

export function plainText(value: unknown, max = 600): string {
  const raw = typeof value === "string" ? value : value && typeof value === "object" && "#text" in value ? String((value as { "#text": unknown })["#text"]) : "";
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (match) => ENTITY_MAP[match] ?? match)
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function isoOrNull(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const ms = typeof value === "number" ? value * 1000 : Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) if (key.startsWith("utm_")) url.searchParams.delete(key);
    return url.toString();
  } catch {
    return null;
  }
}

const asArray = <T>(value: T | T[] | undefined): T[] => (value === undefined ? [] : Array.isArray(value) ? value : [value]);

function parseRss(xml: string, feed: FeedDefinition): SourceItem[] {
  const doc = parser.parse(xml);
  const items = asArray(doc?.rss?.channel?.item) as Record<string, unknown>[];
  const out: SourceItem[] = [];
  for (const item of items.slice(0, feed.maxItems)) {
    const url = httpsUrl(typeof item.link === "string" ? item.link : plainText(item.link));
    let title = plainText(item.title, 300);
    if (!url || !title) continue;
    // Google News aggregates other publishers: attribute the original outlet, not Google.
    let publisher = feed.publisher;
    const source = item.source as { "#text"?: string } | string | undefined;
    if (feed.id.startsWith("google-news") && source) {
      const outlet = plainText(source, 160);
      if (outlet) {
        publisher = outlet;
        title = title.replace(new RegExp(`\\s+-\\s+${outlet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "");
      }
    }
    const description = feed.id.startsWith("google-news") ? "" : plainText(item.description ?? item["content:encoded"], 600);
    out.push({
      url, title, description, publisher, sourceType: feed.sourceType, feedId: feed.id,
      publishedAt: isoOrNull(item.pubDate ?? item["dc:date"]),
      author: plainText(item["dc:creator"] ?? item.author, 160) || null,
    });
  }
  return out;
}

function parseAtom(xml: string, feed: FeedDefinition): SourceItem[] {
  const doc = parser.parse(xml);
  const entries = asArray(doc?.feed?.entry) as Record<string, unknown>[];
  const out: SourceItem[] = [];
  for (const entry of entries.slice(0, feed.maxItems)) {
    const link = asArray(entry.link as Record<string, string> | Record<string, string>[])[0];
    const url = httpsUrl(link?.["@href"]);
    const title = plainText(entry.title, 300);
    if (!url || !title) continue;
    out.push({
      url, title, description: plainText(entry.summary, 600), publisher: feed.publisher, sourceType: feed.sourceType,
      feedId: feed.id, publishedAt: isoOrNull(entry.updated), author: null,
    });
  }
  return out;
}

function parseHn(json: string, feed: FeedDefinition): SourceItem[] {
  const hits = (JSON.parse(json) as { hits?: Record<string, unknown>[] }).hits ?? [];
  const out: SourceItem[] = [];
  for (const hit of hits.slice(0, feed.maxItems)) {
    const title = plainText(hit.title, 300);
    if (!title || typeof hit.objectID !== "string") continue;
    const linked = httpsUrl(hit.url);
    out.push({
      url: `https://news.ycombinator.com/item?id=${hit.objectID}`,
      title,
      description: linked ? `Linked article: ${linked}` : "",
      publisher: feed.publisher, sourceType: feed.sourceType, feedId: feed.id,
      publishedAt: isoOrNull(hit.created_at), author: typeof hit.author === "string" ? hit.author.slice(0, 160) : null,
    });
  }
  return out;
}

export interface FeedResult {
  feedId: string;
  ok: boolean;
  items: SourceItem[];
  error?: string;
  ms: number;
}

export async function fetchFeed(feed: FeedDefinition, timeoutMs = 12_000): Promise<FeedResult> {
  const started = Date.now();
  try {
    const response = await fetch(feed.url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, application/atom+xml, application/json, text/xml;q=0.9" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!response.ok) return { feedId: feed.id, ok: false, items: [], error: `HTTP ${response.status}`, ms: Date.now() - started };
    const body = await response.text();
    const items = feed.kind === "hn" ? parseHn(body, feed) : feed.kind === "atom" ? parseAtom(body, feed) : parseRss(body, feed);
    return { feedId: feed.id, ok: true, items, ms: Date.now() - started };
  } catch (error) {
    return { feedId: feed.id, ok: false, items: [], error: error instanceof Error ? error.name + ": " + error.message : "unknown", ms: Date.now() - started };
  }
}

export async function collectAll(options: {
  feeds?: readonly FeedDefinition[];
  registry?: unknown;
  fetcher?: (feed: FeedDefinition) => Promise<FeedResult>;
} = {}): Promise<FeedResult[]> {
  const registry = parseSourceRegistry(options.registry ?? SOURCE_REGISTRY);
  if (!registry.ok) return [];
  const authorizedFeeds = (options.feeds ?? FEEDS).filter((feed) => feed.sourceId && isSourceEnabled(registry, feed.sourceId));
  const fetcher = options.fetcher ?? fetchFeed;
  return Promise.all(authorizedFeeds.map((feed) => fetcher(feed)));
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Headlines that plausibly describe a business event. Cheap gate before paying for extraction. */
const SIGNAL = /\b(rais(e|es|ed|ing)|funding|fund(s|ed)?\b|series [a-h]\b|seed round|pre-seed|venture|invest(s|ed|ment)|acquir(e|es|ed|ing)|acquisition|merger|merg(e|es|ing)|to buy|buys|takeover|partner(s|ship)?|alliance|launch(es|ed)?|unveil(s|ed|ing)?|introduc(e|es|ed|ing)|releas(e|es|ed|ing)|ships|now available|rolls out|ipo\b|goes public|listing|valuation|contract|agreement|deal\b|definitive|award(ed)?|financing|private placement|offering)\b/i;
const NOISE = /\b(webinar|podcast|how to|opinion|newsletter|recap|week in review|this week|earnings call transcript|dividend|annual meeting|stock (rises|falls|jumps))\b/i;

export function looksLikeBusinessEvent(item: SourceItem): boolean {
  if (item.feedId === "sec-8k") return /Item (1\.01|2\.01|3\.02)/.test(item.description);
  const text = `${item.title} ${item.description.slice(0, 200)}`;
  return SIGNAL.test(text) && !NOISE.test(item.title);
}
