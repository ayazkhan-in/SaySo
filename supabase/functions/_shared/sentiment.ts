import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

export type SentimentLabel = "positive" | "neutral" | "negative" | "mixed";

export interface ReviewInput {
  id: string;
  rating: number;
  text: string;
}

export interface ReviewAspectOutput {
  topic: string;
  sentiment: SentimentLabel;
  quote?: string;
}

export interface ReviewAnalysisOutput {
  review_id: string;
  sentiment: SentimentLabel;
  aspects: ReviewAspectOutput[];
  verbatim_quotes: string[];
  language: string;
  confidence: number;
  model: string;
}

const BATCH_SIZE = 20;

const TOPIC_KEYWORDS: Array<{ topic: string; words: string[] }> = [
  { topic: "staff_service", words: ["staff", "service", "friendly", "helpful", "rude", "attentive", "polite", "team", "barista", "stylist", "doctor", "trainer"] },
  { topic: "wait_time", words: ["wait", "line", "queue", "slow", "delay", "minutes", "hour", "appointment", "late"] },
  { topic: "quality", words: ["quality", "fresh", "best", "amazing", "great", "perfect", "poor", "bad", "terrible", "stale", "broken", "average"] },
  { topic: "price_value", words: ["price", "pricing", "value", "worth", "expensive", "overpriced", "affordable", "cheap", "cost"] },
  { topic: "cleanliness", words: ["clean", "spotless", "hygiene", "hygienic", "dirty", "messy", "smell", "sanitize"] },
  { topic: "ambiance", words: ["vibe", "ambiance", "atmosphere", "cozy", "music", "loud", "quiet", "interior", "lighting", "decor"] },
  { topic: "food_drinks", words: ["coffee", "latte", "espresso", "tea", "croissant", "pastry", "cake", "food", "bread", "bun", "taste", "delicious", "cold"] },
  { topic: "booking_access", words: ["book", "booking", "parking", "location", "easy", "hard", "website", "slot"] },
  { topic: "results", words: ["haircut", "color", "treatment", "results", "pain", "relief", "workout", "equipment", "classes", "skin"] },
];

const POSITIVE_WORDS = [
  "love", "loved", "great", "amazing", "awesome", "best", "friendly", "clean",
  "fresh", "warm", "delicious", "perfect", "refreshing", "recommended",
  "recommend", "fantastic", "wonderful", "attentive", "quick", "fast",
  "comfortable", "worth", "excellent", "polite", "spotless", "cozy",
];

const NEGATIVE_WORDS = [
  "bad", "worst", "rude", "slow", "dirty", "cold", "overpriced", "expensive",
  "wait", "waited", "line", "queue", "delay", "delayed", "terrible", "awful",
  "poor", "disappointed", "disappointing", "noisy", "loud", "crowded", "stale",
  "hard", "never", "unhelpful", "messy", "late", "wrong", "missing",
];

function slugifyTopic(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

function titleFromSlug(slug: string): string {
  return slug
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function verifyQuotes(text: string, quotes: unknown): string[] {
  if (!Array.isArray(quotes)) return [];
  const lowerText = text.toLowerCase();
  const seen = new Set<string>();
  const verified: string[] = [];

  for (const raw of quotes) {
    if (typeof raw !== "string") continue;
    const candidate = raw.trim();
    if (candidate.length < 4 || candidate.length > 260) continue;
    const lowerCandidate = candidate.toLowerCase();
    if (!lowerText.includes(lowerCandidate)) continue;
    if (seen.has(lowerCandidate)) continue;
    seen.add(lowerCandidate);
    verified.push(candidate);
  }
  return verified.slice(0, 4);
}

function extractFirstSentenceQuote(text: string): string | null {
  const cleaned = text.trim();
  if (!cleaned) return null;
  const parts = cleaned.split(/(?<=[.!?])\s+/);
  const first = parts[0]?.trim() ?? cleaned;
  return first.length <= 180 ? first : first.slice(0, 177).trimEnd();
}

function analyzeHeuristic(review: ReviewInput): ReviewAnalysisOutput {
  const text = (review.text ?? "").trim();
  const lower = text.toLowerCase();

  let posHits = 0;
  let negHits = 0;
  for (const w of POSITIVE_WORDS) {
    if (new RegExp(`\\b${w}\\b`, "i").test(lower)) posHits++;
  }
  for (const w of NEGATIVE_WORDS) {
    if (new RegExp(`\\b${w}\\b`, "i").test(lower)) negHits++;
  }

  let sentiment: SentimentLabel;
  if (review.rating >= 4 && negHits >= 2 && posHits >= 1) {
    sentiment = "mixed";
  } else if (review.rating >= 4) {
    sentiment = negHits > posHits + 1 ? "mixed" : "positive";
  } else if (review.rating <= 2) {
    sentiment = posHits >= 2 && negHits <= 2 ? "mixed" : "negative";
  } else {
    if (posHits > 0 && negHits > 0) sentiment = "mixed";
    else if (posHits > negHits) sentiment = "positive";
    else if (negHits > posHits) sentiment = "negative";
    else sentiment = "neutral";
  }

  const aspects: ReviewAspectOutput[] = [];
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);

  for (const entry of TOPIC_KEYWORDS) {
    const matched = entry.words.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower));
    if (!matched) continue;

    const matchingSentence = sentences.find((s) =>
      entry.words.some((w) => new RegExp(`\\b${w}\\b`, "i").test(s))
    );
    let aspectSentiment: SentimentLabel = sentiment;
    if (matchingSentence) {
      const sPos = POSITIVE_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(matchingSentence)).length;
      const sNeg = NEGATIVE_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(matchingSentence)).length;
      if (sPos > 0 && sNeg > 0) aspectSentiment = "mixed";
      else if (sNeg > sPos) aspectSentiment = "negative";
      else if (sPos > sNeg) aspectSentiment = "positive";
    }

    const verifiedAspectQuote = matchingSentence
      ? verifyQuotes(text, [matchingSentence.slice(0, 180)])[0]
      : undefined;

    aspects.push({
      topic: entry.topic,
      sentiment: aspectSentiment,
      ...(verifiedAspectQuote ? { quote: verifiedAspectQuote } : {}),
    });

    if (aspects.length >= 4) break;
  }

  const fallbackQuote = extractFirstSentenceQuote(text);
  const verbatim_quotes = fallbackQuote ? verifyQuotes(text, [fallbackQuote]) : [];

  return {
    review_id: review.id,
    sentiment,
    aspects,
    verbatim_quotes,
    language: "en",
    confidence: text.length > 0 ? 0.65 : 0.5,
    model: "heuristic_fallback",
  };
}

const GEMINI_RESPONSE_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      review_id: { type: "STRING" },
      sentiment: {
        type: "STRING",
        enum: ["positive", "neutral", "negative", "mixed"],
      },
      aspects: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            topic: { type: "STRING" },
            sentiment: {
              type: "STRING",
              enum: ["positive", "neutral", "negative", "mixed"],
            },
            quote: { type: "STRING" },
          },
          required: ["topic", "sentiment"],
        },
      },
      verbatim_quotes: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
      language: { type: "STRING" },
      confidence: { type: "NUMBER" },
    },
    required: ["review_id", "sentiment", "aspects", "verbatim_quotes", "language", "confidence"],
  },
};

async function callGeminiBatch(
  batch: ReviewInput[],
  apiKey: string,
  model: string,
): Promise<ReviewAnalysisOutput[]> {
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payloadReviews = batch.map((r) => ({
    review_id: r.id,
    rating: r.rating,
    text: r.text,
  }));

  const prompt = [
    "Analyze each customer review and return one JSON object per review.",
    "Rules:",
    "- Do NOT invent quotes. Every string in verbatim_quotes and aspects[].quote MUST be an exact case-insensitive substring copied verbatim from that review's text.",
    "- aspects[].topic must be a short lowercase snake_case theme (e.g., staff_service, wait_time, warm_croissants, color_accuracy, cleanliness, price_value).",
    "- Keep 0 to 4 aspects per review and 0 to 3 verbatim_quotes per review.",
    "- confidence is between 0 and 1.",
    "- language is ISO 639-1 code (e.g., en, hi, es).",
    "",
    "Reviews JSON:",
    JSON.stringify(payloadReviews),
  ].join("\n");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Gemini API ${res.status}: ${errBody.slice(0, 240)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof rawText !== "string") {
    throw new Error("Gemini returned empty content");
  }

  const parsed = JSON.parse(rawText);
  if (!Array.isArray(parsed)) {
    throw new Error("Gemini response was not a JSON array");
  }

  const byId = new Map<string, ReviewInput>(batch.map((r) => [r.id, r]));
  const outputs: ReviewAnalysisOutput[] = [];
  const seen = new Set<string>();

  for (const item of parsed) {
    if (!item || typeof item.review_id !== "string") continue;
    const source = byId.get(item.review_id);
    if (!source || seen.has(source.id)) continue;
    seen.add(source.id);

    const sentiment: SentimentLabel = (["positive", "neutral", "negative", "mixed"] as const)
      .includes(item.sentiment)
      ? item.sentiment
      : analyzeHeuristic(source).sentiment;

    const aspects: ReviewAspectOutput[] = [];
    if (Array.isArray(item.aspects)) {
      for (const a of item.aspects.slice(0, 4)) {
        const topic = typeof a?.topic === "string" ? slugifyTopic(a.topic) : "";
        if (!topic) continue;
        const aSentiment: SentimentLabel = (["positive", "neutral", "negative", "mixed"] as const)
          .includes(a?.sentiment)
          ? a.sentiment
          : sentiment;
        const verifiedQuote =
          typeof a?.quote === "string" ? verifyQuotes(source.text, [a.quote])[0] : undefined;
        aspects.push({
          topic,
          sentiment: aSentiment,
          ...(verifiedQuote ? { quote: verifiedQuote } : {}),
        });
      }
    }

    const verbatim_quotes = verifyQuotes(source.text, item.verbatim_quotes);
    const confidenceRaw = Number(item.confidence);
    const confidence = Number.isFinite(confidenceRaw)
      ? Math.max(0, Math.min(1, Math.round(confidenceRaw * 1000) / 1000))
      : 0.8;

    outputs.push({
      review_id: source.id,
      sentiment,
      aspects,
      verbatim_quotes,
      language: typeof item.language === "string" && item.language.trim() ? item.language.trim().slice(0, 12) : "en",
      confidence,
      model,
    });
  }

  // Ensure every input review gets an analysis row even if Gemini skipped one
  for (const review of batch) {
    if (!seen.has(review.id)) {
      outputs.push(analyzeHeuristic(review));
    }
  }

  return outputs;
}

export async function analyzeReviewBatch(reviews: ReviewInput[]): Promise<ReviewAnalysisOutput[]> {
  if (reviews.length === 0) return [];

  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
  const model = Deno.env.get("GEMINI_MODEL")?.trim() || "gemini-3.5-flash-lite";

  const results: ReviewAnalysisOutput[] = [];

  for (let i = 0; i < reviews.length; i += BATCH_SIZE) {
    const chunk = reviews.slice(i, i + BATCH_SIZE);
    if (!apiKey) {
      results.push(...chunk.map(analyzeHeuristic));
      continue;
    }

    try {
      const analyzed = await callGeminiBatch(chunk, apiKey, model);
      results.push(...analyzed);
    } catch (err) {
      console.error("[sentiment] Gemini batch failed, using heuristic fallback:", err);
      results.push(...chunk.map(analyzeHeuristic));
    }
  }

  return results;
}

export async function persistAnalysisAndRefreshInsights(
  adminClient: SupabaseClient,
  businessId: string,
  analyses: ReviewAnalysisOutput[],
): Promise<number> {
  if (analyses.length === 0) return 0;

  const nowIso = new Date().toISOString();
  const rows = analyses.map((a) => ({
    review_id: a.review_id,
    business_id: businessId,
    sentiment: a.sentiment,
    aspects: a.aspects,
    verbatim_quotes: a.verbatim_quotes,
    language: a.language,
    confidence: a.confidence,
    model: a.model,
    analyzed_at: nowIso,
  }));

  const { error: upsertErr } = await adminClient
    .from("review_analysis")
    .upsert(rows, { onConflict: "review_id" });

  if (upsertErr) {
    throw new Error(`Failed to save review_analysis: ${upsertErr.message}`);
  }

  const reviewIds = analyses.map((a) => a.review_id);
  const { error: updateErr } = await adminClient
    .from("reviews")
    .update({ analyzed_at: nowIso })
    .in("id", reviewIds)
    .eq("business_id", businessId);

  if (updateErr) {
    throw new Error(`Failed to stamp reviews.analyzed_at: ${updateErr.message}`);
  }

  await refreshInsights(adminClient, businessId);
  return analyses.length;
}

export async function refreshInsights(
  adminClient: SupabaseClient,
  businessId: string,
): Promise<void> {
  const { data: rows, error } = await adminClient
    .from("review_analysis")
    .select("review_id, aspects")
    .eq("business_id", businessId);

  if (error) {
    console.error("[sentiment] Failed to read review_analysis for insights:", error.message);
    return;
  }

  const analyzedCount = rows?.length ?? 0;
  if (analyzedCount === 0) return;

  const topicMap = new Map<
    string,
    { reviewIds: Set<string>; pos: number; neg: number; total: number }
  >();

  for (const row of rows ?? []) {
    const aspects = Array.isArray(row.aspects) ? row.aspects : [];
    for (const aspect of aspects) {
      const slug = typeof aspect?.topic === "string" ? slugifyTopic(aspect.topic) : "";
      if (!slug) continue;
      let entry = topicMap.get(slug);
      if (!entry) {
        entry = { reviewIds: new Set<string>(), pos: 0, neg: 0, total: 0 };
        topicMap.set(slug, entry);
      }
      entry.reviewIds.add(row.review_id);
      entry.total += 1;
      if (aspect?.sentiment === "positive") entry.pos += 1;
      else if (aspect?.sentiment === "negative") entry.neg += 1;
    }
  }

  const nowIso = new Date().toISOString();
  const topTopics = Array.from(topicMap.entries())
    .map(([topic, stats]) => {
      const reviewCount = stats.reviewIds.size;
      const sentiment: "positive" | "negative" | "mixed" =
        stats.pos >= stats.total * 0.7
          ? "positive"
          : stats.neg >= stats.total * 0.7
            ? "negative"
            : "mixed";
      return {
        business_id: businessId,
        topic,
        label: titleFromSlug(topic),
        sentiment,
        review_count: reviewCount,
        share_pct: Math.round((reviewCount / Math.max(analyzedCount, 1)) * 1000) / 10,
        supporting_review_ids: Array.from(stats.reviewIds).slice(0, 10),
        computed_at: nowIso,
      };
    })
    .sort((a, b) => b.review_count - a.review_count || a.topic.localeCompare(b.topic))
    .slice(0, 12);

  // Replace stale insights cleanly
  await adminClient.from("insights").delete().eq("business_id", businessId);
  if (topTopics.length > 0) {
    const { error: insErr } = await adminClient.from("insights").insert(topTopics);
    if (insErr) {
      console.error("[sentiment] Failed to refresh insights:", insErr.message);
    }
  }
}
