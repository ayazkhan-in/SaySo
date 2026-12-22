import { motion } from "motion/react";
import {
  Check,
  ChevronRight,
  Clock,
  Coffee,
  Download,
  Dumbbell,
  Flag,
  Home,
  MapPin,
  MessageSquareText,
  Scissors,
  Search,
  Share,
  ShieldCheck,
  ShoppingBag,
  Smile,
  Sparkles,
  Star,
  Store,
  ThumbsUp,
  X,
} from "lucide-react";
import { DEMO_REVIEWS, SAMPLE_LISTINGS, VERTICALS, type VerticalKey } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

const SHOP_ICON: Record<VerticalKey, ReactNode> = {
  cafe: <Coffee className="h-3.5 w-3.5" />,
  salon: <Scissors className="h-3.5 w-3.5" />,
  clinic: <ShieldCheck className="h-3.5 w-3.5" />,
  gym: <Dumbbell className="h-3.5 w-3.5" />,
  retail: <ShoppingBag className="h-3.5 w-3.5" />,
};

function MiniBottomNav({ active }: { active: "home" | "reviews" | "create" | "profile" }) {
  const items = [
    { key: "home", label: "Home", Icon: Home },
    { key: "reviews", label: "Reviews", Icon: MessageSquareText },
    { key: "create", label: "Create", Icon: Sparkles },
    { key: "profile", label: "Profile", Icon: Store },
  ] as const;

  return (
    <div
      aria-hidden="true"
      className="mt-auto grid grid-cols-4 gap-0.5 rounded-full border border-black/[0.06] bg-white/94 p-1 shadow-[0_6px_18px_-10px_rgba(17,17,19,0.14)]"
    >
      {items.map(({ key, label, Icon }) => {
        const isActive = key === active;
        return (
          <span
            key={key}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-full py-1 text-[9px] font-semibold",
              isActive ? "bg-brand-tint text-brand-ink" : "text-ink-muted",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </span>
        );
      })}
    </div>
  );
}

/* ============================================================================
   Screen 01: Onboarding Search
   ============================================================================ */
export function SearchScreen({ verticalKey }: { verticalKey: VerticalKey }) {
  const active = VERTICALS[verticalKey];
  const ordered = [
    ...SAMPLE_LISTINGS.filter((l) => l.vertical === verticalKey),
    ...SAMPLE_LISTINGS.filter((l) => l.vertical !== verticalKey),
  ].slice(0, 3);

  return (
    <div className="flex h-full flex-col gap-3.5 bg-[#f6f6f8] px-3.5 pt-7 pb-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="flex items-center justify-between"
      >
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold tracking-[-0.02em] text-ink">
          <img src="/sayso-logo.svg" alt="" className="h-5 w-6" />
          SaySo
        </span>
        <span className="rounded-full border border-black/[0.07] bg-white px-2.5 py-1 text-[10px] font-semibold text-ink">
          Sign in
        </span>
      </motion.div>

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.06, ease: EASE }}
      >
        <div className="text-[19px] leading-[1.08] font-bold tracking-[-0.03em] text-ink">
          Customer reviews, made shareable.
        </div>
        <p className="mt-1 text-[10.5px] leading-[1.35] text-ink-muted">
          Find your Google listing for instant insights.
        </p>
      </motion.div>

      {/* Animated Highlight Chip */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.38, delay: 0.14, ease: EASE }}
        className="flex items-center justify-between gap-2 rounded-[16px] border border-black/[0.06] bg-white p-2.5 shadow-[0_4px_12px_-6px_rgba(17,17,19,0.08)]"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
            <Star className="h-3.5 w-3.5 fill-brand" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[10.5px] font-bold text-ink">{active.quote.slice(0, 26)}…</div>
            <div className="text-[9px] text-ink-muted">Google Review → Insight</div>
          </div>
        </div>
        <span className="btn-bevel-primary inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full">
          <Sparkles className="h-3 w-3" />
        </span>
      </motion.div>

      {/* Live Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay: 0.2, ease: EASE }}
        className="flex items-center justify-between gap-2 rounded-full border border-brand/30 bg-white px-3 py-2 shadow-[0_0_0_3px_rgba(217,38,50,0.08)]"
      >
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-ink">
          <Search className="h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="truncate">{active.name}</span>
          <motion.span
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
            className="inline-block h-3 w-[1.5px] bg-brand"
          />
        </span>
        <X className="h-3 w-3 shrink-0 text-ink-muted" />
      </motion.div>

      {/* Google Listings Stagger */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.26, ease: EASE }}
        className="overflow-hidden rounded-[18px] border border-black/[0.06] bg-white shadow-[0_6px_16px_-10px_rgba(17,17,19,0.08)]"
      >
        <div className="flex items-center justify-between border-b border-black/[0.05] px-3 py-2 text-[10px]">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <MapPin className="h-3 w-3 text-brand" />
            Google Listings
          </span>
          <span className="text-ink-muted">3 results</span>
        </div>
        {ordered.map((item, idx) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, delay: 0.32 + idx * 0.08, ease: EASE }}
            className={cn(
              "flex items-center justify-between gap-2 px-3 py-2.5",
              idx < ordered.length - 1 && "border-b border-black/[0.05]",
              idx === 0 && "bg-brand-tint/35",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold",
                  idx === 0 ? "bg-brand text-white" : "bg-[#f2f2f7] text-ink-secondary",
                )}
              >
                {item.name.charAt(0)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[11px] font-bold text-ink">{item.name}</div>
                <div className="tabular truncate text-[9px] text-ink-muted">
                  {item.rating} · ({item.count})
                </div>
              </div>
            </div>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

/* ============================================================================
   Screen 02: Home — Pulse & Insights
   ============================================================================ */
export function PulseScreen({ verticalKey }: { verticalKey: VerticalKey }) {
  const data = VERTICALS[verticalKey];

  return (
    <div className="flex h-full flex-col gap-3 bg-[#f6f6f8] px-3 pt-7 pb-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="btn-bevel-primary inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
            <MessageSquareText className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[11.5px] font-bold text-ink">{data.name}</div>
            <div className="truncate text-[9px] text-ink-muted">{data.sub}</div>
          </div>
        </div>
        <span className="rounded-full border border-black/[0.07] bg-white px-2 py-0.5 text-[9px] font-semibold text-ink-muted">
          Live
        </span>
      </div>

      {/* 2x2 Metrics Stagger */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: "Google Rating", value: data.rating, delta: data.ratingDelta, icon: <Star className="h-3 w-3 fill-brand text-brand" />, neg: false },
          { label: "Total Reviews", value: data.count, delta: data.countDelta, icon: <MessageSquareText className="h-3 w-3 text-brand" />, neg: false },
          { label: "Positive", value: data.positiveLabel, delta: data.positiveCount, icon: <ThumbsUp className="h-3 w-3 fill-positive-ink text-positive-ink" />, neg: false },
          { label: "Needs Fix", value: data.fix, delta: data.fixCount, icon: <Flag className="h-3 w-3 fill-negative text-negative" />, neg: true },
        ].map((m, idx) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.3, delay: idx * 0.06, ease: EASE }}
            className="rounded-[14px] border border-black/[0.06] bg-white p-2.5 shadow-[0_3px_10px_-6px_rgba(17,17,19,0.06)]"
          >
            <div className="flex items-center justify-between text-[9px] font-semibold text-ink-muted">
              <span>{m.label}</span>
              {m.icon}
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="tabular text-[16px] leading-none font-bold text-ink">{m.value}</span>
              <span className={cn("tabular text-[9px] font-semibold", m.neg ? "text-negative" : "text-positive-ink")}>
                {m.delta}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Animated Sentiment Donut + Theme Bars */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.2, ease: EASE }}
        className="rounded-[16px] border border-black/[0.06] bg-white p-2.5 shadow-[0_4px_12px_-6px_rgba(17,17,19,0.06)]"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 42 42" className="h-9 w-9 shrink-0" aria-hidden="true">
              <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#F2F2F7" strokeWidth="5.2" />
              <motion.circle
                cx="21"
                cy="21"
                r="15.915"
                fill="transparent"
                stroke="#D92632"
                strokeWidth="5.2"
                strokeDashoffset="25"
                strokeLinecap="round"
                initial={{ strokeDasharray: "0 100" }}
                animate={{ strokeDasharray: `${data.positive} ${100 - data.positive}` }}
                transition={{ duration: 0.85, delay: 0.25, ease: EASE }}
              />
              <text x="21" y="24" textAnchor="middle" fill="#111113" fontSize="9.5" fontWeight="700">
                {data.donutLabel}
              </text>
            </svg>
            <div>
              <div className="text-[11.5px] font-bold text-ink">Themes</div>
              <div className="text-[8.5px] text-ink-muted">Share of reviews</div>
            </div>
          </div>
          <span className="tabular rounded-full bg-brand-tint px-2 py-0.5 text-[8.5px] font-semibold text-brand-ink">
            {data.totalChip}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {data.themes.slice(0, 3).map((t, idx) => (
            <div key={t.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[9.5px]">
                <span className="flex items-center gap-1.5 font-medium text-ink">
                  <span
                    className={cn(
                      "inline-flex h-4 w-4 items-center justify-center rounded-[5px]",
                      t.tone === "negative" ? "bg-negative-bg text-negative-ink" : "bg-positive-bg text-positive-ink",
                    )}
                  >
                    {t.tone === "negative" ? <Clock className="h-2.5 w-2.5" /> : idx === 1 ? <Smile className="h-2.5 w-2.5" /> : <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span className="truncate">{t.label}</span>
                </span>
                <span className="tabular font-semibold text-ink">{t.pct}</span>
              </div>
              <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#f2f2f7]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: t.width }}
                  transition={{ duration: 0.7, delay: 0.3 + idx * 0.1, ease: EASE }}
                  className="h-full rounded-full bg-brand"
                />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Highlight Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.36, ease: EASE }}
        className="rounded-[16px] border border-black/[0.06] bg-white p-2.5 shadow-[0_4px_12px_-6px_rgba(17,17,19,0.06)]"
      >
        <div className="flex items-center justify-between text-[9px]">
          <span className="rounded-full bg-brand-tint px-2 py-0.5 font-semibold text-brand-ink">
            {data.highlightChip}
          </span>
          <span className="text-ink-muted">{data.author}</span>
        </div>
        <p className="mt-1.5 line-clamp-2 text-[10px] leading-[1.35] font-medium text-ink">
          {data.quote}
        </p>
      </motion.div>

      <MiniBottomNav active="home" />
    </div>
  );
}

/* ============================================================================
   Screen 03: Reviews — Feed & Filter Chips
   ============================================================================ */
export function ReviewsScreen({ verticalKey }: { verticalKey: VerticalKey }) {
  const data = VERTICALS[verticalKey];

  return (
    <div className="flex h-full flex-col gap-3 bg-[#f6f6f8] px-3 pt-7 pb-3.5">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[9px] bg-brand-tint text-brand-ink">
            <MessageSquareText className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="text-[13px] font-bold text-ink">Reviews</div>
            <div className="tabular text-[8.5px] text-ink-muted">{data.count} verified on Google</div>
          </div>
        </div>
        <span className="tabular rounded-full bg-brand-tint px-2 py-0.5 text-[9.5px] font-semibold text-brand-ink">
          {data.rating}
        </span>
      </div>

      {/* Filter Chips with Animated Active Highlight */}
      <div className="flex gap-1.5">
        {["All", "Loved", "Mixed", "Fix"].map((chip, idx) => (
          <motion.span
            key={chip}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.05, ease: EASE }}
            className={cn(
              "rounded-full px-2.5 py-1 text-[9.5px] font-semibold",
              idx === 0 ? "btn-bevel-primary" : "border border-black/[0.06] bg-white text-ink-secondary",
            )}
          >
            {chip}
          </motion.span>
        ))}
      </div>

      {/* Staggered Review Cards */}
      <div className="flex flex-col gap-2">
        {DEMO_REVIEWS.map((rev, idx) => (
          <motion.div
            key={rev.id}
            initial={{ opacity: 0, x: 14, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.34, delay: 0.14 + idx * 0.1, ease: EASE }}
            className="flex flex-col gap-1.5 rounded-[16px] border border-black/[0.06] bg-white p-3 shadow-[0_4px_12px_-6px_rgba(17,17,19,0.06)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10.5px] font-semibold text-ink">
                <span
                  className={cn(
                    "inline-flex h-5 w-5 items-center justify-center rounded-full text-[8.5px] font-bold",
                    rev.avatarTone === "amber" ? "bg-mixed-bg text-mixed-ink" : "bg-brand-tint text-brand-ink",
                  )}
                >
                  {rev.initials}
                </span>
                {rev.author} · {rev.rating}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[8.5px] font-semibold whitespace-nowrap",
                  rev.sentiment === "loved" && "bg-positive-bg text-positive-ink",
                  rev.sentiment === "mixed" && "bg-mixed-bg text-mixed-ink",
                  rev.sentiment === "fix" && "bg-negative-bg text-negative-ink",
                )}
              >
                {rev.badge}
              </span>
            </div>
            <p className="text-[10px] leading-[1.38] text-ink-secondary">{rev.quote}</p>
          </motion.div>
        ))}
      </div>

      <MiniBottomNav active="reviews" />
    </div>
  );
}

/* ============================================================================
   Screen 04: Story Studio
   ============================================================================ */
export function StudioScreen({ verticalKey }: { verticalKey: VerticalKey }) {
  const data = VERTICALS[verticalKey];

  return (
    <div className="flex h-full flex-col gap-3 bg-[#f6f6f8] px-3 pt-7 pb-3.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-[8px] bg-brand-tint text-brand-ink">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          Story Studio
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-positive-bg px-2 py-0.5 text-[8.5px] font-semibold text-positive-ink">
          <ShieldCheck className="h-2.5 w-2.5" />
          Privacy safe
        </span>
      </div>

      {/* Ratio Pill */}
      <div className="grid grid-cols-3 gap-0.5 rounded-full border border-black/[0.06] bg-[#ebecf1] p-0.5 text-[9.5px] font-semibold">
        <span className="rounded-full bg-white py-1 text-center text-ink shadow-xs">9:16</span>
        <span className="py-1 text-center text-ink-muted">4:5</span>
        <span className="py-1 text-center text-ink-muted">1:1</span>
      </div>

      {/* Animated Floating Story Card */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22, delay: 0.1 }}
        className="flex flex-1 flex-col justify-between rounded-[20px] border border-black/[0.07] bg-white p-4 shadow-[0_18px_36px_-14px_rgba(17,17,19,0.16)]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold text-ink">
            <span className="btn-bevel-primary inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px]">
              {SHOP_ICON[verticalKey]}
            </span>
            <span className="truncate">{data.name}</span>
          </span>
          <span className="shrink-0 rounded-full bg-brand-tint px-2 py-0.5 text-[8px] font-semibold text-brand-ink">
            Of the Day
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.25, ease: EASE }}
          className="my-2 flex flex-col gap-1.5"
        >
          <span className="text-[11px] tracking-[1px] text-brand">★★★★★</span>
          <p className="text-[12.5px] leading-[1.28] font-bold tracking-[-0.02em] text-ink">
            {data.stories.day.quote}
          </p>
          <span className="text-[9.5px] text-ink-muted">{data.stories.day.author}</span>
        </motion.div>

        <div className="flex items-center justify-between border-t border-black/[0.07] pt-2 text-[8px] text-ink-muted">
          <span>Made with SaySo</span>
          <span>Google Review</span>
        </div>
      </motion.div>

      {/* Template Pills */}
      <div className="flex flex-wrap gap-1">
        {["Of the Day", "Dark Recap", "Milestone"].map((t, i) => (
          <motion.span
            key={t}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, delay: 0.3 + i * 0.06, ease: EASE }}
            className={cn(
              "rounded-full px-2.5 py-1 text-[8.5px] font-semibold",
              i === 0 ? "btn-bevel-primary" : "border border-black/[0.06] bg-white text-ink",
            )}
          >
            {t}
          </motion.span>
        ))}
      </div>

      {/* Export Row */}
      <div className="grid grid-cols-2 gap-1.5">
        <span className="inline-flex items-center justify-center gap-1 rounded-full border border-black/[0.07] bg-white py-2 text-[9.5px] font-semibold text-ink">
          <Download className="h-3 w-3" />
          Save PNG
        </span>
        <span className="btn-bevel-primary inline-flex items-center justify-center gap-1 rounded-full py-2 text-[9.5px] font-semibold">
          <Share className="h-3 w-3" />
          Share
        </span>
      </div>

      <MiniBottomNav active="create" />
    </div>
  );
}
