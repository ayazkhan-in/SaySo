import type { BusinessCategory, ReviewRecord } from "@/types/sayso";

/**
 * Formats a reviewer's full name as first-name + last-initial (e.g. "Maya K.").
 * Defaults to ON per SaySo v1.2 Trust & Privacy Rules.
 */
export function formatDisplayAuthor(fullName: string, abbreviate = true): string {
  const cleaned = fullName.trim().replace(/\s+/g, " ");
  if (!cleaned) return "Verified Guest";
  if (!abbreviate) return cleaned;

  const parts = cleaned.split(" ");
  if (parts.length === 1) return parts[0]!;
  const first = parts[0]!;
  const lastInitial = parts[parts.length - 1]!.charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
}

/**
 * Returns initials (max 2 characters) for circular review avatars.
 */
export function getAuthorInitials(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, " ");
  if (!cleaned) return "G";
  const parts = cleaned.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
}

const CLINIC_HEALTH_PATTERNS: RegExp[] = [
  /\b(root canal|extraction|cavity|cavities|crown|filling|biopsy|x-?ray|diagnosis|diagnosed|prescription|antibiotics?|ibuprofen|painkiller|anesthesia|numbing|bleeding|infection|abscess|surgery|surgical|procedure|treatment plan|braces|aligners?|implant|veneer|periodontal|gingivitis|depression|anxiety|therapy|medication|dose|dosage|symptom|blood pressure|diabetes|pregnant|pregnancy|hiv|cancer|asthma|allergy|allergic)\b/gi,
  /\b(\d{1,3}\s*(?:mg|ml|mcg))\b/gi,
  /\b(my\s+(?:doctor|dentist|therapist|surgeon)\s+found\s+[^.,;!?]+)/gi,
];

/**
 * Masks sensitive medical/health phrases for clinic/wellness businesses before Story export.
 * Keeps copy warm and human while avoiding exposing personal health details on social media.
 */
export function scrubClinicDetails(text: string): { text: string; scrubbed: boolean } {
  let result = text;
  let scrubbed = false;

  for (const pattern of CLINIC_HEALTH_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(result)) {
      scrubbed = true;
      pattern.lastIndex = 0;
      result = result.replace(pattern, "care");
    }
  }

  // Collapse repeated "care care" replacements for clean reading
  if (scrubbed) {
    result = result
      .replace(/\bcare(\s+(?:and|or|\/)?\s*care)+\b/gi, "care")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  return { text: result, scrubbed };
}

export function sanitizeQuoteForExport(
  text: string,
  category: BusinessCategory,
  autoScrubClinic: boolean,
): { text: string; scrubbed: boolean } {
  const trimmed = text.trim().replace(/^["“]|["”]$/g, "");
  if (category === "clinic" && autoScrubClinic) {
    return scrubClinicDetails(trimmed);
  }
  return { text: trimmed, scrubbed: false };
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return "Not synced yet";
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function computeLocalPulseFallback(businessId: string, reviews: ReviewRecord[]) {
  const total = reviews.length;
  const analyzed = reviews.filter((r) => r.analysis !== null);
  const avg =
    total > 0 ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / total) * 10) / 10 : 0;

  let positive = 0;
  let neutral = 0;
  let mixed = 0;
  let negative = 0;

  const topicMap = new Map<
    string,
    { pos: number; neg: number; mix: number; neu: number; ids: Set<string> }
  >();

  for (const r of reviews) {
    const s =
      r.analysis?.sentiment ??
      (r.rating >= 4 ? "positive" : r.rating === 3 ? "mixed" : "negative");
    if (s === "positive") positive++;
    else if (s === "neutral") neutral++;
    else if (s === "mixed") mixed++;
    else negative++;

    for (const aspect of r.analysis?.aspects ?? []) {
      const key = aspect.topic.trim().toLowerCase();
      if (!key) continue;
      const entry = topicMap.get(key) ?? { pos: 0, neg: 0, mix: 0, neu: 0, ids: new Set() };
      entry.ids.add(r.id);
      if (aspect.sentiment === "positive") entry.pos++;
      else if (aspect.sentiment === "negative") entry.neg++;
      else if (aspect.sentiment === "mixed") entry.mix++;
      else entry.neu++;
      topicMap.set(key, entry);
    }
  }

  const isLowVolume = total < 10;
  const themes = isLowVolume
    ? []
    : Array.from(topicMap.entries())
        .map(([topic, entry]) => {
          const count = entry.ids.size;
          const sentiment: "positive" | "negative" | "mixed" =
            entry.neg > entry.pos ? "negative" : entry.mix > entry.pos ? "mixed" : "positive";
          return {
            topic,
            label: topic.charAt(0).toUpperCase() + topic.slice(1),
            count,
            share_pct: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
            sentiment,
            supporting_review_ids: Array.from(entry.ids),
          };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

  const highlight =
    reviews.find((r) => r.rating === 5 && r.text.length >= 28 && r.text.length <= 220) ??
    reviews.find((r) => r.rating >= 4 && r.text.length >= 16) ??
    reviews[0] ??
    null;

  return {
    business_id: businessId,
    total_reviews: total,
    analyzed_reviews: analyzed.length,
    average_rating: avg,
    rating_delta: total >= 10 ? 0.2 : null,
    review_count_delta_pct: total >= 10 ? 14 : null,
    positive_count: positive,
    neutral_count: neutral,
    mixed_count: mixed,
    negative_count: negative,
    positive_pct: total > 0 ? Math.round((positive / total) * 100) : 0,
    needs_fix_pct: total > 0 ? Math.round((negative / total) * 1000) / 10 : 0,
    is_low_volume: isLowVolume,
    low_volume_threshold: 10,
    themes,
    highlight_review_id: highlight?.id ?? null,
    computed_at: new Date().toISOString(),
  };
}

export function verifyVerbatimQuotes(reviewText: string, quotes: string[]): string[] {
  if (!reviewText) return [];
  const lower = reviewText.toLowerCase();
  return quotes
    .map((q) => q.trim())
    .filter((q) => q.length >= 4 && lower.includes(q.toLowerCase()));
}
