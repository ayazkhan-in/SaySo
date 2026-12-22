import { DEMO_PLACE_SUGGESTIONS, buildDemoReviews, buildDemoWebSummary } from "@/lib/demo-seed";
import { computeLocalPulseFallback } from "@/lib/privacy";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
  AccentKey,
  Business,
  BusinessCategory,
  BusinessPulse,
  OnboardingDraft,
  PlaceSuggestion,
  ReviewAnalysis,
  ReviewRecord,
  SyncProvider,
  SyncResult,
  WebSnippet,
  WebSummary,
} from "@/types/sayso";

const LOCAL_STATE_KEY = "sayso_mvp_local_state_v1";

interface LocalState {
  businesses: Business[];
  reviewsByBusiness: Record<string, ReviewRecord[]>;
  webSummaryByBusiness: Record<string, WebSummary>;
}

function emptyLocalState(): LocalState {
  return {
    businesses: [],
    reviewsByBusiness: {},
    webSummaryByBusiness: {},
  };
}

function readLocalState(): LocalState {
  if (typeof window === "undefined") return emptyLocalState();
  try {
    const raw = window.localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return emptyLocalState();
    const parsed = JSON.parse(raw) as Partial<LocalState>;
    return {
      businesses: Array.isArray(parsed.businesses) ? parsed.businesses : [],
      reviewsByBusiness:
        parsed.reviewsByBusiness && typeof parsed.reviewsByBusiness === "object"
          ? parsed.reviewsByBusiness
          : {},
      webSummaryByBusiness:
        parsed.webSummaryByBusiness && typeof parsed.webSummaryByBusiness === "object"
          ? parsed.webSummaryByBusiness
          : {},
    };
  } catch {
    return emptyLocalState();
  }
}

function writeLocalState(state: LocalState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
  } catch {
    // Quota exceeded or storage disabled; fail softly in preview mode.
  }
}

function isLocalBusinessId(businessId: string): boolean {
  return businessId.startsWith("local-");
}

function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function placeToBusinessFields(place: PlaceSuggestion): {
  city: string | null;
  locality: string | null;
} {
  if (place.city || place.locality) {
    return {
      city: place.city ?? null,
      locality: place.locality ?? null,
    };
  }
  const parts = place.address.split("·").map((s) => s.trim());
  if (parts.length >= 2) {
    return {
      locality: parts[0] || null,
      city: parts.slice(1).join(" · ") || null,
    };
  }
  return {
    locality: place.address || null,
    city: null,
  };
}

function buildLocalBusinessFromPlace(
  place: PlaceSuggestion,
  accent: AccentKey,
  logoUrl: string | null,
): Business {
  const now = new Date().toISOString();
  const { city, locality } = placeToBusinessFields(place);
  const id = `local-${place.place_id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const isClinic = place.category === "clinic";
  const seededCount = isClinic ? 6 : 18;
  return {
    id,
    owner_id: null,
    place_id: place.place_id,
    name: place.name,
    address: place.address,
    locality,
    city,
    category: place.category,
    google_rating: place.rating ?? (isClinic ? 5.0 : 4.8),
    google_review_count: place.review_count ?? seededCount,
    logo_url: logoUrl,
    accent_color: accent,
    first_name_initial_only: true,
    auto_scrub_clinic_details: true,
    last_synced_at: now,
    sync_provider: "demo",
    created_at: now,
    updated_at: now,
  };
}

function normalizeReviewRow(row: Record<string, unknown>): ReviewRecord {
  const rawAnalysis = row.review_analysis;
  let analysisRow: Record<string, unknown> | null = null;
  if (Array.isArray(rawAnalysis) && rawAnalysis.length > 0 && rawAnalysis[0]) {
    analysisRow = rawAnalysis[0] as Record<string, unknown>;
  } else if (rawAnalysis && typeof rawAnalysis === "object") {
    analysisRow = rawAnalysis as Record<string, unknown>;
  }

  let analysis: ReviewAnalysis | null = null;
  if (analysisRow) {
    const aspects = Array.isArray(analysisRow.aspects)
      ? (analysisRow.aspects as ReviewAnalysis["aspects"])
      : [];
    const verbatim = Array.isArray(analysisRow.verbatim_quotes)
      ? (analysisRow.verbatim_quotes as string[])
      : [];
    analysis = {
      review_id: String(analysisRow.review_id ?? row.id ?? ""),
      sentiment: (analysisRow.sentiment as ReviewAnalysis["sentiment"]) ?? "positive",
      aspects,
      verbatim_quotes: verbatim,
      language: String(analysisRow.language ?? "en"),
      confidence: typeof analysisRow.confidence === "number" ? analysisRow.confidence : 0.85,
      model: String(analysisRow.model ?? "unknown"),
      analyzed_at: String(analysisRow.analyzed_at ?? row.analyzed_at ?? new Date().toISOString()),
    };
  }

  return {
    id: String(row.id ?? ""),
    business_id: String(row.business_id ?? ""),
    platform: "google",
    external_review_id: String(row.external_review_id ?? row.id ?? ""),
    author_name: String(row.author_name ?? "Verified Guest"),
    author_photo_url:
      typeof row.author_photo_url === "string" ? row.author_photo_url : null,
    rating: typeof row.rating === "number" ? row.rating : 5,
    text: String(row.text ?? ""),
    published_at: typeof row.published_at === "string" ? row.published_at : null,
    source_url: typeof row.source_url === "string" ? row.source_url : null,
    owner_reply: typeof row.owner_reply === "string" ? row.owner_reply : null,
    provider: (row.provider as SyncProvider) ?? "google_places",
    analyzed_at: typeof row.analyzed_at === "string" ? row.analyzed_at : null,
    analysis,
  };
}

function normalizeWebSummaryRow(row: Record<string, unknown>): WebSummary {
  const snippets = Array.isArray(row.snippets) ? (row.snippets as WebSnippet[]) : [];
  const sourceUrls = Array.isArray(row.source_urls) ? (row.source_urls as string[]) : [];
  return {
    id: String(row.id ?? ""),
    business_id: String(row.business_id ?? ""),
    status: (row.status as WebSummary["status"]) ?? "ready",
    summary: typeof row.summary === "string" ? row.summary : null,
    snippets,
    source_urls: sourceUrls,
    provider: (row.provider as WebSummary["provider"]) ?? "gemini_grounding",
    fetched_at: String(row.fetched_at ?? new Date().toISOString()),
  };
}

export interface PlaceSearchResponse {
  suggestions: PlaceSuggestion[];
  source: PlaceSuggestion["source"];
  hasGoogleSearch: boolean;
}

async function fetchPhotonFromBrowser(trimmed: string): Promise<PlaceSuggestion[]> {
  try {
    const url = new URL("https://photon.komoot.io/api/");
    url.searchParams.set("q", trimmed);
    url.searchParams.set("limit", "10");
    url.searchParams.set("lang", "en");
    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const json = (await res.json()) as {
      features?: Array<{ properties?: Record<string, unknown> }>;
    };
    const items: PlaceSuggestion[] = [];
    const seen = new Set<string>();
    for (const f of json.features ?? []) {
      const p = f.properties ?? {};
      const name = String(p.name ?? "").trim();
      if (!name) continue;
      const osmKey = String(p.osm_key ?? "").toLowerCase();
      const osmVal = String(p.osm_value ?? "").toLowerCase();
      if (["boundary", "highway", "railway", "waterway", "natural", "landuse"].includes(osmKey)) {
        continue;
      }
      if (
        osmKey === "place" &&
        ["country", "state", "region", "continent", "county"].includes(osmVal)
      ) {
        continue;
      }
      const city = String(p.city ?? p.town ?? p.village ?? p.county ?? "").trim();
      const district = String(p.district ?? p.locality ?? p.suburb ?? "").trim();
      const state = String(p.state ?? "").trim();
      const country = String(p.country ?? "").trim();
      const street = [p.housenumber, p.street].filter(Boolean).join(" ");
      const dedupe = `${name.toLowerCase()}|${city.toLowerCase()}|${district.toLowerCase()}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      const hay = `${osmKey} ${osmVal} ${name}`.toLowerCase();
      const category: PlaceSuggestion["category"] =
        /(cafe|coffee|bakery|restaurant|tea|food|bar|bistro|pizza|kitchen|diner|brew|biryani)/.test(
          hay,
        )
          ? "cafe"
          : /(salon|hair|spa|barber|beauty|nail|parlour|parlor)/.test(hay)
            ? "salon"
            : /(dentist|dental|clinic|doctor|hospital|medical|pharmacy|physio|health)/.test(hay)
              ? "clinic"
              : /(gym|fitness|yoga|pilates|crossfit|sports_centre)/.test(hay)
                ? "gym"
                : "retail";
      items.push({
        place_id: `osm_${String(p.osm_type ?? "N")}_${String(p.osm_id ?? items.length)}`,
        name,
        address: [street, district, city, state || country].filter(Boolean).join(", ") || "Local Listing",
        ...(district ? { locality: district } : {}),
        ...(city ? { city } : {}),
        category,
        rating: null,
        review_count: null,
        source: "osm",
      });
      if (items.length >= 6) break;
    }
    return items;
  } catch {
    return [];
  }
}

export async function searchPlacesLive(
  query: string,
  mode: "autocomplete" | "search" = "autocomplete",
): Promise<PlaceSearchResponse> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return {
      suggestions: DEMO_PLACE_SUGGESTIONS.slice(0, 3),
      source: "demo",
      hasGoogleSearch: false,
    };
  }

  let edgeHasGoogleSearch = false;

  if (isSupabaseConfigured && supabase !== null) {
    try {
      const { data, error } = await supabase.functions.invoke("places-autocomplete", {
        body: { query: trimmed, mode },
      });
      if (!error && data && typeof data === "object") {
        const payload = data as {
          suggestions?: unknown;
          source?: PlaceSuggestion["source"];
          hasGoogleSearch?: boolean;
          warning?: string;
        };
        edgeHasGoogleSearch = Boolean(payload.hasGoogleSearch);
        const list = Array.isArray(payload.suggestions)
          ? (payload.suggestions as PlaceSuggestion[])
          : [];
        // Trust Edge Function whenever it returns real matches OR when Google/BrightData/SerpApi/Maps URL succeeded cleanly.
        if (
          list.length > 0 ||
          (!payload.warning &&
            (payload.source === "google_places" ||
              payload.source === "brightdata" ||
              payload.source === "serpapi" ||
              payload.source === "gemini_search" ||
              payload.source === "maps_url"))
        ) {
          return {
            suggestions: list,
            source: payload.source ?? "osm",
            hasGoogleSearch: edgeHasGoogleSearch,
          };
        }
      }
    } catch {
      // Fall through to direct browser Photon lookup so real search always works.
    }
  }

  // Zero-key, zero-card real live search directly via Photon (OpenStreetMap).
  // Bypasses datacenter IP blocks that affect cloud Edge Functions!
  const browserSuggestions = await fetchPhotonFromBrowser(trimmed);
  return {
    suggestions: browserSuggestions,
    source: "osm",
    hasGoogleSearch: edgeHasGoogleSearch,
  };
}

export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  const res = await searchPlacesLive(query, "autocomplete");
  return res.suggestions;
}

export async function listBusinesses(userId: string | null): Promise<Business[]> {
  if (isSupabaseConfigured && supabase !== null && userId) {
    try {
      const { data, error } = await supabase
        .from("businesses")
        .select("*")
        .order("updated_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data as Business[];
      }
    } catch {
      // Fall back to local state.
    }
  }

  return readLocalState().businesses;
}

export async function upsertBusinessFromOnboarding(
  draft: OnboardingDraft,
  userId: string | null,
): Promise<Business> {
  const logoToUse = draft.logo_data_url ?? draft.logo_url ?? null;

  if (isSupabaseConfigured && supabase !== null && userId) {
    try {
      const { city, locality } = placeToBusinessFields(draft.place);
      const payload = {
        owner_id: userId,
        place_id: draft.place.place_id,
        name: draft.place.name,
        address: draft.place.address,
        locality,
        city,
        category: draft.place.category,
        google_rating: draft.place.rating,
        google_review_count: draft.place.review_count ?? 0,
        logo_url: draft.logo_url ?? null,
        accent_color: draft.accent_color,
        first_name_initial_only: true,
        auto_scrub_clinic_details: true,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("businesses")
        .upsert(payload, { onConflict: "owner_id,place_id" })
        .select("*")
        .single();

      if (!error && data) {
        const saved = data as Business;
        if (draft.logo_data_url && draft.logo_data_url.startsWith("data:") && !draft.logo_url) {
          // Best-effort save data url as logo if storage upload hasn't run yet.
          return saved;
        }
        return saved;
      }
    } catch {
      // Fall through to local persistence.
    }
  }

  const state = readLocalState();
  const existingIndex = state.businesses.findIndex(
    (b) => b.place_id === draft.place.place_id,
  );
  const now = new Date().toISOString();

  let business: Business;
  if (existingIndex >= 0) {
    const existing = state.businesses[existingIndex]!;
    business = {
      ...existing,
      accent_color: draft.accent_color,
      logo_url: logoToUse ?? existing.logo_url,
      updated_at: now,
    };
    state.businesses[existingIndex] = business;
  } else {
    business = buildLocalBusinessFromPlace(draft.place, draft.accent_color, logoToUse);
    state.businesses = [business, ...state.businesses];
  }

  if (!state.reviewsByBusiness[business.id]) {
    state.reviewsByBusiness[business.id] = buildDemoReviews(
      business.id,
      business.category,
      business.name,
      business.category === "clinic" || (draft.place.review_count ?? 18) < 10,
    );
  }

  if (!state.webSummaryByBusiness[business.id]) {
    state.webSummaryByBusiness[business.id] = buildDemoWebSummary(business.id, {
      name: business.name,
      category: business.category,
      city: business.city,
    });
  }

  writeLocalState(state);
  return business;
}

export async function loadBusinessBundle(businessId: string): Promise<{
  pulse: BusinessPulse;
  reviews: ReviewRecord[];
  webSummary: WebSummary | null;
}> {
  if (isSupabaseConfigured && supabase !== null && !isLocalBusinessId(businessId)) {
    try {
      const [reviewsRes, webRes, pulseRes] = await Promise.all([
        supabase
          .from("reviews")
          .select("*, review_analysis(*)")
          .eq("business_id", businessId)
          .order("published_at", { ascending: false }),
        supabase
          .from("web_summaries")
          .select("*")
          .eq("business_id", businessId)
          .order("fetched_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.rpc("get_business_pulse", { p_business_id: businessId }),
      ]);

      if (!reviewsRes.error && Array.isArray(reviewsRes.data)) {
        const reviews = (reviewsRes.data as Array<Record<string, unknown>>).map(
          normalizeReviewRow,
        );
        const webSummary =
          !webRes.error && webRes.data
            ? normalizeWebSummaryRow(webRes.data as Record<string, unknown>)
            : null;

        let pulse: BusinessPulse;
        if (!pulseRes.error && pulseRes.data && typeof pulseRes.data === "object") {
          pulse = pulseRes.data as BusinessPulse;
        } else {
          pulse = computeLocalPulseFallback(businessId, reviews);
        }

        return { pulse, reviews, webSummary };
      }
    } catch {
      // Fall through to local fallback.
    }
  }

  const state = readLocalState();
  const business = state.businesses.find((b) => b.id === businessId) ?? null;
  let reviews = state.reviewsByBusiness[businessId];
  let webSummary = state.webSummaryByBusiness[businessId] ?? null;

  if (!reviews && business) {
    reviews = buildDemoReviews(
      business.id,
      business.category,
      business.name,
      business.category === "clinic" || business.google_review_count < 10,
    );
    state.reviewsByBusiness[business.id] = reviews;
    writeLocalState(state);
  }

  if (!webSummary && business) {
    webSummary = buildDemoWebSummary(business.id, {
      name: business.name,
      category: business.category,
      city: business.city,
    });
    state.webSummaryByBusiness[business.id] = webSummary;
    writeLocalState(state);
  }

  const safeReviews = reviews ?? [];
  return {
    pulse: computeLocalPulseFallback(businessId, safeReviews),
    reviews: safeReviews,
    webSummary,
  };
}

export async function syncBusinessReviews(
  business: Business,
  maxReviews = 40,
): Promise<SyncResult> {
  if (isSupabaseConfigured && supabase !== null && !isLocalBusinessId(business.id)) {
    try {
      const { data, error } = await supabase.functions.invoke("sync-reviews", {
        body: {
          business_id: business.id,
          place_id: business.place_id,
          max_reviews: maxReviews,
        },
      });
      if (!error && data && typeof data === "object") {
        return data as SyncResult;
      }
    } catch {
      // Fall through to local sync simulation if Edge Function isn't deployed.
    }
  }

  const state = readLocalState();
  const existing = state.reviewsByBusiness[business.id] ?? [];
  const seeded = buildDemoReviews(
    business.id,
    business.category,
    business.name,
    business.category === "clinic" || business.google_review_count < 10,
  );

  const byExternal = new Map<string, ReviewRecord>();
  for (const r of existing) byExternal.set(r.external_review_id, r);
  let insertedCount = 0;
  for (const r of seeded) {
    if (!byExternal.has(r.external_review_id)) {
      byExternal.set(r.external_review_id, r);
      insertedCount++;
    }
  }

  const merged = Array.from(byExternal.values());
  const syncedAt = new Date().toISOString();
  state.reviewsByBusiness[business.id] = merged;

  const idx = state.businesses.findIndex((b) => b.id === business.id);
  if (idx >= 0) {
    state.businesses[idx] = {
      ...state.businesses[idx]!,
      last_synced_at: syncedAt,
      sync_provider: "demo",
      updated_at: syncedAt,
    };
  }
  writeLocalState(state);

  return {
    business_id: business.id,
    provider: "demo",
    fetched_count: seeded.length,
    inserted_count: insertedCount,
    analyzed_count: merged.filter((r) => r.analysis !== null).length,
    synced_at: syncedAt,
    quota_note: "Local preview dataset (no external quota used).",
  };
}

export async function refreshBusinessWebSummary(business: Business): Promise<WebSummary> {
  if (isSupabaseConfigured && supabase !== null && !isLocalBusinessId(business.id)) {
    try {
      const { data, error } = await supabase.functions.invoke("web-summary", {
        body: {
          business_id: business.id,
          name: business.name,
          city: business.city,
          category: business.category,
        },
      });
      if (!error && data && typeof data === "object") {
        return normalizeWebSummaryRow(data as Record<string, unknown>);
      }
    } catch {
      // Fall through to local demo summary.
    }
  }

  const summary = buildDemoWebSummary(business.id, {
    name: business.name,
    category: business.category,
    city: business.city,
  });
  const state = readLocalState();
  state.webSummaryByBusiness[business.id] = summary;
  writeLocalState(state);
  return summary;
}

export async function updateBusiness(
  businessId: string,
  patch: Partial<
    Pick<
      Business,
      "accent_color" | "logo_url" | "first_name_initial_only" | "auto_scrub_clinic_details"
    >
  >,
): Promise<Business> {
  if (isSupabaseConfigured && supabase !== null && !isLocalBusinessId(businessId)) {
    try {
      const { data, error } = await supabase
        .from("businesses")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", businessId)
        .select("*")
        .single();
      if (!error && data) {
        return data as Business;
      }
    } catch {
      // Fall through to local update if present.
    }
  }

  const state = readLocalState();
  const idx = state.businesses.findIndex((b) => b.id === businessId);
  if (idx < 0) {
    throw new Error("Business not found");
  }
  const updated: Business = {
    ...state.businesses[idx]!,
    ...patch,
    updated_at: new Date().toISOString(),
  };
  state.businesses[idx] = updated;
  writeLocalState(state);
  return updated;
}

function fileToCompressedDataUrl(file: File, maxDimension = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read logo file"));
    reader.onload = () => {
      const rawUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawUrl) {
        reject(new Error("Empty logo file"));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const mime = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
          resolve(canvas.toDataURL(mime, 0.88));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadLogo(
  businessId: string,
  userId: string | null,
  file: File,
): Promise<string> {
  if (
    isSupabaseConfigured &&
    supabase !== null &&
    userId &&
    !isLocalBusinessId(businessId)
  ) {
    try {
      const extMatch = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
      const ext = extMatch && extMatch.length <= 5 ? extMatch : "png";
      const path = `${userId}/${businessId}/logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("brand-logos")
        .upload(path, file, { upsert: true, contentType: file.type || "image/png" });
      if (!error) {
        const { data } = supabase.storage.from("brand-logos").getPublicUrl(path);
        if (data?.publicUrl) {
          return data.publicUrl;
        }
      }
    } catch {
      // Fall back to compressed data URL.
    }
  }

  return fileToCompressedDataUrl(file);
}

export async function deleteBusiness(businessId: string): Promise<void> {
  if (isSupabaseConfigured && supabase !== null && !isLocalBusinessId(businessId)) {
    try {
      const { error } = await supabase.functions.invoke("delete-business", {
        body: { business_id: businessId },
      });
      if (!error) return;
    } catch {
      // Try RPC fallback.
    }

    try {
      const { error } = await supabase.rpc("delete_business_and_data", {
        p_business_id: businessId,
      });
      if (!error) return;
    } catch {
      // Fall through to local removal if present.
    }
  }

  const state = readLocalState();
  state.businesses = state.businesses.filter((b) => b.id !== businessId);
  delete state.reviewsByBusiness[businessId];
  delete state.webSummaryByBusiness[businessId];
  writeLocalState(state);
}

export function createLocalLowVolumeToggleBusiness(
  currentBusiness: Business | null,
): { target: Business; businesses: Business[] } {
  const state = readLocalState();
  const isCurrentlyLowVol =
    currentBusiness?.category === "clinic" ||
    (currentBusiness?.google_review_count ?? 18) < 10;

  const targetPlace = isCurrentlyLowVol
    ? DEMO_PLACE_SUGGESTIONS[0]! // Hearth & Crumb Bakery (142, cafe, 18 seeded)
    : DEMO_PLACE_SUGGESTIONS[2]!; // Juniper Dental Studio (6, clinic, low-vol)

  const targetId = `local-${targetPlace.place_id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  let target = state.businesses.find((b) => b.id === targetId);

  if (!target) {
    target = buildLocalBusinessFromPlace(
      targetPlace,
      currentBusiness?.accent_color ?? "crimson",
      null,
    );
    state.businesses = [target, ...state.businesses];
  }

  if (!state.reviewsByBusiness[target.id]) {
    state.reviewsByBusiness[target.id] = buildDemoReviews(
      target.id,
      target.category,
      target.name,
      target.category === "clinic",
    );
  }

  if (!state.webSummaryByBusiness[target.id]) {
    state.webSummaryByBusiness[target.id] = buildDemoWebSummary(target.id, {
      name: target.name,
      category: target.category,
      city: target.city,
    });
  }

  writeLocalState(state);
  return { target, businesses: state.businesses };
}

export function createManualPlaceSuggestion(input: {
  name: string;
  address: string;
  category: BusinessCategory;
}): PlaceSuggestion {
  const cleanedName = input.name.trim();
  const cleanedAddress = input.address.trim() || "Local listing";
  const id = makeLocalId("manual");
  return {
    place_id: id,
    name: cleanedName,
    address: cleanedAddress,
    category: input.category,
    rating: input.category === "clinic" ? 5.0 : 4.8,
    review_count: input.category === "clinic" ? 6 : 18,
    source: "demo",
  };
}
