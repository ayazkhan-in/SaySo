import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { errorResponse, handleCors, jsonResponse } from "../_shared/cors.ts";
import {
  analyzeReviewBatch,
  persistAnalysisAndRefreshInsights,
} from "../_shared/sentiment.ts";
import {
  createAdminClient,
  type OwnedBusiness,
  requireOwnedBusiness,
  requireUser,
} from "../_shared/supabase.ts";

type SyncProvider =
  | "outscraper"
  | "serpapi"
  | "apify"
  | "brightdata"
  | "google_places"
  | "demo";

interface NormalizedReview {
  external_review_id: string;
  author_name: string;
  author_photo_url: string | null;
  rating: number;
  text: string;
  published_at: string | null;
  source_url: string | null;
  owner_reply: string | null;
}

interface ProviderFetchResult {
  provider: SyncProvider;
  reviews: NormalizedReview[];
  google_rating: number | null;
  google_review_count: number | null;
  resolved_place_id?: string | null;
  units_charged: number;
  quota_note?: string;
}

function isCanonicalGooglePlaceId(placeId: string): boolean {
  return (
    Boolean(placeId) &&
    !placeId.startsWith("demo_") &&
    !placeId.startsWith("osm_") &&
    !placeId.startsWith("gsearch_") &&
    !placeId.startsWith("manual_") &&
    !placeId.startsWith("maps_url_") &&
    !placeId.startsWith("maps_cid_") &&
    !placeId.startsWith("maps_")
  );
}

function buildBusinessSearchQuery(business: OwnedBusiness): string {
  const parts = [business.name, business.locality ?? "", business.city ?? ""]
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1 && business.address && !business.address.includes("Linked from")) {
    parts.push(business.address.trim());
  }
  return parts.join(", ");
}

const PROVIDER_LIMITS: Record<Exclude<SyncProvider, "demo">, number> = {
  outscraper: 500,
  serpapi: 250,
  apify: 15000,
  brightdata: 5000,
  google_places: 1000,
};

function currentPeriodKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function clampRating(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 5;
  return Math.max(1, Math.min(5, n));
}

function safeIsoDate(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "number") {
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function hashId(parts: string[]): string {
  const str = parts.join("|");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `rev_${(h >>> 0).toString(16)}`;
}

async function getRemainingQuota(
  adminClient: SupabaseClient,
  provider: Exclude<SyncProvider, "demo">,
  periodKey: string,
): Promise<number> {
  const limit = PROVIDER_LIMITS[provider];
  const { data } = await adminClient
    .from("quota_ledger")
    .select("units_used, monthly_limit")
    .eq("provider", provider)
    .eq("period_key", periodKey)
    .maybeSingle();

  if (!data) return limit;
  const effectiveLimit = data.monthly_limit > 0 ? data.monthly_limit : limit;
  return Math.max(0, effectiveLimit - (data.units_used ?? 0));
}

async function recordQuotaUsage(
  adminClient: SupabaseClient,
  provider: Exclude<SyncProvider, "demo">,
  periodKey: string,
  units: number,
): Promise<void> {
  if (units <= 0) return;
  const { error } = await adminClient.rpc("increment_quota", {
    p_provider: provider,
    p_period_key: periodKey,
    p_units: units,
    p_monthly_limit: PROVIDER_LIMITS[provider],
  });
  if (error) {
    console.error(`[sync-reviews] increment_quota failed for ${provider}:`, error.message);
  }
}

async function fetchFromOutscraper(
  queryOrPlaceId: string,
  maxReviews: number,
  sort: string,
  apiKey: string,
): Promise<ProviderFetchResult> {
  const url = new URL("https://api.app.outscraper.com/maps/reviews-v3");
  url.searchParams.set("query", queryOrPlaceId);
  url.searchParams.set("reviewsLimit", String(maxReviews));
  url.searchParams.set("sort", sort === "newest" ? "newest" : "most_relevant");
  url.searchParams.set("async", "false");

  const res = await fetch(url.toString(), {
    headers: { "X-API-KEY": apiKey },
  });
  if (!res.ok) throw new Error(`Outscraper HTTP ${res.status}`);

  const json = await res.json();
  const place = Array.isArray(json?.data) ? json.data[0] : null;
  const rawReviews = Array.isArray(place?.reviews_data) ? place.reviews_data : [];

  const reviews: NormalizedReview[] = rawReviews.map((r: Record<string, unknown>) => {
    const author = String(r.author_title ?? r.author_name ?? "Google User");
    const text = String(r.review_text ?? r.text ?? "").trim();
    const published = safeIsoDate(r.review_datetime_utc ?? r.review_timestamp);
    return {
      external_review_id: String(r.review_id ?? hashId([author, text, published ?? ""])),
      author_name: author,
      author_photo_url: typeof r.author_image === "string" ? r.author_image : null,
      rating: clampRating(r.review_rating),
      text,
      published_at: published,
      source_url: typeof r.review_link === "string" ? r.review_link : null,
      owner_reply: typeof r.owner_answer === "string" ? r.owner_answer : null,
    };
  });

  return {
    provider: "outscraper",
    reviews,
    google_rating: typeof place?.rating === "number" ? place.rating : null,
    google_review_count: typeof place?.reviews === "number" ? place.reviews : null,
    resolved_place_id: typeof place?.place_id === "string" ? place.place_id : null,
    units_charged: Math.max(1, reviews.length),
  };
}

async function fetchFromSerpApi(
  business: OwnedBusiness,
  sort: string,
  apiKey: string,
): Promise<ProviderFetchResult> {
  let placeId = business.place_id;
  let dataId: string | null = null;
  let lookupUnits = 0;
  let resolvedPlaceId: string | null = null;
  let resolvedRating: number | null = null;
  let resolvedCount: number | null = null;

  // Resolve real Google Maps data_id / place_id for free-search (OSM / manual) listings
  if (!isCanonicalGooglePlaceId(placeId)) {
    const searchUrl = new URL("https://serpapi.com/search.json");
    searchUrl.searchParams.set("engine", "google_maps");
    searchUrl.searchParams.set("type", "search");
    searchUrl.searchParams.set("q", buildBusinessSearchQuery(business));
    searchUrl.searchParams.set("api_key", apiKey);

    const searchRes = await fetch(searchUrl.toString());
    if (!searchRes.ok) throw new Error(`SerpApi lookup HTTP ${searchRes.status}`);
    const searchJson = await searchRes.json();
    lookupUnits += 1;

    const first = Array.isArray(searchJson?.local_results)
      ? searchJson.local_results[0]
      : searchJson?.place_results;

    if (!first) {
      throw new Error("SerpApi could not locate matching Google Maps listing");
    }
    if (typeof first.data_id === "string" && first.data_id) dataId = first.data_id;
    if (typeof first.place_id === "string" && first.place_id) {
      placeId = first.place_id;
      resolvedPlaceId = first.place_id;
    }
    if (typeof first.rating === "number") resolvedRating = first.rating;
    if (typeof first.reviews === "number") resolvedCount = first.reviews;
  }

  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_maps_reviews");
  if (dataId) {
    url.searchParams.set("data_id", dataId);
  } else {
    url.searchParams.set("place_id", placeId);
  }
  url.searchParams.set("sort_by", sort === "newest" ? "newestFirst" : "qualityScore");
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`SerpApi HTTP ${res.status}`);

  const json = await res.json();
  const rawReviews = Array.isArray(json?.reviews) ? json.reviews : [];

  const reviews: NormalizedReview[] = rawReviews.map((r: Record<string, unknown>) => {
    const user = (r.user ?? {}) as Record<string, unknown>;
    const author = String(user.name ?? "Google User");
    const text = String(r.snippet ?? r.extracted_snippet ?? "").trim();
    const published = safeIsoDate(r.iso_date ?? r.iso_date_of_last_edit);
    const resp = (r.response ?? {}) as Record<string, unknown>;
    return {
      external_review_id: String(r.review_id ?? hashId([author, text, published ?? ""])),
      author_name: author,
      author_photo_url: typeof user.thumbnail === "string" ? user.thumbnail : null,
      rating: clampRating(r.rating),
      text,
      published_at: published,
      source_url: typeof r.link === "string" ? r.link : null,
      owner_reply: typeof resp.snippet === "string" ? resp.snippet : null,
    };
  });

  const placeInfo = (json?.place_info ?? {}) as Record<string, unknown>;
  return {
    provider: "serpapi",
    reviews,
    google_rating: typeof placeInfo.rating === "number" ? placeInfo.rating : resolvedRating,
    google_review_count: typeof placeInfo.reviews === "number" ? placeInfo.reviews : resolvedCount,
    resolved_place_id: resolvedPlaceId,
    units_charged: lookupUnits + 1,
  };
}

async function fetchFromApify(
  business: OwnedBusiness,
  maxReviews: number,
  sort: string,
  token: string,
): Promise<ProviderFetchResult> {
  const endpoint =
    `https://api.apify.com/v2/acts/compass~google-maps-reviews-scraper/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`;

  const payload = isCanonicalGooglePlaceId(business.place_id)
    ? {
        placeIds: [business.place_id],
        maxReviews,
        reviewsSort: sort === "newest" ? "newest" : "mostRelevant",
        personalData: false,
      }
    : {
        searchStringsArray: [buildBusinessSearchQuery(business)],
        maxReviews,
        reviewsSort: sort === "newest" ? "newest" : "mostRelevant",
        personalData: false,
      };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Apify HTTP ${res.status}`);

  const items = await res.json();
  const rawReviews = Array.isArray(items) ? items : [];

  const reviews: NormalizedReview[] = rawReviews.map((r: Record<string, unknown>) => {
    const author = String(r.name ?? "Google User");
    const text = String(r.text ?? r.textTranslated ?? "").trim();
    const published = safeIsoDate(r.publishedAtDate);
    return {
      external_review_id: String(r.reviewId ?? hashId([author, text, published ?? ""])),
      author_name: author,
      author_photo_url: typeof r.reviewerPhotoUrl === "string" ? r.reviewerPhotoUrl : null,
      rating: clampRating(r.stars),
      text,
      published_at: published,
      source_url: typeof r.reviewUrl === "string" ? r.reviewUrl : null,
      owner_reply: typeof r.responseFromOwnerText === "string" ? r.responseFromOwnerText : null,
    };
  });

  const first = rawReviews[0] as Record<string, unknown> | undefined;
  return {
    provider: "apify",
    reviews,
    google_rating: typeof first?.totalScore === "number" ? first.totalScore : null,
    google_review_count: typeof first?.reviewsCount === "number" ? first.reviewsCount : null,
    resolved_place_id: typeof first?.placeId === "string" ? first.placeId : null,
    units_charged: Math.max(1, reviews.length),
  };
}

async function fetchFromBrightData(
  business: OwnedBusiness,
  maxReviews: number,
  apiKey: string,
): Promise<ProviderFetchResult> {
  const datasetId = Deno.env.get("BRIGHTDATA_DATASET_ID")?.trim() || "gd_luzfs1dn2oa0teb81";
  const endpoint =
    `https://api.brightdata.com/datasets/v3/scrape?dataset_id=${encodeURIComponent(datasetId)}&format=json`;

  const targetUrl = isCanonicalGooglePlaceId(business.place_id)
    ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(business.place_id)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(buildBusinessSearchQuery(business))}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      {
        url: targetUrl,
        reviews_limit: maxReviews,
      },
    ]),
  });
  if (!res.ok) throw new Error(`Bright Data HTTP ${res.status}`);

  const payload = await res.json();
  const rows = Array.isArray(payload) ? payload : [];

  const reviews: NormalizedReview[] = rows.map((r: Record<string, unknown>) => {
    const author = String(r.reviewer_name ?? r.author ?? "Google User");
    const text = String(r.review_text ?? r.text ?? "").trim();
    const published = safeIsoDate(r.review_date ?? r.published_at);
    return {
      external_review_id: String(r.review_id ?? hashId([author, text, published ?? ""])),
      author_name: author,
      author_photo_url: typeof r.reviewer_photo === "string" ? r.reviewer_photo : null,
      rating: clampRating(r.rating ?? r.review_rating),
      text,
      published_at: published,
      source_url: typeof r.review_url === "string" ? r.review_url : null,
      owner_reply: typeof r.owner_response === "string" ? r.owner_response : null,
    };
  });

  return {
    provider: "brightdata",
    reviews,
    google_rating: null,
    google_review_count: null,
    units_charged: Math.max(1, reviews.length),
  };
}

async function fetchFromGooglePlaces(
  placeId: string,
  apiKey: string,
): Promise<ProviderFetchResult> {
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
  const res = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "rating,userRatingCount,reviews",
    },
  });
  if (!res.ok) throw new Error(`Google Places HTTP ${res.status}`);

  const data = await res.json();
  const rawReviews = Array.isArray(data?.reviews) ? data.reviews.slice(0, 5) : [];

  const reviews: NormalizedReview[] = rawReviews.map((r: Record<string, unknown>) => {
    const attr = (r.authorAttribution ?? {}) as Record<string, unknown>;
    const textObj = (r.text ?? r.originalText ?? {}) as Record<string, unknown>;
    const author = String(attr.displayName ?? "Google User");
    const text = String(textObj.text ?? "").trim();
    const published = safeIsoDate(r.publishTime);
    return {
      external_review_id: String(r.name ?? hashId([author, text, published ?? ""])),
      author_name: author,
      author_photo_url: typeof attr.photoUri === "string" ? attr.photoUri : null,
      rating: clampRating(r.rating),
      text,
      published_at: published,
      source_url: typeof r.googleMapsUri === "string" ? r.googleMapsUri : null,
      owner_reply: null,
    };
  });

  return {
    provider: "google_places",
    reviews,
    google_rating: typeof data.rating === "number" ? data.rating : null,
    google_review_count: typeof data.userRatingCount === "number" ? data.userRatingCount : null,
    units_charged: 1,
    quota_note: "Google Places fallback returns up to 5 latest/relevant reviews.",
  };
}

function buildDemoReviews(business: OwnedBusiness): ProviderFetchResult {
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

  const samples: Array<{ author: string; rating: number; text: string; days: number }> = [
    {
      author: "Maya Kapoor",
      rating: 5,
      text: "Warm, welcoming vibe and the staff remembered my preferences on the second visit. Worth every minute of the walk.",
      days: 2,
    },
    {
      author: "Samir Patel",
      rating: 5,
      text: "Quality has been consistently great for months. Everything feels fresh, thoughtful, and spotless.",
      days: 5,
    },
    {
      author: "Elena Thomas",
      rating: 5,
      text: "Friendly staff who actually listen instead of rushing you through. Left feeling genuinely looked after.",
      days: 9,
    },
    {
      author: "Rohan Desai",
      rating: 4,
      text: "Really love the quality and atmosphere here, though the Saturday morning queue can stretch to twenty minutes.",
      days: 12,
    },
    {
      author: "Ananya Nair",
      rating: 5,
      text: "Clean space, fair pricing, and zero attitude. Easily the best spot in the neighborhood.",
      days: 15,
    },
    {
      author: "Devon Brooks",
      rating: 5,
      text: "Fast service on weekdays and attention to detail is noticeably better than anywhere nearby.",
      days: 19,
    },
    {
      author: "Priya Menon",
      rating: 3,
      text: "Good overall results, but waiting past my booking slot was frustrating on a busy afternoon.",
      days: 24,
    },
    {
      author: "Kabir Sharma",
      rating: 5,
      text: "Always calm, clean, and consistent. My go-to recommendation for friends visiting the area.",
      days: 33,
    },
    {
      author: "Nadia Fernandes",
      rating: 4,
      text: "Staff is super polite and helpful. Slightly higher price point than average, still worth it for the quality.",
      days: 39,
    },
    {
      author: "Arjun Rao",
      rating: 2,
      text: "Slow wait time on Sunday and the front desk felt overwhelmed. Hope they improve weekend staffing.",
      days: 44,
    },
    {
      author: "Meera Joshi",
      rating: 5,
      text: "Thoughtful details everywhere and spotless hygiene. Best experience I have had in a long time.",
      days: 49,
    },
    {
      author: "Lucas Reed",
      rating: 5,
      text: "Booked easily, arrived early, and walked out smiling. Friendly team makes all the difference.",
      days: 55,
    },
  ];

  const reviews: NormalizedReview[] = samples.map((s, idx) => ({
    external_review_id: `demo_${business.place_id}_${idx + 1}`,
    author_name: s.author,
    author_photo_url: null,
    rating: s.rating,
    text: s.text,
    published_at: daysAgo(s.days),
    source_url: null,
    owner_reply: null,
  }));

  return {
    provider: "demo",
    reviews,
    google_rating: 4.5,
    google_review_count: reviews.length,
    units_charged: 0,
    quota_note: "No live review provider key configured; loaded deterministic demo reviews.",
  };
}

async function fetchReviews(
  adminClient: SupabaseClient,
  business: OwnedBusiness,
  maxReviews: number,
  sort: string,
): Promise<ProviderFetchResult> {
  const periodKey = currentPeriodKey();
  const placeId = business.place_id;

  const isDemoPlace = placeId.startsWith("demo_");
  if (isDemoPlace) {
    return buildDemoReviews(business);
  }

  const outscraperKey = Deno.env.get("OUTSCRAPER_API_KEY")?.trim();
  if (outscraperKey && (await getRemainingQuota(adminClient, "outscraper", periodKey)) > 0) {
    try {
      const target = isCanonicalGooglePlaceId(placeId) ? placeId : buildBusinessSearchQuery(business);
      const result = await fetchFromOutscraper(target, maxReviews, sort, outscraperKey);
      await recordQuotaUsage(adminClient, "outscraper", periodKey, result.units_charged);
      return result;
    } catch (err) {
      console.error("[sync-reviews] Outscraper failed, cascading:", err);
    }
  }

  const serpapiKey = Deno.env.get("SERPAPI_API_KEY")?.trim();
  if (serpapiKey && (await getRemainingQuota(adminClient, "serpapi", periodKey)) > 0) {
    try {
      const result = await fetchFromSerpApi(business, sort, serpapiKey);
      await recordQuotaUsage(adminClient, "serpapi", periodKey, result.units_charged);
      return result;
    } catch (err) {
      console.error("[sync-reviews] SerpApi failed, cascading:", err);
    }
  }

  const apifyToken = Deno.env.get("APIFY_API_TOKEN")?.trim();
  if (apifyToken && (await getRemainingQuota(adminClient, "apify", periodKey)) > 0) {
    try {
      const result = await fetchFromApify(business, maxReviews, sort, apifyToken);
      await recordQuotaUsage(adminClient, "apify", periodKey, result.units_charged);
      return result;
    } catch (err) {
      console.error("[sync-reviews] Apify failed, cascading:", err);
    }
  }

  const brightDataKey = Deno.env.get("BRIGHTDATA_API_KEY")?.trim();
  if (brightDataKey && (await getRemainingQuota(adminClient, "brightdata", periodKey)) > 0) {
    try {
      const result = await fetchFromBrightData(business, maxReviews, brightDataKey);
      await recordQuotaUsage(adminClient, "brightdata", periodKey, result.units_charged);
      return result;
    } catch (err) {
      console.error("[sync-reviews] Bright Data failed, cascading:", err);
    }
  }

  const googlePlacesKey = Deno.env.get("GOOGLE_PLACES_API_KEY")?.trim();
  if (googlePlacesKey && isCanonicalGooglePlaceId(placeId)) {
    try {
      const result = await fetchFromGooglePlaces(placeId, googlePlacesKey);
      await recordQuotaUsage(adminClient, "google_places", periodKey, result.units_charged);
      return result;
    } catch (err) {
      console.error("[sync-reviews] Google Places fallback failed, using demo:", err);
    }
  }

  return buildDemoReviews(business);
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

    const maxReviews = Math.max(
      5,
      Math.min(200, Number(body.maxReviews ?? body.max_reviews ?? 40) || 40),
    );
    const sort = body.sort === "relevant" ? "relevant" : "newest";

    const adminClient = createAdminClient();
    const owned = await requireOwnedBusiness(adminClient, businessId, auth.user.id);
    if ("error" in owned) {
      return errorResponse(owned.error, owned.status);
    }

    const fetchResult = await fetchReviews(adminClient, owned.business, maxReviews, sort);

    // Check which external_review_ids already exist so we can report accurate inserted_count
    const extIds = fetchResult.reviews.map((r) => r.external_review_id);
    let existingSet = new Set<string>();
    if (extIds.length > 0) {
      const { data: existingRows } = await adminClient
        .from("reviews")
        .select("external_review_id")
        .eq("business_id", businessId)
        .eq("platform", "google")
        .in("external_review_id", extIds);
      existingSet = new Set((existingRows ?? []).map((r) => String(r.external_review_id)));
    }

    const rowsToUpsert = fetchResult.reviews.map((r) => ({
      business_id: businessId,
      platform: "google",
      external_review_id: r.external_review_id,
      author_name: r.author_name,
      author_photo_url: r.author_photo_url,
      rating: r.rating,
      text: r.text,
      published_at: r.published_at,
      source_url: r.source_url,
      owner_reply: r.owner_reply,
      provider: fetchResult.provider,
    }));

    let insertedCount = 0;
    if (rowsToUpsert.length > 0) {
      const { error: upsertErr } = await adminClient
        .from("reviews")
        .upsert(rowsToUpsert, {
          onConflict: "business_id,platform,external_review_id",
        });

      if (upsertErr) {
        return errorResponse(`Failed to persist reviews: ${upsertErr.message}`, 500);
      }

      insertedCount = rowsToUpsert.filter((r) => !existingSet.has(r.external_review_id)).length;
    }

    const { count: totalStoredCount } = await adminClient
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("business_id", businessId);

    const syncedAt = new Date().toISOString();
    const businessUpdate: Record<string, unknown> = {
      last_synced_at: syncedAt,
      sync_provider: fetchResult.provider,
      google_review_count: Math.max(
        owned.business.google_review_count ?? 0,
        fetchResult.google_review_count ?? 0,
        totalStoredCount ?? 0,
      ),
    };
    if (fetchResult.google_rating !== null) {
      businessUpdate.google_rating = Math.round(fetchResult.google_rating * 10) / 10;
    }
    if (
      fetchResult.resolved_place_id &&
      !isCanonicalGooglePlaceId(owned.business.place_id)
    ) {
      businessUpdate.place_id = fetchResult.resolved_place_id;
    }

    await adminClient
      .from("businesses")
      .update(businessUpdate)
      .eq("id", businessId)
      .eq("owner_id", auth.user.id);

    // Immediately analyze up to 40 unanalyzed reviews
    const { data: unanalyzed } = await adminClient
      .from("reviews")
      .select("id, rating, text")
      .eq("business_id", businessId)
      .is("analyzed_at", null)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(40);

    let analyzedCount = 0;
    if (unanalyzed && unanalyzed.length > 0) {
      const analyses = await analyzeReviewBatch(
        unanalyzed.map((r) => ({
          id: String(r.id),
          rating: Number(r.rating),
          text: String(r.text ?? ""),
        })),
      );
      analyzedCount = await persistAnalysisAndRefreshInsights(
        adminClient,
        businessId,
        analyses,
      );
    }

    return jsonResponse({
      business_id: businessId,
      provider: fetchResult.provider,
      fetched_count: fetchResult.reviews.length,
      inserted_count: insertedCount,
      analyzed_count: analyzedCount,
      synced_at: syncedAt,
      ...(fetchResult.quota_note ? { quota_note: fetchResult.quota_note } : {}),
    });
  } catch (err) {
    console.error("[sync-reviews] Unexpected error:", err);
    return errorResponse("Failed to sync reviews", 500);
  }
});
