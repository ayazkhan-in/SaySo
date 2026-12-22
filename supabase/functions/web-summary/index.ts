import { errorResponse, handleCors, jsonResponse } from "../_shared/cors.ts";
import {
  createAdminClient,
  type OwnedBusiness,
  requireOwnedBusiness,
  requireUser,
} from "../_shared/supabase.ts";

interface WebSnippet {
  title: string;
  source: string;
  snippet: string;
  url: string;
}

interface SummaryDraft {
  status: "ready" | "no_mentions" | "error";
  summary: string;
  snippets: WebSnippet[];
  source_urls: string[];
  provider: "gemini_grounding" | "perplexity" | "demo";
}

function sourceLabelFromUrl(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, "");
    if (host.includes("zomato")) return "Zomato";
    if (host.includes("tripadvisor")) return "Tripadvisor";
    if (host.includes("justdial")) return "Justdial";
    if (host.includes("reddit")) return "Reddit";
    if (host.includes("yelp")) return "Yelp";
    if (host.includes("instagram")) return "Instagram";
    return host;
  } catch {
    return "Web";
  }
}

function buildSearchPrompt(business: OwnedBusiness): string {
  const locationParts = [business.locality, business.city].filter(Boolean).join(", ");
  const anchor = locationParts ? `${business.name} in ${locationParts}` : business.name;
  return [
    `Find public web mentions and customer discussions about "${anchor}" on Zomato, Tripadvisor, Justdial, and local blogs or food/lifestyle guides.`,
    "Summarize the recurring public perception in 2-4 concise sentences.",
    "STRICT RULES:",
    "- Do NOT invent reviews, ratings, or facts.",
    "- If there are no clear or reliable public mentions matching this exact business and location, respond with exactly: NO_SIGNIFICANT_MENTIONS",
  ].join("\n");
}

function isSparseResponse(text: string, sourceUrls: string[]): boolean {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return true;
  if (normalized.includes("no_significant_mentions")) return true;
  if (normalized.includes("no significant mentions found")) return true;
  if (sourceUrls.length === 0 && normalized.length < 40) return true;
  return false;
}

async function fetchGeminiGroundedSummary(
  business: OwnedBusiness,
  apiKey: string,
): Promise<SummaryDraft> {
  const model = Deno.env.get("GEMINI_MODEL")?.trim() || "gemini-3.5-flash-lite";
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: buildSearchPrompt(business) }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.2 },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Gemini grounding HTTP ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const data = await res.json();
  const candidate = data?.candidates?.[0];
  const rawText = String(candidate?.content?.parts?.[0]?.text ?? "").trim();

  const groundingChunks = Array.isArray(candidate?.groundingMetadata?.groundingChunks)
    ? candidate.groundingMetadata.groundingChunks
    : [];
  const groundingSupports = Array.isArray(candidate?.groundingMetadata?.groundingSupports)
    ? candidate.groundingMetadata.groundingSupports
    : [];

  const urls: string[] = [];
  const seenUrls = new Set<string>();
  const snippets: WebSnippet[] = [];

  for (let i = 0; i < groundingChunks.length; i++) {
    const web = groundingChunks[i]?.web;
    const url = typeof web?.uri === "string" ? web.uri : "";
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    urls.push(url);

    const matchingSupport = groundingSupports.find((s: Record<string, unknown>) =>
      Array.isArray(s.groundingChunkIndices) && s.groundingChunkIndices.includes(i)
    );
    const segText = String(matchingSupport?.segment?.text ?? "").trim();

    snippets.push({
      title: String(web?.title ?? sourceLabelFromUrl(url)),
      source: sourceLabelFromUrl(url),
      snippet: segText || `Mentioned on ${sourceLabelFromUrl(url)}.`,
      url,
    });
  }

  if (isSparseResponse(rawText, urls)) {
    return {
      status: "no_mentions",
      summary: "No significant mentions found",
      snippets: [],
      source_urls: [],
      provider: "gemini_grounding",
    };
  }

  return {
    status: "ready",
    summary: rawText,
    snippets: snippets.slice(0, 6),
    source_urls: urls.slice(0, 8),
    provider: "gemini_grounding",
  };
}

async function fetchPerplexitySummary(
  business: OwnedBusiness,
  apiKey: string,
): Promise<SummaryDraft> {
  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: Deno.env.get("PERPLEXITY_MODEL")?.trim() || "sonar",
      messages: [
        {
          role: "system",
          content:
            "Return factual summaries of public web mentions only. Never fabricate reviews. If sparse, output NO_SIGNIFICANT_MENTIONS.",
        },
        { role: "user", content: buildSearchPrompt(business) },
      ],
      temperature: 0.1,
    }),
  });

  if (!res.ok) {
    throw new Error(`Perplexity HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawText = String(data?.choices?.[0]?.message?.content ?? "").trim();
  const citations: string[] = Array.isArray(data?.citations)
    ? data.citations.filter((u: unknown): u is string => typeof u === "string")
    : [];

  if (isSparseResponse(rawText, citations)) {
    return {
      status: "no_mentions",
      summary: "No significant mentions found",
      snippets: [],
      source_urls: [],
      provider: "perplexity",
    };
  }

  const snippets: WebSnippet[] = citations.slice(0, 6).map((url) => ({
    title: sourceLabelFromUrl(url),
    source: sourceLabelFromUrl(url),
    snippet: `Referenced public listing or article on ${sourceLabelFromUrl(url)}.`,
    url,
  }));

  return {
    status: "ready",
    summary: rawText,
    snippets,
    source_urls: citations.slice(0, 8),
    provider: "perplexity",
  };
}

Deno.serve(async (req) => {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const auth = await requireUser(req);
    if ("error" in auth) {
      return errorResponse(auth.error, auth.status);
    }

    const body = await req.json().catch(() => ({}));
    const businessId = String(body.businessId ?? body.business_id ?? "").trim();
    if (!businessId) {
      return errorResponse("businessId is required", 400);
    }

    const adminClient = createAdminClient();
    const owned = await requireOwnedBusiness(adminClient, businessId, auth.user.id);
    if ("error" in owned) {
      return errorResponse(owned.error, owned.status);
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
    const perplexityKey = Deno.env.get("PERPLEXITY_API_KEY")?.trim();

    let draft: SummaryDraft;

    if (geminiKey) {
      try {
        draft = await fetchGeminiGroundedSummary(owned.business, geminiKey);
      } catch (err) {
        console.error("[web-summary] Gemini grounding failed:", err);
        if (perplexityKey) {
          draft = await fetchPerplexitySummary(owned.business, perplexityKey);
        } else {
          draft = {
            status: "error",
            summary: "Unable to fetch web mentions right now.",
            snippets: [],
            source_urls: [],
            provider: "gemini_grounding",
          };
        }
      }
    } else if (perplexityKey) {
      try {
        draft = await fetchPerplexitySummary(owned.business, perplexityKey);
      } catch (err) {
        console.error("[web-summary] Perplexity failed:", err);
        draft = {
          status: "error",
          summary: "Unable to fetch web mentions right now.",
          snippets: [],
          source_urls: [],
          provider: "perplexity",
        };
      }
    } else {
      draft = {
        status: "no_mentions",
        summary: "No significant mentions found",
        snippets: [],
        source_urls: [],
        provider: "demo",
      };
    }

    // Layer 2 ONLY: persist strictly to web_summaries (never touch reviews or businesses)
    const { data: saved, error: insertErr } = await adminClient
      .from("web_summaries")
      .insert({
        business_id: businessId,
        status: draft.status,
        summary: draft.summary,
        snippets: draft.snippets,
        source_urls: draft.source_urls,
        provider: draft.provider,
        fetched_at: new Date().toISOString(),
      })
      .select("id, business_id, status, summary, snippets, source_urls, provider, fetched_at")
      .single();

    if (insertErr) {
      return errorResponse(`Failed to save web summary: ${insertErr.message}`, 500);
    }

    return jsonResponse(saved);
  } catch (err) {
    console.error("[web-summary] Unexpected error:", err);
    return errorResponse("Failed to generate web summary", 500);
  }
});
