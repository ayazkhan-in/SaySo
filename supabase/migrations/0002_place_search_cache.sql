-- Persistent cache for live business search results so each unique query
-- only consumes 1 free-tier API lookup (Bright Data / SerpApi / Google Places).
-- Service role only (RLS enabled with zero public/authenticated policies).

create table if not exists public.place_search_cache (
  cache_key text primary key,
  query text not null,
  source text not null,
  suggestions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days')
);

create index if not exists idx_place_search_cache_expires
  on public.place_search_cache (expires_at);

alter table public.place_search_cache enable row level security;
