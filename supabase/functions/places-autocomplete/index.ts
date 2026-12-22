import { errorResponse, handleCors, jsonResponse } from "../_shared/cors.ts";

type BusinessCategory = "cafe" | "salon" | "clinic" | "gym" | "retail";
type PlaceSource = "google_places" | "serpapi" | "osm" | "maps_url" | "demo";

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
const searchCache = new Map<string, { expiresAt: number; payload: { suggestions: PlaceSuggestion[]; source: PlaceSource } }>();

function getCached(key: string): { suggestions: PlaceSuggestion[]; source: PlaceSource } | null {
  const hit = searchCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return hit.payload;
}

function setCached(key: string, payload: { suggestions: PlaceSuggestion[]; source: PlaceSource }): void {
  if (searchCache.size > 200) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
}

function inferCategory(types: string[] | undefined, name = ""): BusinessCategory {
  const haystack = [...(types ?? []), name].join(" ").toLowerCase();

  if (/(cafe|coffee|bakery|restaurant|bar|bistro|tea|food|dessert|roast|patisserie|crumb|brew|kitchen|eatery|pizza|burger|biryani|diner|fast_food)/.test(haystack)) {
    return "cafe";
  }
  if (/(beauty_salon|hair_care|hair_salon|hairdresser|spa|nail_salon|barber|salon|grooming|makeup|parlour|parlor)/.test(haystack)) {
    return "salon";
  }
  if (/(dentist|dental|doctor|hospital|medical|clinic|health|physio|pharmacy|dermat|eye_care|healthcare|optician|veterinary)/.test(haystack)) {
    return "clinic";
  }
  if (/(gym|fitness|yoga|pilates|crossfit|health_club|workout|strength|fitness_centre|sports_centre|studio_fitness)/.test(haystack)) {
    return "gym";
  }
  if (/(store|shop|boutique|retail|clothing|home_goods|book|gift|supermarket|market|mall|bakery_shop|electronics|jewelry|florist)/.test(haystack)) {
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
      if (!locality && (types.includes("sublocality_level_1") || types.includes("sublocality") || types.includes("neighborhood"))) {
        locality = c.longText;
      }
      if (!city && (types.includes("locality") || types.includes("administrative_area_level_2"))) {
        city = c.longText;
      }
    }
  }

  if (!city && fallbackAddress) {
    const parts = fallbackAddress.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      city = parts[parts.length - 1];
      if (!locality && parts.length >= 3) {
        locality = parts[parts.length - 2];
      }
    }
  }

  return { locality, city };
}

function parseGoogleMapsUrl(raw: string): PlaceSuggestion | null {
  const trimmed = raw.trim();
  if (!/^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(trimmed)) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    const placeIdParam = url.searchParams.get("query_place_id") || url.searchParams.get("place_id");
    const queryParam = url.searchParams.get("query") || url.searchParams.get("q");

    let name = "";
    const placeMatch = url.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch?.[1]) {
      name = decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
    } else if (queryParam) {
      name = queryParam.replace(/\+/g, " ").trim();
    }

    if (!name && !placeIdParam) return null;

    const cleanName = name || "Google Maps Listing";
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 48) || "place";
    const parsed = parseLocationParts(undefined, cleanName);

    return {
      place_id: placeIdParam || `maps_url_${slug}`,
      name: cleanName.split(",")[0]?.trim() || cleanName,
      address: cleanName.includes(",") ? cleanName : "Linked from Google Maps",
      ...(parsed.locality ? { locality: parsed.locality } : {}),
      ...(parsed.city ? { city: parsed.city } : {}),
      category: inferCategory([], cleanName),
      rating: null,
      review_count: null,
      source: "maps_url",
    };
  } catch {
    return null;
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

  if (!acRes.ok) {
    throw new Error(`Google Places HTTP ${acRes.status}`);
  }

  const acData = await acRes.json();
  const rawSuggestions = Array.isArray(acData.suggestions) ? acData.suggestions : [];

  const suggestions: PlaceSuggestion[] = [];
  for (const item of rawSuggestions.slice(0, 6)) {
    const pred = item?.placePrediction;
    if (!pred?.placeId) continue;

    const name = String(
      pred.structuredFormat?.mainText?.text ?? pred.text?.text ?? "Unknown Place",
    );
    const address = String(
      pred.structuredFormat?.secondaryText?.text ?? pred.text?.text ?? "",
    );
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
    const placeId = typeof item.place_id === "string" && item.place_id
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

    // Skip pure administrative places/countries unless nothing better matches
    if (osmKey === "place" && ["country", "state", "region", "continent", "county"].includes(osmValue)) {
      continue;
    }

    const streetParts = [
      props.housenumber ? String(props.housenumber) : "",
      props.street ? String(props.street) : "",
    ].filter(Boolean).join(" ");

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
        source: googleKey ? "google_places" : "osm",
        hasGoogleSearch: Boolean(googleKey || serpapiKey),
      });
    }

    // Direct Google Maps link paste (works at $0, no API key needed!)
    const mapsUrlPlace = parseGoogleMapsUrl(trimmed);
    if (mapsUrlPlace) {
      return jsonResponse({
        suggestions: [mapsUrlPlace],
        source: "maps_url",
        hasGoogleSearch: Boolean(googleKey || serpapiKey),
      });
    }

    const cacheKey = `${mode}:${trimmed.toLowerCase()}`;
    const cached = getCached(cacheKey);
    if (cached) {
      return jsonResponse({
        ...cached,
        hasGoogleSearch: Boolean(googleKey || serpapiKey),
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

    // Priority 2: SerpApi Google Maps Search (explicit submit/search mode saves 250/mo free quota!)
    if (serpapiKey && mode === "search") {
      try {
        const suggestions = await searchSerpApiMaps(trimmed, serpapiKey);
        const payload = { suggestions, source: "serpapi" as const };
        setCached(cacheKey, payload);
        return jsonResponse({ ...payload, hasGoogleSearch: true });
      } catch (err) {
        console.error("[places-autocomplete] SerpApi failed, falling back to Photon:", err);
      }
    }

    // Priority 3: Photon / OpenStreetMap — 100% free, unlimited, no API key, no credit card!
    try {
      const suggestions = await searchPhotonOsm(trimmed);
      const payload = { suggestions, source: "osm" as const };
      setCached(cacheKey, payload);
      return jsonResponse({
        ...payload,
        hasGoogleSearch: Boolean(googleKey || serpapiKey),
      });
    } catch (err) {
      console.error("[places-autocomplete] Photon OSM failed:", err);
      return jsonResponse({
        suggestions: [],
        source: "osm",
        hasGoogleSearch: Boolean(googleKey || serpapiKey),
        warning: "Live search temporarily unavailable.",
      });
    }
  } catch (err) {
    console.error("[places-autocomplete] Unexpected error:", err);
    return errorResponse("Failed to autocomplete places", 500);
  }
});
