import type { ActivityEvent } from "./demo-data.ts";
import { formatCategory } from "./event-format.ts";

/** Sector labels are derived only from the event's attributed title and summary. */
export function eventSector(event: ActivityEvent): string {
  const text = `${event.title} ${event.summary}`.toLowerCase();
  const sectors: [RegExp, string][] = [
    [/\b(ai|artificial intelligence|machine learning|llm|large language model|generative ai|agentic)\b/, "AI & software"],
    [/\b(biotech|biopharma|pharma|medicine|medical|health|clinical)\b/, "Health & biotech"],
    [/\b(fintech|payments?|banking|financial technology)\b/, "Fintech"],
    [/\b(energy|solar|battery|climate|renewable|grid)\b/, "Energy & climate"],
    [/\b(semiconductor|chip|gpu|silicon)\b/, "Semiconductors"],
    [/\b(cybersecurity|security platform|threat detection)\b/, "Cybersecurity"],
    [/\b(robotics|robot|autonomous)\b/, "Robotics"],
  ];
  return sectors.find(([pattern]) => pattern.test(text))?.[1] ?? formatCategory(event.category);
}

/** Green is reserved for AI product releases and materially large financial events. */
export function isAiProductLaunch(event: ActivityEvent): boolean {
  return event.category === "launch" && /\b(ai|artificial intelligence|machine learning|llm|large language model|generative ai|agentic)\b/i.test(`${event.title} ${event.summary}`);
}

export function disclosedAmountValue(value: string): number | null {
  const match = value.replace(/,/g, "").match(/(?:[$€£¥₹]\s*)?(\d+(?:\.\d+)?)\s*(k|m|mm|mn|b|bn|t|thousand|million|billion|trillion)?\b/i);
  if (!match) return null;
  const multiplier: Record<string, number> = { k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, mn: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9, t: 1e12, trillion: 1e12 };
  return Number(match[1]) * (multiplier[(match[2] ?? "").toLowerCase()] ?? 1);
}

export function isExceptionalFinancialEvent(event: ActivityEvent): boolean {
  if (event.category !== "funding" && event.category !== "acquisition" && event.category !== "deal") return false;
  // The $50M editorial threshold is deliberately USD-only; no cross-currency ranking is implied.
  if (!event.value.trim().startsWith("$")) return false;
  const amount = disclosedAmountValue(event.value);
  return amount !== null && amount >= 50_000_000 && !/\best\.?$/i.test(event.value);
}

export function isEmeraldEvent(event: ActivityEvent): boolean {
  return isAiProductLaunch(event) || isExceptionalFinancialEvent(event);
}
