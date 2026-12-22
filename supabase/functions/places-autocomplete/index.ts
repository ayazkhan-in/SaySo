import { createAdminClient } from "../_shared/supabase.ts";
import { errorResponse, handleCors, jsonResponse } from "../_shared/cors.ts";

type BusinessCategory = "cafe" | "salon" | "clinic" | "gym" | "retail";
type PlaceSource =
  | "google_places"
  | "serpapi"
  | "brightdata"
  | "gemini_search"
  | "osm"
  | "maps_url"
  | "demo";

interface PlaceSuggestion {
  place_id: string;
  name: string;
  address: string;
  city?: string;
  locality?: string;
  category: BusinessCategory;
  rating: number | null;
  review_count: number | null;
  source: PlaceSource;
  data_id?: string;
}

const MEMORY_CACHE_TTL_MS = 10 * 60 * 1000;
const DB_CACHE_TTL_DAYS = 14;

const searchCache = new Map<
  string,
  { expiresAt: number; payload: { suggestions: PlaceSuggestion[]; source: PlaceSource } }
>();

let cachedBrightDataZone: { name: string; type: string; expiresAt: number } | null = null;

function getMemCached(
  key: string,
): { suggestions: PlaceSuggestion[]; source: PlaceSource } | null {
  const hit = searchCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return hit.payload;
}

function setMemCached(
  key: string,
  payload: { suggestions: PlaceSuggestion[]; source: PlaceSource },
): void {
  if (searchCache.size > 250) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + MEMORY_CACHE_TTL_MS, payload });
}

async function getDbCached(
  cacheKey: string,
): Promise<{ suggestions: PlaceSuggestion[]; source: PlaceSource } | null> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("place_search_cache")
      .select("suggestions, source, expires_at")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (error || !data || !Array.isArray(data.suggestions)) return null;
    return {
      suggestions: data.suggestions as PlaceSuggestion[],
      source: String(data.source) as PlaceSource,
    };
  } catch {
    return null;
  }
}

async function setDbCached(
  cacheKey: string,
  query: string,
  payload: { suggestions: PlaceSuggestion[]; source: PlaceSource },
): Promise<void> {
  if (payload.suggestions.length === 0) return;
  try {
    const admin = createAdminClient();
    const expiresAt = new Date(Date.now() + DB_CACHE_TTL_DAYS * 86_400_000).toISOString();
    await admin.from("place_search_cache").upsert(
      {
        cache_key: cacheKey,
        query,
        source: payload.source,
        suggestions: payload.suggestions,
        expires_at: expiresAt,
      },
      { onConflict: "cache_key" },
    );
  } catch {
    // Non-fatal if cache table hasn't been created yet.
  }
}

function inferCategory(types: string[] | undefined, name = ""): BusinessCategory {
  const haystack = [...(types ?? []), name].join(" ").toLowerCase();

  if (
    /(cafe|coffee|bakery|restaurant|bar|bistro|tea|food|dessert|roast|patisserie|crumb|brew|kitchen|eatery|pizza|burger|biryani|diner|fast_food|dhaba|sweet|chai)/.test(
      haystack,
    )
  ) {
    return "cafe";
  }
  if (
    /(beauty_salon|hair_care|hair_salon|hairdresser|spa|nail_salon|barber|salon|grooming|makeup|parlour|parlor|unisex)/.test(
      haystack,
    )
  ) {
    return "salon";
  }
  if (
    /(dentist|dental|doctor|hospital|medical|clinic|health|physio|pharmacy|dermat|eye_care|healthcare|optician|veterinary|diagnostic|lab)/.test(
      haystack,
    )
  ) {
    return "clinic";
  }
  if (
    /(gym|fitness|yoga|pilates|crossfit|health_club|workout|strength|fitness_centre|sports_centre|studio_fitness)/.test(
      haystack,
    )
  ) {
    return "gym";
  }
  if (
    /(store|shop|boutique|retail|clothing|home_goods|book|gift|supermarket|market|mall|electronics|jewelry|florist|optical|mobile|hardware)/.test(
      haystack,
    )
  ) {
    return "retail";
  }
  return "retail";
}

function parseLocationParts(
  addressComponents: Array<{ longText?: string; types?: string[] }> | undefined,
  fallbackAddress: string,
): { locality?: string; city?: string } {
  let locality: string | undefined;
  let city: string | undefined;

  if (Array.isArray(addressComponents)) {
    for (const c of addressComponents) {
      const types = c.types ?? [];
      if (
        !locality &&
        (types.includes("sublocality_level_1") ||
          types.includes("sublocality") ||
          types.includes("neighborhood"))
      ) {
        locality = c.longText;
      }
      if (
        !city &&
        (types.includes("locality") || types.includes("administrative_area_level_2"))
      ) {
        city = c.longText;
      }
    }
  }

  if (!city && fallbackAddress) {
    const parts = fallbackAddress
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      city = parts[parts.length - 1];
      if (!locality && parts.length >= 3) {
        locality = parts[parts.length - 2];
      }
    }
  }

  return { locality, city };
}

function looksLikeMapsUrl(raw: string): boolean {
  return /^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|share\.google)/i.test(
    raw.trim(),
  );
}

function isShortMapsUrl(raw: string): boolean {
  return /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|share\.google)\//i.test(raw.trim());
}

async function resolveShortMapsUrl(raw: string): Promise<string> {
  let current = raw.trim();
  for (let i = 0; i < 6; i++) {
    try {
      const res = await fetch(current, {
        method: "GET",
        redirect: "manual",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      const loc = res.headers.get("location");
      await res.body?.cancel().catch(() => {});
      if (loc) {
        current = loc.startsWith("http") ? loc : new URL(loc, current).toString();
        if (current.includes("/maps/place/") || current.includes("query_place_id=")) {
          return current;
        }
        continue;
      }
      break;
    } catch {
      break;
    }
  }
  return current;
}

function extractPlaceFromResolvedUrl(resolvedUrl: string): PlaceSuggestion | null {
  try {
    const url = new URL(resolvedUrl);
    const placeIdParam =
      url.searchParams.get("query_place_id") || url.searchParams.get("place_id");
    const queryParam =
      url.searchParams.get("query") ||
      url.searchParams.get("q") ||
      url.searchParams.get("destination");

    let rawLabel = "";
    const placeMatch = url.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch?.[1]) {
      rawLabel = decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
    } else if (queryParam && !/^-?\d+\.\d+,-?\d+\.\d+$/.test(queryParam.trim())) {
      rawLabel = queryParam.replace(/\+/g, " ").trim();
    }

    const cid = url.searchParams.get("cid");
    if (!rawLabel && !placeIdParam && !cid) return null;

    const cleanLabel = rawLabel || "Google Maps Listing";
    const nameParts = cleanLabel.split(",").map((s) => s.trim()).filter(Boolean);
    const name = nameParts[0] || cleanLabel;
    const address =
      nameParts.length > 1 ? nameParts.slice(1).join(", ") : "Linked from Google Maps";
    const slug =
      cleanLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
        .slice(0, 48) || "place";
    const parsed = parseLocationParts(
      undefined,
      address === "Linked from Google Maps" ? cleanLabel : address,
    );

    return {
      place_id: placeIdParam || (cid ? `maps_cid_${cid}` : `maps_url_${slug}`),
      name,
      address,
      ...(parsed.locality ? { locality: parsed.locality } : {}),
      ...(parsed.city ? { city: parsed.city } : {}),
      category: inferCategory([], cleanLabel),
      rating: null,
      review_count: null,
      source: "maps_url",
    };
  } catch {
    return null;
  }
}

async function resolveBrightDataZone(
  apiKey: string,
): Promise<{ name: string; type: string } | null> {
  const configured = Deno.env.get("BRIGHTDATA_SERP_ZONE")?.trim();
  if (configured) {
    return { name: configured, type: "serp" };
  }

  if (cachedBrightDataZone && Date.now() < cachedBrightDataZone.expiresAt) {
    return { name: cachedBrightDataZone.name, type: cachedBrightDataZone.type };
  }

  const res = await fetch("https://api.brightdata.com/zone/get_active_zones", {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Bright Data zones HTTP ${res.status}: ${errText.slice(0, 140)}`);
  }

  const zones = await res.json();
  if (!Array.isArray(zones)) return null;

  // Prefer SERP API zone first, then Web Unlocker zone
  const preferred =
    zones.find((z: Record<string, unknown>) =>
      String(z.type ?? "").toLowerCase().includes("serp"),
    ) ??
    zones.find((z: Record<string, unknown>) =>
      String(z.name ?? "").toLowerCase().includes("serp"),
    ) ??
    zones.find((z: Record<string, unknown>) =>
      String(z.type ?? "").toLowerCase().includes("unblocker"),
    ) ??
    zones.find((z: Record<string, unknown>) =>
      String(z.name ?? "").toLowerCase().includes("unlocker"),
    );

  if (!preferred || typeof preferred.name !== "string") {
    return null;
  }

  const result = {
    name: preferred.name,
    type: String(preferred.type ?? "serp"),
    expiresAt: Date.now() + 30 * 60 * 1000,
  };
  cachedBrightDataZone = result;
  return { name: result.name, type: result.type };
}

function parseBrightDataSerpJson(payload: unknown): PlaceSuggestion[] {
  if (!payload || typeof payload !== "object") return [];
  const data = payload as Record<string, unknown>;
  const results: PlaceSuggestion[] = [];
  const seen = new Set<string>();

  const pushCandidate = (raw: Record<string, unknown>) => {
    const name = String(raw.title ?? raw.name ?? "").trim();
    if (!name) return;

    const address = String(raw.address ?? raw.location ?? raw.subtitle ?? "").trim();
    const key = `${name.toLowerCase()}|${address.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);

    const parsed = parseLocationParts(undefined, address);
    const typeStr = [
      typeof raw.category === "string" ? raw.category : "",
      typeof raw.type === "string" ? raw.type : "",
      ...(Array.isArray(raw.types) ? raw.types.map(String) : []),
    ].filter(Boolean);

    const ratingVal = Number(raw.rating);
    const rating =
      Number.isFinite(ratingVal) && ratingVal >= 1 && ratingVal <= 5
        ? Math.round(ratingVal * 10) / 10
        : null;

    const revRaw = raw.reviews_cnt ?? raw.reviews ?? raw.review_count;
    const revVal =
      typeof revRaw === "string"
        ? Number(revRaw.replace(/[^0-9]/g, ""))
        : Number(revRaw);
    const reviewCount = Number.isFinite(revVal) && revVal > 0 ? Math.round(revVal) : null;

    const cid = typeof raw.cid === "string" || typeof raw.cid === "number" ? String(raw.cid) : "";
    const fid = typeof raw.fid === "string" ? raw.fid : "";
    const pid =
      typeof raw.place_id === "string" && raw.place_id
        ? raw.place_id
        : cid
          ? `maps_cid_${cid}`
          : fid
            ? `maps_fid_${fid}`
            : `bd_${`${name}_${address}`.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 52)}`;

    results.push({
      place_id: pid,
      ...(fid ? { data_id: fid } : {}),
      name,
      address: address || "Google Listing",
      ...(parsed.locality ? { locality: parsed.locality } : {}),
      ...(parsed.city ? { city: parsed.city } : {}),
      category: inferCategory(typeStr, name),
      rating,
      review_count: reviewCount,
      source: "brightdata",
    });
  };

  // 1. Snack pack / local pack (multiple matching local businesses)
  for (const field of ["snack_pack", "local_results", "places", "results"]) {
    const arr = data[field];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (item && typeof item === "object") pushCandidate(item as Record<string, unknown>);
      }
    }
  }

  // 2. Knowledge panel (exact single business match on Google!)
  const knowledge = data.knowledge;
  if (knowledge && typeof knowledge === "object") {
    const k = knowledge as Record<string, unknown>;
    if (k.title || k.name) {
      pushCandidate({
        ...k,
        category: k.subtitle ?? k.category ?? k.type,
        reviews_cnt: k.reviews_cnt ?? k.rating_count ?? k.reviews,
      });
    }
  }

  return results.slice(0, 6);
}

async function searchBrightDataMaps(
  query: string,
  apiKey: string,
): Promise<{ suggestions: PlaceSuggestion[]; note?: string }> {
  const zone = await resolveBrightDataZone(apiKey);
  if (!zone) {
    return {
      suggestions: [],
      note: "no_serp_zone",
    };
  }

  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=en&brd_json=1`;
  const res = await fetch("https://api.brightdata.com/request", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      zone: zone.name,
      url: googleUrl,
      format: "raw",
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Bright Data SERP HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const rawText = await res.text();
  try {
    const json = JSON.parse(rawText);
    const parsed = parseBrightDataSerpJson(json);
    if (parsed.length > 0) return { suggestions: parsed };
  } catch {
    // Response wasn't JSON (e.g. Web Unlocker HTML instead of SERP brd_json=1)
  }

  // Also try Google Maps search JSON if Google Search returned no local pack
  const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(query)}?hl=en&brd_json=1`;
  const mapsRes = await fetch("https://api.brightdata.com/request", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      zone: zone.name,
      url: mapsUrl,
      format: "raw",
    }),
  });

  if (!mapsRes.ok) {
    return { suggestions: [] };
  }
  const mapsText = await mapsRes.text();
  try {
    const mapsJson = JSON.parse(mapsText);
    return { suggestions: parseBrightDataSerpJson(mapsJson) };
  } catch {
    return { suggestions: [] };
  }
}

async function fetchPlaceDetails(
  placeId: string,
  apiKey: string,
  sessionToken?: string,
  includeRating = false,
): Promise<Partial<PlaceSuggestion> | null> {
  const fieldMask = includeRating
    ? "id,displayName,formattedAddress,addressComponents,primaryType,types,rating,userRatingCount"
    : "id,displayName,formattedAddress,addressComponents,primaryType,types";

  const params = new URLSearchParams();
  if (sessionToken) params.set("sessionToken", sessionToken);
  const qs = params.toString();
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": fieldMask,
    },
  });

  if (!res.ok) return null;
  const data = await res.json();
  const address = String(data.formattedAddress ?? "");
  const { locality, city } = parseLocationParts(data.addressComponents, address);
  const types: string[] = [
    ...(Array.isArray(data.types) ? data.types : []),
    ...(typeof data.primaryType === "string" ? [data.primaryType] : []),
  ];
  const name = String(data.displayName?.text ?? "");

  return {
    place_id: String(data.id ?? placeId),
    ...(name ? { name } : {}),
    address,
    ...(locality ? { locality } : {}),
    ...(city ? { city } : {}),
    category: inferCategory(types, name),
    rating: typeof data.rating === "number" ? data.rating : null,
    review_count: typeof data.userRatingCount === "number" ? data.userRatingCount : null,
    source: "google_places",
  };
}

async function searchGooglePlaces(
  query: string,
  apiKey: string,
  sessionToken?: string,
  includeDetails = false,
  includeRating = false,
): Promise<PlaceSuggestion[]> {
  const acRes = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.types",
    },
    body: JSON.stringify({
      input: query,
      includedPrimaryTypes: ["establishment"],
      ...(sessionToken ? { sessionToken } : {}),
    }),
  });

  if (!acRes.ok) throw new Error(`Google Places HTTP ${acRes.status}`);

  const acData = await acRes.json();
  const rawSuggestions = Array.isArray(acData.suggestions) ? acData.suggestions : [];

  const suggestions: PlaceSuggestion[] = [];
  for (const item of rawSuggestions.slice(0, 6)) {
    const pred = item?.placePrediction;
    if (!pred?.placeId) continue;

    const name = String(
      pred.structuredFormat?.mainText?.text ?? pred.text?.text ?? "Unknown Place",
    );
    const address = String(pred.structuredFormat?.secondaryText?.text ?? pred.text?.text ?? "");
    const types: string[] = Array.isArray(pred.types) ? pred.types : [];
    const parsedLoc = parseLocationParts(undefined, address);

    let suggestion: PlaceSuggestion = {
      place_id: String(pred.placeId),
      name,
      address,
      ...(parsedLoc.locality ? { locality: parsedLoc.locality } : {}),
      ...(parsedLoc.city ? { city: parsedLoc.city } : {}),
      category: inferCategory(types, name),
      rating: null,
      review_count: null,
      source: "google_places",
    };

    if (includeDetails && suggestions.length < 3) {
      const details = await fetchPlaceDetails(
        suggestion.place_id,
        apiKey,
        sessionToken,
        includeRating,
      );
      if (details) {
        suggestion = {
          ...suggestion,
          name: details.name ?? suggestion.name,
          address: details.address || suggestion.address,
          ...(details.locality ? { locality: details.locality } : {}),
          ...(details.city ? { city: details.city } : {}),
          category: details.category ?? suggestion.category,
          rating: details.rating ?? null,
          review_count: details.review_count ?? null,
        };
      }
    }

    suggestions.push(suggestion);
  }

  return suggestions;
}

async function searchSerpApiMaps(query: string, apiKey: string): Promise<PlaceSuggestion[]> {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_maps");
  url.searchParams.set("type", "search");
  url.searchParams.set("q", query);
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`SerpApi HTTP ${res.status}`);

  const json = await res.json();
  const list: Array<Record<string, unknown>> = [];

  if (Array.isArray(json?.local_results)) {
    for (const item of json.local_results) {
      if (item && typeof item === "object") list.push(item as Record<string, unknown>);
    }
  } else if (json?.place_results && typeof json.place_results === "object") {
    list.push(json.place_results as Record<string, unknown>);
  }

  return list.slice(0, 6).map((item) => {
    const name = String(item.title ?? "Unknown Place").trim();
    const address = String(item.address ?? "").trim();
    const { locality, city } = parseLocationParts(undefined, address);
    const types: string[] = [
      ...(typeof item.type === "string" ? [item.type] : []),
      ...(Array.isArray(item.types) ? item.types.map(String) : []),
    ];
    const dataId = typeof item.data_id === "string" ? item.data_id : undefined;
    const placeId =
      typeof item.place_id === "string" && item.place_id
        ? item.place_id
        : dataId || `maps_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 48)}`;

    return {
      place_id: placeId,
      ...(dataId ? { data_id: dataId } : {}),
      name,
      address: address || "Google Maps Listing",
      ...(locality ? { locality } : {}),
      ...(city ? { city } : {}),
      category: inferCategory(types, name),
      rating: typeof item.rating === "number" ? item.rating : null,
      review_count: typeof item.reviews === "number" ? item.reviews : null,
      source: "serpapi" as const,
    };
  });
}

const SKIP_OSM_KEYS = new Set(["boundary", "highway", "railway", "waterway", "natural", "landuse"]);

async function searchPhotonOsm(query: string): Promise<PlaceSuggestion[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "10");
  url.searchParams.set("lang", "en");

  const res = await fetch(url.toString(), {
    headers: {
      "User-Agent": "SaySo-App/1.0 (https://trysayso.vercel.app)",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`Photon HTTP ${res.status}`);

  const json = await res.json();
  const features = Array.isArray(json?.features) ? json.features : [];
  const results: PlaceSuggestion[] = [];
  const seen = new Set<string>();

  for (const feature of features) {
    const props = (feature?.properties ?? {}) as Record<string, unknown>;
    const name = String(props.name ?? "").trim();
    if (!name) continue;

    const osmKey = String(props.osm_key ?? "").toLowerCase();
    const osmValue = String(props.osm_value ?? "").toLowerCase();
    if (SKIP_OSM_KEYS.has(osmKey)) continue;
    if (
      osmKey === "place" &&
      ["country", "state", "region", "continent", "county"].includes(osmValue)
    ) {
      continue;
    }

    const streetParts = [
      props.housenumber ? String(props.housenumber) : "",
      props.street ? String(props.street) : "",
    ]
      .filter(Boolean)
      .join(" ");

    const district = String(props.district ?? props.locality ?? props.suburb ?? "").trim();
    const city = String(props.city ?? props.town ?? props.village ?? props.county ?? "").trim();
    const state = String(props.state ?? "").trim();
    const country = String(props.country ?? "").trim();

    const addressParts = [streetParts, district, city, state || country].filter(Boolean);
    const dedupeKey = `${name.toLowerCase()}|${city.toLowerCase()}|${district.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const osmType = String(props.osm_type ?? "N");
    const osmId = String(props.osm_id ?? Math.random().toString(36).slice(2, 10));

    results.push({
      place_id: `osm_${osmType}_${osmId}`,
      name,
      address: addressParts.join(", ") || country || "Local Listing",
      ...(district ? { locality: district } : {}),
      ...(city ? { city } : {}),
      category: inferCategory([osmKey, osmValue], name),
      rating: null,
      review_count: null,
      source: "osm",
    });

    if (results.length >= 6) break;
  }

  return results;
}

Deno.serve(async (req) => {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  try {
    let query = "";
    let placeId = "";
    let sessionToken: string | undefined;
    let includeDetails = false;
    let includeRating = false;
    let mode: "autocomplete" | "search" = "autocomplete";

    if (req.method === "GET") {
      const url = new URL(req.url);
      query = url.searchParams.get("q") ?? url.searchParams.get("query") ?? "";
      placeId = url.searchParams.get("placeId") ?? "";
      sessionToken = url.searchParams.get("sessionToken") ?? undefined;
      includeDetails = url.searchParams.get("includeDetails") === "true";
      includeRating = url.searchParams.get("includeRating") === "true";
      mode = url.searchParams.get("mode") === "search" ? "search" : "autocomplete";
    } else if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      query = typeof body.query === "string" ? body.query : "";
      placeId = typeof body.placeId === "string" ? body.placeId : "";
      sessionToken = typeof body.sessionToken === "string" ? body.sessionToken : undefined;
      includeDetails = Boolean(body.includeDetails);
      includeRating = Boolean(body.includeRating);
      mode = body.mode === "search" ? "search" : "autocomplete";
    } else {
      return errorResponse("Method not allowed", 405);
    }

    const googleKey = Deno.env.get("GOOGLE_PLACES_API_KEY")?.trim();
    const brightDataKey = Deno.env.get("BRIGHTDATA_API_KEY")?.trim();
    const serpapiKey = Deno.env.get("SERPAPI_API_KEY")?.trim();
    const hasGoogleSearch = Boolean(googleKey || brightDataKey || serpapiKey);

    if (placeId) {
      if (!googleKey) {
        return errorResponse("Place details require GOOGLE_PLACES_API_KEY", 400);
      }
      const details = await fetchPlaceDetails(placeId, googleKey, sessionToken, includeRating);
      if (!details) {
        return errorResponse("Unable to fetch place details", 502);
      }
      return jsonResponse({ place: details, source: "google_places" });
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return jsonResponse({
        suggestions: [],
        source: googleKey ? "google_places" : brightDataKey ? "brightdata" : "osm",
        hasGoogleSearch,
      });
    }

    // 1. Direct Google Maps URL paste (including short maps.app.goo.gl / goo.gl / share.google links)
    if (looksLikeMapsUrl(trimmed)) {
      let resolved = trimmed;
      if (isShortMapsUrl(trimmed)) {
        resolved = await resolveShortMapsUrl(trimmed);
      }
      const mapsUrlPlace = extractPlaceFromResolvedUrl(resolved);
      return jsonResponse({
        suggestions: mapsUrlPlace ? [mapsUrlPlace] : [],
        source: "maps_url",
        hasGoogleSearch,
      });
    }

    const cacheKey = `${mode}:${trimmed.toLowerCase()}`;
    const memHit = getMemCached(cacheKey);
    if (memHit) {
      return jsonResponse({ ...memHit, hasGoogleSearch, cached: true });
    }

    const dbHit = await getDbCached(cacheKey);
    if (dbHit) {
      setMemCached(cacheKey, dbHit);
      return jsonResponse({ ...dbHit, hasGoogleSearch, cached: true });
    }

    // 2. Google Places API (New) if configured
    if (googleKey) {
      try {
        const suggestions = await searchGooglePlaces(
          trimmed,
          googleKey,
          sessionToken,
          includeDetails,
          includeRating,
        );
        const payload = { suggestions, source: "google_places" as const };
        setMemCached(cacheKey, payload);
        await setDbCached(cacheKey, trimmed, payload);
        return jsonResponse({ ...payload, hasGoogleSearch: true });
      } catch (err) {
        console.error("[places-autocomplete] Google Places failed, cascading:", err);
      }
    }

    // 3. Explicit search mode (Find / Enter): Bright Data SERP API (5,000 pooled free/mo) -> SerpApi (250/mo)
    let brightDataNote: string | undefined;
    if (mode === "search") {
      if (brightDataKey) {
        try {
          const bd = await searchBrightDataMaps(trimmed, brightDataKey);
          brightDataNote = bd.note;
          if (bd.suggestions.length > 0) {
            const payload = { suggestions: bd.suggestions, source: "brightdata" as const };
            setMemCached(cacheKey, payload);
            await setDbCached(cacheKey, trimmed, payload);
            return jsonResponse({ ...payload, hasGoogleSearch: true });
          }
        } catch (err) {
          brightDataNote = err instanceof Error ? err.message.slice(0, 180) : "brightdata_error";
          console.error("[places-autocomplete] Bright Data search failed:", brightDataNote);
        }
      }

      if (serpapiKey) {
        try {
          const suggestions = await searchSerpApiMaps(trimmed, serpapiKey);
          if (suggestions.length > 0) {
            const payload = { suggestions, source: "serpapi" as const };
            setMemCached(cacheKey, payload);
            await setDbCached(cacheKey, trimmed, payload);
            return jsonResponse({ ...payload, hasGoogleSearch: true });
          }
        } catch (err) {
          console.error("[places-autocomplete] SerpApi search failed:", err);
        }
      }
    }

    // 4. Instant zero-cost typing autocomplete via Photon (OpenStreetMap)
    let osmWarning: string | undefined;
    try {
      const suggestions = await searchPhotonOsm(trimmed);
      if (suggestions.length > 0) {
        const payload = { suggestions, source: "osm" as const };
        setMemCached(cacheKey, payload);
        return jsonResponse({ ...payload, hasGoogleSearch });
      }
    } catch (err) {
      console.error("[places-autocomplete] Photon OSM failed:", err);
      osmWarning = "Photon unavailable";
    }

    return jsonResponse({
      suggestions: [],
      source: brightDataKey ? "brightdata" : "osm",
      hasGoogleSearch,
      ...(osmWarning ? { warning: osmWarning } : {}),
      ...(brightDataNote ? { provider_note: brightDataNote } : {}),
    });
  } catch (err) {
    console.error("[places-autocomplete] Unexpected error:", err);
    return errorResponse("Failed to autocomplete places", 500);
  }
});
