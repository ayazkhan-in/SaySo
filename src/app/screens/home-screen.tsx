import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeftRight,
  Clock,
  Coffee,
  Croissant,
  ExternalLink,
  Flag,
  Globe,
  MessageSquareText,
  MinusCircle,
  RefreshCw,
  Share,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  ThumbsUp,
  X,
} from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
import {
  formatDisplayAuthor,
  formatRelativeTime,
  sanitizeQuoteForExport,
} from "@/lib/privacy";
import { navigate } from "@/lib/router";
import { cn } from "@/lib/utils";
import type { ThemeSummary } from "@/types/sayso";

function getThemeIcon(theme: ThemeSummary): ReactNode {
  const key = `${theme.topic} ${theme.label}`.toLowerCase();
  if (key.includes("croissant") || key.includes("pastry") || key.includes("bun") || key.includes("bread") || key.includes("bakery")) {
    return <Croissant className="h-4 w-4" />;
  }
  if (key.includes("coffee") || key.includes("latte") || key.includes("espresso") || key.includes("tea")) {
    return <Coffee className="h-4 w-4" />;
  }
  if (key.includes("line") || key.includes("wait") || key.includes("queue") || key.includes("time") || key.includes("slow")) {
    return <Clock className="h-4 w-4" />;
  }
  if (theme.sentiment === "negative") {
    return <AlertCircle className="h-4 w-4" />;
  }
  if (theme.sentiment === "mixed") {
    return <MinusCircle className="h-4 w-4" />;
  }
  return <Smile className="h-4 w-4" />;
}

function SaySoCircleMark() {
  return (
    <div
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-[0_6px_16px_-6px_rgba(217,38,50,0.55)]"
      style={{
        background: "linear-gradient(180deg, #ea3541 0%, #d92632 58%, #b81d27 100%)",
      }}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path
          d="M5 6.5A3.5 3.5 0 0 1 8.5 3h7A3.5 3.5 0 0 1 19 6.5v6A3.5 3.5 0 0 1 15.5 16H11l-3.8 3.2c-.5.4-1.2.05-1.2-.6V16A3.5 3.5 0 0 1 5 12.5v-6Z"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M12 6.8v5.4M9.3 9.5h5.4"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

interface RingProps {
  pct: number;
  label: string;
  size?: number;
}

function ProgressRing({ pct, label, size = 56 }: RingProps) {
  const stroke = 6.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, pct));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(17,17,19,0.08)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#D92632"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="tabular absolute text-[12px] font-bold tracking-[-0.02em] text-ink">
        {label}
      </span>
    </div>
  );
}

export function HomeScreen() {
  const {
    backend,
    business,
    pulse,
    reviews,
    webSummary,
    loadingData,
    syncing,
    analyzingWeb,
    syncNow,
    refreshWebSummary,
    toggleDemoLowVolume,
    openCreateWithReview,
  } = useSaySoApp();

  const [webSheetOpen, setWebSheetOpen] = useState(false);

  const highlightReview = useMemo(() => {
    if (!reviews.length) return null;
    if (pulse?.highlight_review_id) {
      const matched = reviews.find((r) => r.id === pulse.highlight_review_id);
      if (matched) return matched;
    }
    return (
      reviews.find((r) => r.rating === 5 && r.text.trim().length > 0) ??
      reviews.find((r) => r.rating >= 4 && r.text.trim().length > 0) ??
      reviews[0] ??
      null
    );
  }, [pulse?.highlight_review_id, reviews]);

  const maxThemeShare = useMemo(() => {
    if (!pulse?.themes.length) return 35;
    return Math.max(...pulse.themes.map((t) => t.share_pct), 25);
  }, [pulse?.themes]);

  const webSourcesLabel = useMemo(() => {
    if (!webSummary || webSummary.snippets.length === 0) return "";
    const unique = Array.from(
      new Set(webSummary.snippets.map((s) => s.source.trim()).filter(Boolean)),
    ).slice(0, 3);
    const count = webSummary.snippets.length;
    const noun = count === 1 ? "snippet" : "snippets";
    return unique.length > 0 ? `${unique.join(" · ")} (${count} ${noun})` : `${count} ${noun}`;
  }, [webSummary]);

  if (!business || !pulse) {
    return (
      <div className="mx-auto flex w-full flex-col gap-4 px-4 pt-4 pb-8 md:px-6 lg:px-8 lg:pt-6">
        <div className="glass h-16 animate-pulse rounded-[24px]" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <div className="glass h-28 animate-pulse rounded-[24px]" />
          <div className="glass h-28 animate-pulse rounded-[24px]" />
          <div className="glass hidden h-28 animate-pulse rounded-[24px] lg:block" />
          <div className="glass hidden h-28 animate-pulse rounded-[24px] lg:block" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="glass h-64 animate-pulse rounded-[28px] lg:col-span-7" />
          <div className="glass h-64 animate-pulse rounded-[28px] lg:col-span-5" />
        </div>
        {!loadingData && (
          <div className="glass rounded-[28px] p-5 text-center">
            <p className="text-[15px] font-semibold text-ink">No shop connected yet</p>
            <button
              type="button"
              onClick={() => navigate("/app/onboarding")}
              className="btn-bevel-primary mt-3 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-5 text-[14px] font-semibold"
            >
              Find my Google listing
            </button>
          </div>
        )}
      </div>
    );
  }

  const isClinicScrubbed = business.category === "clinic" && business.auto_scrub_clinic_details;
  const sanitizedHighlight = highlightReview
    ? sanitizeQuoteForExport(
        highlightReview.text,
        business.category,
        business.auto_scrub_clinic_details,
      )
    : null;
  const highlightAuthor = highlightReview
    ? formatDisplayAuthor(highlightReview.author_name, business.first_name_initial_only)
    : "";

  const unlockPct =
    pulse.low_volume_threshold > 0
      ? Math.round((pulse.total_reviews / pulse.low_volume_threshold) * 100)
      : 0;

  return (
    <>
      <div className="mx-auto flex w-full flex-col gap-3.5 px-4 pt-3 pb-6 md:gap-5 md:px-6 md:pt-5 lg:px-8 lg:pt-6 xl:px-10">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-3 py-1">
          <div className="flex min-w-0 items-center gap-3">
            <SaySoCircleMark />
            <div className="min-w-0">
              <h1 className="truncate text-[18px] leading-[1.2] font-bold tracking-[-0.025em] text-ink md:text-[24px] lg:text-[26px]">
                {business.name}
              </h1>
              <p className="truncate text-[12.5px] font-medium text-ink-muted md:text-[13.5px]">
                Synced {formatRelativeTime(business.last_synced_at)} · Google
                {business.address ? (
                  <span className="hidden md:inline"> · {business.address}</span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {backend.mode === "local_demo" ? (
              <button
                type="button"
                onClick={() => void toggleDemoLowVolume()}
                className="glass-pill inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-ink-secondary transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.96] md:min-h-[40px] md:px-4"
                aria-label={
                  pulse.is_low_volume ? "Switch to Bakery demo" : "Switch to Low-volume demo"
                }
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-ink-muted" />
                <span>{pulse.is_low_volume ? "Bakery" : "Low-vol"}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={syncing}
                onClick={() => void syncNow()}
                className="glass-pill inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-ink-secondary transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.96] disabled:opacity-65 md:min-h-[40px] md:px-4"
                aria-label="Sync Google reviews"
              >
                <RefreshCw className={cn("h-3.5 w-3.5 text-brand", syncing && "animate-spin")} />
                <span>{syncing ? "Syncing" : "Sync"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                highlightReview ? openCreateWithReview(highlightReview) : navigate("/app/create")
              }
              className="btn-bevel-primary hidden min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.96] md:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Create Story</span>
            </button>
          </div>
        </header>

        {/* KPI Cards + Main Grid */}
        {pulse.is_low_volume ? (
          <div className="grid grid-cols-1 gap-3.5 md:gap-5 lg:grid-cols-12">
            <div className="grid grid-cols-2 gap-3 md:gap-4 lg:col-span-5">
              <button
                type="button"
                onClick={() => navigate("/app/reviews")}
                className="glass flex cursor-pointer flex-col justify-between gap-2.5 rounded-[24px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] md:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Google Rating</span>
                  <Star className="h-4 w-4 fill-brand text-brand" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="tabular text-[28px] leading-none font-bold tracking-[-0.03em] text-ink md:text-[32px]">
                    {pulse.average_rating > 0 ? `${pulse.average_rating.toFixed(1)} ★` : "—"}
                  </span>
                  <span className="text-[12.5px] font-semibold text-positive-ink">New</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate("/app/reviews")}
                className="glass flex cursor-pointer flex-col justify-between gap-2.5 rounded-[24px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] md:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Total Reviews</span>
                  <MessageSquareText className="h-4 w-4 fill-brand/15 text-brand" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="tabular text-[28px] leading-none font-bold tracking-[-0.03em] text-ink md:text-[32px]">
                    {pulse.total_reviews}
                  </span>
                  <span className="text-[12.5px] font-semibold text-ink-muted">Early</span>
                </div>
              </button>
            </div>

            {/* Low-Volume Unlock Card */}
            <section className="glass flex items-center gap-4 rounded-[28px] p-5 lg:col-span-7 md:gap-5 md:p-6">
              <ProgressRing
                pct={unlockPct}
                label={`${pulse.total_reviews}/${pulse.low_volume_threshold}`}
                size={64}
              />
              <div className="min-w-0">
                <h2 className="text-[16px] leading-[1.25] font-bold tracking-[-0.02em] text-ink md:text-[18px]">
                  Themes unlock at {pulse.low_volume_threshold} reviews
                </h2>
                <p className="mt-1 text-[13px] leading-[1.45] text-ink-muted md:text-[14px]">
                  We wait for {pulse.low_volume_threshold} verified Google reviews before
                  summarizing patterns.
                </p>
              </div>
            </section>

            {/* Highlight Review & Web Card side by side on desktop */}
            <div className="flex flex-col gap-3.5 md:grid md:grid-cols-2 md:gap-5 lg:col-span-12">
              {highlightReview && sanitizedHighlight && (
                <section className="glass flex flex-col justify-between gap-4 rounded-[28px] p-5 md:p-6">
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-center justify-between gap-2">
                      {isClinicScrubbed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-positive-bg px-3 py-1 text-[12px] font-semibold text-positive-ink">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Health details scrubbed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-3 py-1 text-[12px] font-semibold text-brand-ink">
                          <Sparkles className="h-3.5 w-3.5" />
                          Highlight · {highlightReview.rating}★
                        </span>
                      )}
                      <span className="truncate text-[13px] font-medium text-ink-muted">
                        {highlightAuthor}
                      </span>
                    </div>

                    <blockquote className="text-[15.5px] leading-[1.48] font-medium text-ink md:text-[17px]">
                      “{sanitizedHighlight.text}”
                    </blockquote>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCreateWithReview(highlightReview)}
                    className="btn-bevel-primary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97]"
                  >
                    <Share className="h-[17px] w-[17px]" />
                    <span>Create Instagram Story</span>
                  </button>
                </section>
              )}

              {/* Isolated Layer 2: What the Web Says */}
              <button
                type="button"
                onClick={() => setWebSheetOpen(true)}
                className="glass flex w-full cursor-pointer items-center gap-3.5 rounded-[28px] p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] md:p-6"
              >
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-black/[0.045] text-ink-muted">
                  <Globe className={cn("h-5 w-5", analyzingWeb && "animate-pulse text-brand")} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[15.5px] font-bold tracking-[-0.02em] text-ink md:text-[16.5px]">
                      What the Web Says
                    </span>
                    <span className="shrink-0 rounded-full bg-black/[0.055] px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                      Separate
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[12.5px] font-medium text-ink-muted md:text-[13.5px]">
                    {analyzingWeb
                      ? "Scanning Zomato, Tripadvisor & blogs…"
                      : webSourcesLabel
                        ? webSourcesLabel
                        : webSummary?.status === "no_mentions"
                          ? "No significant mentions found"
                          : "Tap to scan Zomato, Tripadvisor & blogs"}
                  </p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-ink-muted" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 4-column KPI strip on desktop */}
            <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => navigate("/app/reviews")}
                className="glass flex cursor-pointer flex-col gap-2.5 rounded-[24px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] md:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Google Rating</span>
                  <Star className="h-4 w-4 fill-brand text-brand" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="tabular text-[28px] leading-none font-bold tracking-[-0.03em] text-ink md:text-[32px]">
                    {pulse.average_rating > 0 ? `${pulse.average_rating.toFixed(1)} ★` : "—"}
                  </span>
                  {pulse.rating_delta !== null && pulse.rating_delta !== 0 && (
                    <span
                      className={cn(
                        "tabular text-[12.5px] font-semibold",
                        pulse.rating_delta > 0 ? "text-positive-ink" : "text-negative-ink",
                      )}
                    >
                      {pulse.rating_delta > 0 ? "↑" : "↓"} {Math.abs(pulse.rating_delta).toFixed(1)}
                    </span>
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate("/app/reviews")}
                className="glass flex cursor-pointer flex-col gap-2.5 rounded-[24px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] md:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Total Reviews</span>
                  <MessageSquareText className="h-4 w-4 fill-brand/15 text-brand" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="tabular text-[28px] leading-none font-bold tracking-[-0.03em] text-ink md:text-[32px]">
                    {pulse.total_reviews}
                  </span>
                  {pulse.review_count_delta_pct !== null && pulse.review_count_delta_pct !== 0 && (
                    <span
                      className={cn(
                        "tabular text-[12.5px] font-semibold",
                        pulse.review_count_delta_pct > 0 ? "text-positive-ink" : "text-negative-ink",
                      )}
                    >
                      {pulse.review_count_delta_pct > 0 ? "↑" : "↓"}{" "}
                      {Math.abs(pulse.review_count_delta_pct)}%
                    </span>
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate("/app/reviews")}
                className="glass flex cursor-pointer flex-col gap-2.5 rounded-[24px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] md:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Positive</span>
                  <ThumbsUp className="h-4 w-4 fill-positive text-positive" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="tabular text-[28px] leading-none font-bold tracking-[-0.03em] text-ink md:text-[32px]">
                    {pulse.positive_pct}%
                  </span>
                  <span className="tabular text-[13px] font-semibold text-positive-ink">
                    {pulse.positive_count}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate("/app/reviews")}
                className="glass flex cursor-pointer flex-col gap-2.5 rounded-[24px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] md:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Needs Fix</span>
                  <Flag className="h-4 w-4 fill-negative text-negative" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="tabular text-[28px] leading-none font-bold tracking-[-0.03em] text-ink md:text-[32px]">
                    {pulse.needs_fix_pct}%
                  </span>
                  <span className="tabular text-[13px] font-semibold text-negative-ink">
                    {pulse.negative_count}
                  </span>
                </div>
              </button>
            </div>

            {/* Asymmetric 12-col Dashboard Body */}
            <div className="grid grid-cols-1 gap-3.5 md:gap-5 lg:grid-cols-12 lg:items-start">
              {/* Left: Themes Card */}
              <section className="glass flex flex-col gap-4 rounded-[28px] p-5 md:p-6 lg:col-span-7">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <ProgressRing
                      pct={pulse.positive_pct}
                      label={`${pulse.positive_pct}%`}
                      size={58}
                    />
                    <div className="min-w-0">
                      <h2 className="text-[18px] leading-[1.2] font-bold tracking-[-0.025em] text-ink md:text-[20px]">
                        Themes
                      </h2>
                      <p className="truncate text-[12.5px] font-medium text-ink-muted md:text-[13.5px]">
                        Share of Google Reviews
                      </p>
                    </div>
                  </div>
                  <span className="tabular shrink-0 rounded-full bg-brand-tint px-3 py-1 text-[12px] font-semibold text-brand-ink">
                    {pulse.total_reviews} total
                  </span>
                </div>

                {pulse.themes.length > 0 ? (
                  <div className="flex flex-col gap-4 pt-1">
                    {pulse.themes.slice(0, 6).map((theme) => {
                      const barWidth = Math.min(
                        100,
                        Math.max(
                          8,
                          Math.round((theme.share_pct / Math.max(maxThemeShare * 1.25, 32)) * 100),
                        ),
                      );
                      return (
                        <button
                          key={theme.topic}
                          type="button"
                          onClick={() => navigate("/app/reviews")}
                          className="group flex w-full cursor-pointer flex-col gap-2 text-left"
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={cn(
                                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]",
                                  theme.sentiment === "positive" &&
                                    "bg-positive-bg text-positive-ink",
                                  theme.sentiment === "negative" &&
                                    "bg-negative-bg text-negative-ink",
                                  theme.sentiment === "mixed" && "bg-mixed-bg text-mixed-ink",
                                )}
                              >
                                {getThemeIcon(theme)}
                              </span>
                              <span className="truncate text-[14px] font-semibold text-ink transition-colors group-hover:text-brand md:text-[15px]">
                                {theme.label}
                              </span>
                            </div>
                            <span className="tabular shrink-0 text-[13.5px] font-bold text-ink md:text-[14.5px]">
                              {theme.share_pct}%
                            </span>
                          </div>
                          <div className="h-[8px] w-full overflow-hidden rounded-full bg-black/[0.055]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${barWidth}%` }}
                              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                              className="h-full rounded-full"
                              style={{
                                background: "linear-gradient(90deg, #ea3541 0%, #d92632 100%)",
                              }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[13.5px] text-ink-muted">
                    Themes are updating from your latest Google reviews.
                  </p>
                )}
              </section>

              {/* Right Column: Highlight Review + Isolated Web Summary */}
              <div className="flex flex-col gap-3.5 md:grid md:grid-cols-2 md:gap-5 lg:col-span-5 lg:flex lg:flex-col">
                {highlightReview && sanitizedHighlight && (
                  <section className="glass flex flex-col justify-between gap-4 rounded-[28px] p-5 md:p-6">
                    <div className="flex flex-col gap-3.5">
                      <div className="flex items-center justify-between gap-2">
                        {isClinicScrubbed ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-positive-bg px-3 py-1 text-[12px] font-semibold text-positive-ink">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Health details scrubbed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-3 py-1 text-[12px] font-semibold text-brand-ink">
                            <Sparkles className="h-3.5 w-3.5" />
                            Highlight · {highlightReview.rating}★
                          </span>
                        )}
                        <span className="truncate text-[13px] font-medium text-ink-muted">
                          {highlightAuthor}
                        </span>
                      </div>

                      <blockquote className="text-[15.5px] leading-[1.48] font-medium text-ink md:text-[17px]">
                        “{sanitizedHighlight.text}”
                      </blockquote>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCreateWithReview(highlightReview)}
                      className="btn-bevel-primary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97]"
                    >
                      <Share className="h-[17px] w-[17px]" />
                      <span>Create Instagram Story</span>
                    </button>
                  </section>
                )}

                {/* Isolated Layer 2: What the Web Says */}
                <button
                  type="button"
                  onClick={() => setWebSheetOpen(true)}
                  className="glass flex w-full cursor-pointer items-center gap-3.5 rounded-[28px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] md:p-5"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-black/[0.045] text-ink-muted">
                    <Globe className={cn("h-5 w-5", analyzingWeb && "animate-pulse text-brand")} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[15.5px] font-bold tracking-[-0.02em] text-ink">
                        What the Web Says
                      </span>
                      <span className="shrink-0 rounded-full bg-black/[0.055] px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                        Separate
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12.5px] font-medium text-ink-muted">
                      {analyzingWeb
                        ? "Scanning Zomato, Tripadvisor & blogs…"
                        : webSourcesLabel
                          ? webSourcesLabel
                          : webSummary?.status === "no_mentions"
                            ? "No significant mentions found"
                            : "Tap to scan Zomato, Tripadvisor & blogs"}
                    </p>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-ink-muted" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Sheet / Modal: What the Web Says */}
      <AnimatePresence>
        {webSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.button
              type="button"
              aria-label="Close web summary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setWebSheetOpen(false)}
              className="absolute inset-0 cursor-pointer bg-black/35 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="What the Web Says"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="glass-strong relative z-10 flex max-h-[84vh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[32px] p-5 pb-7 sm:rounded-[32px] sm:p-6"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/[0.12] sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[19px] font-bold tracking-[-0.025em] text-ink">
                      What the Web Says
                    </h2>
                    <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                      Separate
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] font-medium text-ink-muted">
                    Layer 2 web mentions · never mixed with Google ratings or Stories
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWebSheetOpen(false)}
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/[0.055] text-ink-secondary hover:bg-black/[0.1]"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-3 overflow-y-auto pr-0.5">
                <div className="rounded-[18px] border border-black/[0.06] bg-black/[0.03] px-3.5 py-2.5 text-[12.5px] leading-[1.45] text-ink-secondary">
                  Web snippets are displayed separately for context only and are never averaged into
                  your Google rating, Themes, or exported Story cards.
                </div>

                {webSummary?.summary && (
                  <p className="text-[14px] leading-[1.5] text-ink">{webSummary.summary}</p>
                )}

                {webSummary && webSummary.snippets.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {webSummary.snippets.map((snippet, index) => (
                      <a
                        key={`${snippet.url}-${index}`}
                        href={snippet.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex flex-col gap-1.5 rounded-[20px] border border-black/[0.07] bg-white/85 p-3.5 transition-colors hover:bg-white"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-black/[0.055] px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
                            {snippet.source}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover:text-brand" />
                        </div>
                        <p className="text-[14px] font-bold leading-[1.3] text-ink group-hover:text-brand">
                          {snippet.title}
                        </p>
                        <p className="text-[13px] leading-[1.45] text-ink-muted">
                          {snippet.snippet}
                        </p>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[20px] border border-dashed border-black/[0.12] px-4 py-6 text-center">
                    <p className="text-[14px] font-semibold text-ink">
                      {webSummary?.status === "no_mentions"
                        ? "No significant mentions found"
                        : "Ready to scan the web"}
                    </p>
                    <p className="mt-1 text-[12.5px] text-ink-muted">
                      Check Zomato, Tripadvisor, and local food or neighborhood blogs.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={analyzingWeb}
                  onClick={() => void refreshWebSummary()}
                  className="btn-bevel-primary inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-semibold disabled:opacity-65"
                >
                  <RefreshCw className={cn("h-4 w-4", analyzingWeb && "animate-spin")} />
                  <span>{analyzingWeb ? "Refreshing…" : "Refresh web summary"}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
