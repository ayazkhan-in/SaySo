export type BusinessCategory = "cafe" | "salon" | "clinic" | "gym" | "retail";

export type SentimentLabel = "positive" | "neutral" | "negative" | "mixed";

export type ReviewPlatform = "google";

export type SyncProvider =
  | "outscraper"
  | "serpapi"
  | "apify"
  | "brightdata"
  | "google_places"
  | "demo";

export type StoryRatio = "9:16" | "4:5" | "1:1";

export type StoryTemplateKey = "day" | "month" | "recap" | "milestone" | "thanks";

export type AccentKey = "crimson" | "obsidian" | "emerald" | "cobalt";

export type AppTab = "home" | "reviews" | "create" | "profile";

export interface PlaceSuggestion {
  place_id: string;
  name: string;
  address: string;
  city?: string | undefined;
  locality?: string | undefined;
  category: BusinessCategory;
  rating: number | null;
  review_count: number | null;
  source:
    | "google_places"
    | "serpapi"
    | "brightdata"
    | "gemini_search"
    | "osm"
    | "maps_url"
    | "demo";
  data_id?: string | undefined;
}

export interface Business {
  id: string;
  owner_id: string | null;
  place_id: string;
  name: string;
  address: string;
  locality: string | null;
  city: string | null;
  category: BusinessCategory;
  google_rating: number | null;
  google_review_count: number;
  logo_url: string | null;
  accent_color: AccentKey;
  first_name_initial_only: boolean;
  auto_scrub_clinic_details: boolean;
  last_synced_at: string | null;
  sync_provider: SyncProvider | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewAspect {
  topic: string;
  sentiment: SentimentLabel;
  quote?: string | undefined;
}

export interface ReviewAnalysis {
  review_id: string;
  sentiment: SentimentLabel;
  aspects: ReviewAspect[];
  verbatim_quotes: string[];
  language: string;
  confidence: number;
  model: string;
  analyzed_at: string;
}

export interface ReviewRecord {
  id: string;
  business_id: string;
  platform: ReviewPlatform;
  external_review_id: string;
  author_name: string;
  author_photo_url: string | null;
  rating: number;
  text: string;
  published_at: string | null;
  source_url: string | null;
  owner_reply: string | null;
  provider: SyncProvider;
  analyzed_at: string | null;
  analysis: ReviewAnalysis | null;
}

export interface ThemeSummary {
  topic: string;
  label: string;
  count: number;
  share_pct: number;
  sentiment: "positive" | "negative" | "mixed";
  supporting_review_ids: string[];
}

export interface WebSnippet {
  title: string;
  source: string;
  snippet: string;
  url: string;
}

export interface WebSummary {
  id: string;
  business_id: string;
  status: "ready" | "no_mentions" | "error" | "pending";
  summary: string | null;
  snippets: WebSnippet[];
  source_urls: string[];
  provider: "gemini_grounding" | "perplexity" | "demo";
  fetched_at: string;
}

export interface BusinessPulse {
  business_id: string;
  total_reviews: number;
  analyzed_reviews: number;
  average_rating: number;
  rating_delta: number | null;
  review_count_delta_pct: number | null;
  positive_count: number;
  neutral_count: number;
  mixed_count: number;
  negative_count: number;
  positive_pct: number;
  needs_fix_pct: number;
  is_low_volume: boolean;
  low_volume_threshold: number;
  themes: ThemeSummary[];
  highlight_review_id: string | null;
  computed_at: string;
}

export interface OnboardingDraft {
  place: PlaceSuggestion;
  accent_color: AccentKey;
  logo_url: string | null;
  logo_data_url?: string | null | undefined;
}

export interface StoryDraft {
  review_id?: string | null | undefined;
  template: StoryTemplateKey;
  ratio: StoryRatio;
  accent: AccentKey;
  quote: string;
  author: string;
  stars: number;
}

export interface SyncResult {
  business_id: string;
  provider: SyncProvider;
  fetched_count: number;
  inserted_count: number;
  analyzed_count: number;
  synced_at: string;
  quota_note?: string | undefined;
}

export interface BackendModeInfo {
  mode: "supabase" | "local_demo";
  supabaseConfigured: boolean;
  reason?: string | undefined;
}
