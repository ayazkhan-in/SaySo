import { errorResponse, handleCors, jsonResponse } from "../_shared/cors.ts";

type BusinessCategory = "cafe" | "salon" | "clinic" | "gym" | "retail";
type PlaceSource = "google_places" | "serpapi" | "gemini_search" | "osm" | "maps_url" | "demo";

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

const CACHE_TTL_MS = 10 * 60 * 1000;
const searchCache = new Map<
  string,
  { expiresAt: number; payload: { suggestions: PlaceSuggestion[]; source: PlaceSource } }
>();

function getCached(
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

function setCached(
  key: string,
  payload: { suggestions: PlaceSuggestion[]; source: PlaceSource },
): void {
  if (searchCache.size > 200) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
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

    // Handle cid= or ftid= fallback if present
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
    const parsed = parseLocationParts(undefined, address === "Linked from Google Maps" ? cleanLabel : address);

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

async function parseGoogleMapsUrlAsync(
  raw: string,
  geminiKey?: string,
): Promise<PlaceSuggestion | null> {
  const trimmed = raw.trim();
  if (!looksLikeMapsUrl(trimmed)) return null;

  let resolved = trimmed;
  if (isShortMapsUrl(trimmed)) {
    resolved = await resolveShortMapsUrl(trimmed);
  }

  let parsed = extractPlaceFromResolvedUrl(resolved);

  // If we extracted a real name AND Gemini is available, try enriching rating/address/review_count
  if (parsed && geminiKey && parsed.name !== "Google Maps Listing") {
    try {
      const query = [parsed.name, parsed.address !== "Linked from Google Maps" ? parsed.address : ""]
        .filter(Boolean)
        .join(", ");
      const enriched = await searchGeminiGoogleMaps(query, geminiKey);
      if (enriched.length > 0 && enriched[0]) {
        const match = enriched[0];
        return {
          ...parsed,
          name: match.name || parsed.name,
          address: match.address || parsed.address,
          ...(match.locality ? { locality: match.locality } : {}),
          ...(match.city ? { city: match.city } : {}),
          category: match.category ?? parsed.category,
          rating: match.rating ?? null,
          review_count: match.review_count ?? null,
          source: "maps_url",
        };
      }
    } catch {
      // Keep the parsed URL suggestion cleanly.
    }
  }

  // Last resort for opaque share.google links: ask Gemini to identify the place behind the URL
  if (!parsed && geminiKey) {
    try {
      const enriched = await searchGeminiGoogleMaps(trimmed, geminiKey);
      if (enriched.length > 0 && enriched[0]) {
        return { ...enriched[0], source: "maps_url" };
      }
    } catch {
      // Fall through.
    }
  }

  return parsed;
}

async function searchGeminiGoogleMaps(
  query: string,
  apiKey: string,
): Promise<PlaceSuggestion[]> {
  const model = Deno.env.get("GEMINI_MODEL")?.trim() || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = [
    `Find real local businesses matching this search query on Google Maps / Google Search: "${query}".`,
    `Return ONLY a valid JSON array (no markdown fences, no commentary) of up to 5 real matching businesses.`,
    `Each object MUST have these exact keys:`,
    `- "name": exact business name string`,
    `- "address": full street/area address string`,
    `- "locality": neighborhood/area string or null`,
    `- "city": city string or null`,
    `- "category": one of "cafe", "salon", "clinic", "gym", "retail"`,
    `- "rating": Google star rating number (e.g. 4.6) or null if unknown`,
    `- "review_count": approximate Google review count integer or null if unknown`,
    `If no real matching business is found, return []. Do not invent fake businesses.`,
  ].join("\n");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: {
        temperature: 0.1,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const candidate = data?.candidates?.[0];
  const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
  const rawText = parts
    .map((p: Record<string, unknown>) => (typeof p.text === "string" ? p.text : ""))
    .join("\n")
    .trim();

  if (!rawText) return [];

  // Extract JSON array even if wrapped in markdown fences
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const startIdx = cleaned.indexOf("[");
  const endIdx = cleaned.lastIndexOf("]");
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return [];

  const parsedArr = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
  if (!Array.isArray(parsedArr)) return [];

  const allowedCats = new Set<BusinessCategory>(["cafe", "salon", "clinic", "gym", "retail"]);
  const results: PlaceSuggestion[] = [];

  for (const item of parsedArr.slice(0, 5)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const name = String(obj.name ?? "").trim();
    if (!name) continue;
    const address = String(obj.address ?? "").trim() || "Local Business";
    const locality =
      typeof obj.locality === "string" && obj.locality.trim() ? obj.locality.trim() : undefined;
    const city = typeof obj.city === "string" && obj.city.trim() ? obj.city.trim() : undefined;
    const rawCat = String(obj.category ?? "").toLowerCase() as BusinessCategory;
    const category = allowedCats.has(rawCat) ? rawCat : inferCategory([], `${name} ${address}`);
    const rating =
      typeof obj.rating === "number" && obj.rating >= 1 && obj.rating <= 5
        ? Math.round(obj.rating * 10) / 10
        : null;
    const reviewCount =
      typeof obj.review_count === "number" && obj.review_count >= 0
        ? Math.round(obj.review_count)
        : null;
    const slug = `${name}_${city ?? address}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 56);

    results.push({
      place_id: `gsearch_${slug || results.length}`,
      name,
      address,
      ...(locality ? { locality } : {}),
      ...(city ? { city } : {}),
      category,
      rating,
      review_count: reviewCount,
      source: "gemini_search",
    });
  }

  return results;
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
    const serpapiKey = Deno.env.get("SERPAPI_API_KEY")?.trim();
    const geminiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
    const hasGoogleSearch = Boolean(googleKey || serpapiKey || geminiKey);

    // Optional single Place Details lookup (Google Places API only)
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
        source: googleKey ? "google_places" : geminiKey ? "gemini_search" : "osm",
        hasGoogleSearch,
      });
    }

    // Direct Google Maps link paste (including short maps.app.goo.gl / goo.gl / share.google links!)
    if (looksLikeMapsUrl(trimmed)) {
      const mapsUrlPlace = await parseGoogleMapsUrlAsync(trimmed, geminiKey);
      return jsonResponse({
        suggestions: mapsUrlPlace ? [mapsUrlPlace] : [],
        source: "maps_url",
        hasGoogleSearch,
      });
    }

    const cacheKey = `${mode}:${trimmed.toLowerCase()}`;
    const cached = getCached(cacheKey);
    if (cached) {
      return jsonResponse({
        ...cached,
        hasGoogleSearch,
        cached: true,
      });
    }

    // Priority 1: Google Places API (New) if configured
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
        setCached(cacheKey, payload);
        return jsonResponse({ ...payload, hasGoogleSearch: true });
      } catch (err) {
        console.error("[places-autocomplete] Google Places failed, falling back:", err);
      }
    }

    // Priority 2: Explicit search mode -> SerpApi or Gemini Google Search Grounding (finds ANY small business!)
    let geminiError: string | undefined;
    if (mode === "search") {
      if (serpapiKey) {
        try {
          const suggestions = await searchSerpApiMaps(trimmed, serpapiKey);
          if (suggestions.length > 0) {
            const payload = { suggestions, source: "serpapi" as const };
            setCached(cacheKey, payload);
            return jsonResponse({ ...payload, hasGoogleSearch: true });
          }
        } catch (err) {
          console.error("[places-autocomplete] SerpApi failed, falling back:", err);
        }
      }

      if (geminiKey) {
        try {
          const suggestions = await searchGeminiGoogleMaps(trimmed, geminiKey);
          const payload = { suggestions, source: "gemini_search" as const };
          setCached(cacheKey, payload);
          return jsonResponse({ ...payload, hasGoogleSearch: true });
        } catch (err) {
          geminiError = err instanceof Error ? err.message : String(err);
          console.error("[places-autocomplete] Gemini Google Search failed:", geminiError);
        }
      }
    }

    // Priority 3: Photon / OpenStreetMap — fast zero-cost typing autocomplete
    let osmWarning: string | undefined;
    try {
      const suggestions = await searchPhotonOsm(trimmed);
      if (suggestions.length > 0) {
        const payload = { suggestions, source: "osm" as const };
        setCached(cacheKey, payload);
        return jsonResponse({ ...payload, hasGoogleSearch });
      }
    } catch (err) {
      console.error("[places-autocomplete] Photon OSM failed:", err);
      osmWarning = "Photon unavailable";
    }

    // Priority 4: Small/local business not in OpenStreetMap (or Photon blocked)? Use Gemini Google Search Grounding!
    if (geminiKey) {
      try {
        const suggestions = await searchGeminiGoogleMaps(trimmed, geminiKey);
        const payload = { suggestions, source: "gemini_search" as const };
        setCached(cacheKey, payload);
        return jsonResponse({ ...payload, hasGoogleSearch: true });
      } catch (err) {
        console.error("[places-autocomplete] Gemini fallback failed:", err);
      }
    }

    return jsonResponse({
      suggestions: [],
      source: "osm",
      hasGoogleSearch,
      ...(osmWarning ? { warning: osmWarning } : {}),
    });
  } catch (err) {
    console.error("[places-autocomplete] Unexpected error:", err);
    return errorResponse("Failed to autocomplete places", 500);
  }
});
