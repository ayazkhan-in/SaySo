-- SaySo MVP — Initial Schema (Product Documentation v1.2)
-- Layer 1: Verified Google Reviews + deterministic SQL metrics
-- Layer 2: Isolated Web Summaries (never merged into Layer 1 metrics)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helper trigger for updated_at columns
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- businesses
-- ---------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  place_id text not null,
  name text not null,
  address text not null default '',
  locality text,
  city text,
  category text not null default 'cafe'
    check (category in ('cafe', 'salon', 'clinic', 'gym', 'retail')),
  google_rating numeric(2,1)
    check (google_rating is null or (google_rating >= 0 and google_rating <= 5)),
  google_review_count int not null default 0 check (google_review_count >= 0),
  logo_url text,
  accent_color text not null default 'crimson'
    check (accent_color in ('crimson', 'obsidian', 'emerald', 'cobalt')),
  first_name_initial_only boolean not null default true,
  auto_scrub_clinic_details boolean not null default true,
  last_synced_at timestamptz,
  sync_provider text
    check (sync_provider is null or sync_provider in (
      'outscraper', 'serpapi', 'apify', 'brightdata', 'google_places', 'demo'
    )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists businesses_owner_place_idx
  on public.businesses (owner_id, place_id);

drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- platform_connections (Phase 2 OAuth & sync state)
-- ---------------------------------------------------------------------------
create table if not exists public.platform_connections (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  platform text not null,
  status text not null default 'disconnected'
    check (status in ('connected', 'disconnected', 'pending', 'error')),
  external_account_id text,
  encrypted_refresh_token text,
  last_synced_at timestamptz,
  cursor text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, platform)
);

drop trigger if exists trg_platform_connections_updated_at on public.platform_connections;
create trigger trg_platform_connections_updated_at
  before update on public.platform_connections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- reviews (Layer 1 verified Google Reviews)
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  platform text not null default 'google' check (platform in ('google')),
  external_review_id text not null,
  author_name text not null default 'Google User',
  author_photo_url text,
  rating int not null check (rating between 1 and 5),
  text text not null default '',
  published_at timestamptz,
  source_url text,
  owner_reply text,
  provider text not null default 'demo'
    check (provider in (
      'outscraper', 'serpapi', 'apify', 'brightdata', 'google_places', 'demo'
    )),
  analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, platform, external_review_id)
);

create index if not exists reviews_business_published_idx
  on public.reviews (business_id, published_at desc nulls last);

create index if not exists reviews_business_unanalyzed_idx
  on public.reviews (business_id, analyzed_at)
  where analyzed_at is null;

-- ---------------------------------------------------------------------------
-- review_analysis (Layer 1 per-review LLM/heuristic analysis)
-- ---------------------------------------------------------------------------
create table if not exists public.review_analysis (
  review_id uuid primary key references public.reviews (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  sentiment text not null
    check (sentiment in ('positive', 'neutral', 'negative', 'mixed')),
  aspects jsonb not null default '[]'::jsonb,
  verbatim_quotes jsonb not null default '[]'::jsonb,
  language text not null default 'en',
  confidence numeric(4,3) not null default 0.800
    check (confidence >= 0 and confidence <= 1),
  model text not null default 'heuristic',
  analyzed_at timestamptz not null default now()
);

create index if not exists review_analysis_business_idx
  on public.review_analysis (business_id);

-- ---------------------------------------------------------------------------
-- web_summaries (Layer 2 — strictly isolated from Layer 1)
-- ---------------------------------------------------------------------------
create table if not exists public.web_summaries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  status text not null
    check (status in ('ready', 'no_mentions', 'error', 'pending')),
  summary text,
  snippets jsonb not null default '[]'::jsonb,
  source_urls jsonb not null default '[]'::jsonb,
  provider text not null
    check (provider in ('gemini_grounding', 'perplexity', 'demo')),
  fetched_at timestamptz not null default now()
);

create index if not exists web_summaries_business_fetched_idx
  on public.web_summaries (business_id, fetched_at desc);

-- ---------------------------------------------------------------------------
-- insights (Materialized Layer 1 themes)
-- ---------------------------------------------------------------------------
create table if not exists public.insights (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  topic text not null,
  label text not null,
  sentiment text not null check (sentiment in ('positive', 'negative', 'mixed')),
  review_count int not null default 0 check (review_count >= 0),
  share_pct numeric(5,1) not null default 0 check (share_pct >= 0 and share_pct <= 100),
  supporting_review_ids uuid[] not null default '{}'::uuid[],
  computed_at timestamptz not null default now(),
  unique (business_id, topic)
);

-- ---------------------------------------------------------------------------
-- content_drafts, exports, notifications (v1.2 lightweight tables)
-- ---------------------------------------------------------------------------
create table if not exists public.content_drafts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  review_id uuid references public.reviews (id) on delete set null,
  template text not null check (template in ('day', 'month', 'recap', 'milestone', 'thanks')),
  ratio text not null check (ratio in ('9:16', '4:5', '1:1')),
  accent text not null check (accent in ('crimson', 'obsidian', 'emerald', 'cobalt')),
  quote text not null default '',
  author text not null default '',
  stars int not null default 5 check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_drafts_business_idx
  on public.content_drafts (business_id, updated_at desc);

drop trigger if exists trg_content_drafts_updated_at on public.content_drafts;
create trigger trg_content_drafts_updated_at
  before update on public.content_drafts
  for each row execute function public.set_updated_at();

create table if not exists public.exports (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  draft_id uuid references public.content_drafts (id) on delete set null,
  format text not null default 'png' check (format in ('png', 'jpg', 'webp', 'mp4', 'pdf')),
  ratio text check (ratio is null or ratio in ('9:16', '4:5', '1:1')),
  storage_path text,
  created_at timestamptz not null default now()
);

create index if not exists exports_business_idx
  on public.exports (business_id, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_business_idx
  on public.notifications (business_id, created_at desc);

-- ---------------------------------------------------------------------------
-- quota_ledger (Service-role only free-tier provider tracking)
-- ---------------------------------------------------------------------------
create table if not exists public.quota_ledger (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  period_key text not null,
  units_used int not null default 0 check (units_used >= 0),
  unit_type text not null default 'records',
  monthly_limit int not null check (monthly_limit >= 0),
  updated_at timestamptz not null default now(),
  unique (provider, period_key)
);

drop trigger if exists trg_quota_ledger_updated_at on public.quota_ledger;
create trigger trg_quota_ledger_updated_at
  before update on public.quota_ledger
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ---------------------------------------------------------------------------
alter table public.businesses enable row level security;
alter table public.platform_connections enable row level security;
alter table public.reviews enable row level security;
alter table public.review_analysis enable row level security;
alter table public.web_summaries enable row level security;
alter table public.insights enable row level security;
alter table public.content_drafts enable row level security;
alter table public.exports enable row level security;
alter table public.notifications enable row level security;
alter table public.quota_ledger enable row level security;
-- Intentionally NO policies on quota_ledger: service_role bypasses RLS.

-- Helper check expression: caller owns the parent business
create policy "businesses_select_own"
  on public.businesses for select
  using (owner_id = auth.uid());

create policy "businesses_insert_own"
  on public.businesses for insert
  with check (owner_id = auth.uid());

create policy "businesses_update_own"
  on public.businesses for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "businesses_delete_own"
  on public.businesses for delete
  using (owner_id = auth.uid());

create policy "platform_connections_own"
  on public.platform_connections for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = platform_connections.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = platform_connections.business_id and b.owner_id = auth.uid()
    )
  );

create policy "reviews_own"
  on public.reviews for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = reviews.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = reviews.business_id and b.owner_id = auth.uid()
    )
  );

create policy "review_analysis_own"
  on public.review_analysis for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = review_analysis.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = review_analysis.business_id and b.owner_id = auth.uid()
    )
  );

create policy "web_summaries_own"
  on public.web_summaries for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = web_summaries.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = web_summaries.business_id and b.owner_id = auth.uid()
    )
  );

create policy "insights_own"
  on public.insights for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = insights.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = insights.business_id and b.owner_id = auth.uid()
    )
  );

create policy "content_drafts_own"
  on public.content_drafts for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = content_drafts.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = content_drafts.business_id and b.owner_id = auth.uid()
    )
  );

create policy "exports_own"
  on public.exports for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = exports.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = exports.business_id and b.owner_id = auth.uid()
    )
  );

create policy "notifications_own"
  on public.notifications for all
  using (
    exists (
      select 1 from public.businesses b
      where b.id = notifications.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = notifications.business_id and b.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Storage bucket: brand-logos (public read, owner-scoped writes)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('brand-logos', 'brand-logos', true)
on conflict (id) do nothing;

create policy "brand_logos_public_read"
  on storage.objects for select
  using (bucket_id = 'brand-logos');

create policy "brand_logos_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'brand-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "brand_logos_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'brand-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'brand-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "brand_logos_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'brand-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- RPC: get_business_pulse (SECURITY INVOKER — RLS enforced)
-- Deterministic Layer 1 metrics matching src/types/sayso.ts BusinessPulse
-- ---------------------------------------------------------------------------
create or replace function public.get_business_pulse(p_business_id uuid)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_threshold constant int := 10;
  v_total int := 0;
  v_analyzed int := 0;
  v_avg_rating numeric(4,1) := 0;
  v_recent_avg numeric;
  v_prior_avg numeric;
  v_recent_count int := 0;
  v_prior_count int := 0;
  v_rating_delta numeric;
  v_count_delta_pct numeric;
  v_positive int := 0;
  v_neutral int := 0;
  v_mixed int := 0;
  v_negative int := 0;
  v_positive_pct numeric := 0;
  v_needs_fix_pct numeric := 0;
  v_themes jsonb := '[]'::jsonb;
  v_highlight_id uuid;
begin
  -- Verify business exists and is visible under caller RLS
  if not exists (
    select 1 from public.businesses where id = p_business_id
  ) then
    raise exception 'Business not found or access denied'
      using errcode = 'P0002';
  end if;

  -- Aggregate Layer 1 reviews
  select
    count(*)::int,
    coalesce(round(avg(r.rating)::numeric, 1), 0),
    avg(r.rating) filter (where r.published_at >= now() - interval '30 days'),
    avg(r.rating) filter (
      where r.published_at >= now() - interval '60 days'
        and r.published_at < now() - interval '30 days'
    ),
    count(*) filter (where r.published_at >= now() - interval '30 days')::int,
    count(*) filter (
      where r.published_at >= now() - interval '60 days'
        and r.published_at < now() - interval '30 days'
    )::int
  into
    v_total,
    v_avg_rating,
    v_recent_avg,
    v_prior_avg,
    v_recent_count,
    v_prior_count
  from public.reviews r
  where r.business_id = p_business_id;

  if v_recent_avg is not null and v_prior_avg is not null then
    v_rating_delta := round((v_recent_avg - v_prior_avg)::numeric, 1);
  else
    v_rating_delta := null;
  end if;

  if v_prior_count > 0 then
    v_count_delta_pct := round(
      ((v_recent_count - v_prior_count)::numeric / v_prior_count::numeric) * 100,
      1
    );
  else
    v_count_delta_pct := null;
  end if;

  -- Aggregate Layer 1 sentiment counts
  select
    count(*)::int,
    count(*) filter (where ra.sentiment = 'positive')::int,
    count(*) filter (where ra.sentiment = 'neutral')::int,
    count(*) filter (where ra.sentiment = 'mixed')::int,
    count(*) filter (where ra.sentiment = 'negative')::int
  into
    v_analyzed,
    v_positive,
    v_neutral,
    v_mixed,
    v_negative
  from public.review_analysis ra
  where ra.business_id = p_business_id;

  if v_analyzed > 0 then
    v_positive_pct := round((v_positive::numeric / v_analyzed::numeric) * 100, 1);
    v_needs_fix_pct := round((v_negative::numeric / v_analyzed::numeric) * 100, 1);
  end if;

  -- Top 6 themes from review_analysis.aspects (suppressed below low-volume threshold)
  if v_total >= v_threshold and v_analyzed > 0 then
    with raw_aspects as (
      select
        ra.review_id,
        trim(both '_' from regexp_replace(lower(coalesce(a->>'topic', '')), '[^a-z0-9]+', '_', 'g')) as topic,
        lower(coalesce(a->>'sentiment', 'neutral')) as sentiment
      from public.review_analysis ra
      cross join lateral jsonb_array_elements(
        case
          when jsonb_typeof(ra.aspects) = 'array' then ra.aspects
          else '[]'::jsonb
        end
      ) as a
      where ra.business_id = p_business_id
    ),
    grouped as (
      select
        topic,
        initcap(replace(topic, '_', ' ')) as label,
        count(distinct review_id)::int as review_count,
        count(*) filter (where sentiment = 'positive')::int as pos_cnt,
        count(*) filter (where sentiment = 'negative')::int as neg_cnt,
        count(*)::int as total_mentions,
        (array_agg(distinct review_id order by review_id))[1:5] as supporting_ids
      from raw_aspects
      where topic <> ''
      group by topic
      order by review_count desc, topic asc
      limit 6
    )
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'topic', g.topic,
          'label', g.label,
          'count', g.review_count,
          'share_pct', round((g.review_count::numeric / greatest(v_analyzed, 1)::numeric) * 100, 1),
          'sentiment', case
            when g.pos_cnt >= g.total_mentions * 0.7 then 'positive'
            when g.neg_cnt >= g.total_mentions * 0.7 then 'negative'
            else 'mixed'
          end,
          'supporting_review_ids', to_jsonb(g.supporting_ids)
        )
        order by g.review_count desc, g.topic asc
      ),
      '[]'::jsonb
    )
    into v_themes
    from grouped g;
  end if;

  -- Best highlight review: 5-star with length 28..220, else best >=4 star
  select r.id
  into v_highlight_id
  from public.reviews r
  left join public.review_analysis ra on ra.review_id = r.id
  where r.business_id = p_business_id
    and r.rating >= 4
    and char_length(trim(r.text)) > 0
  order by
    case
      when r.rating = 5 and char_length(trim(r.text)) between 28 and 220 then 0
      when r.rating = 5 then 1
      else 2
    end asc,
    case when ra.sentiment = 'positive' then 0 else 1 end asc,
    abs(char_length(trim(r.text)) - 110) asc,
    r.published_at desc nulls last
  limit 1;

  return jsonb_build_object(
    'business_id', p_business_id,
    'total_reviews', v_total,
    'analyzed_reviews', v_analyzed,
    'average_rating', v_avg_rating,
    'rating_delta', v_rating_delta,
    'review_count_delta_pct', v_count_delta_pct,
    'positive_count', v_positive,
    'neutral_count', v_neutral,
    'mixed_count', v_mixed,
    'negative_count', v_negative,
    'positive_pct', v_positive_pct,
    'needs_fix_pct', v_needs_fix_pct,
    'is_low_volume', v_total < v_threshold,
    'low_volume_threshold', v_threshold,
    'themes', v_themes,
    'highlight_review_id', v_highlight_id,
    'computed_at', now()
  );
end;
$$;

grant execute on function public.get_business_pulse(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: delete_business_and_data (SECURITY INVOKER — owner check + cascade)
-- ---------------------------------------------------------------------------
create or replace function public.delete_business_and_data(p_business_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_deleted uuid;
begin
  delete from public.businesses
  where id = p_business_id
    and owner_id = auth.uid()
  returning id into v_deleted;

  if v_deleted is null then
    raise exception 'Business not found or access denied'
      using errcode = 'P0002';
  end if;
end;
$$;

grant execute on function public.delete_business_and_data(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: increment_quota (service_role only)
-- ---------------------------------------------------------------------------
create or replace function public.increment_quota(
  p_provider text,
  p_period_key text,
  p_units int,
  p_monthly_limit int
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used int;
begin
  insert into public.quota_ledger (provider, period_key, units_used, monthly_limit)
  values (p_provider, p_period_key, greatest(p_units, 0), greatest(p_monthly_limit, 0))
  on conflict (provider, period_key)
  do update set
    units_used = public.quota_ledger.units_used + greatest(excluded.units_used, 0),
    monthly_limit = greatest(excluded.monthly_limit, public.quota_ledger.monthly_limit),
    updated_at = now()
  returning units_used into v_used;

  return v_used;
end;
$$;

revoke all on function public.increment_quota(text, text, int, int) from public, anon, authenticated;
grant execute on function public.increment_quota(text, text, int, int) to service_role;
