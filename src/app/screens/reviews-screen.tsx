import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Contrast,
  ExternalLink,
  Flag,
  MessageSquareText,
  MinusCircle,
  Search,
  Share,
  ShieldCheck,
  ThumbsUp,
  X,
} from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
import {
  formatDisplayAuthor,
  formatRelativeTime,
  getAuthorInitials,
  sanitizeQuoteForExport,
  verifyVerbatimQuotes,
} from "@/lib/privacy";
import { cn } from "@/lib/utils";
import type { ReviewRecord, SentimentLabel } from "@/types/sayso";

type SentimentFilter = "all" | "loved" | "mixed" | "fix";
type RatingFilter = "all" | "5" | "4" | "low";

const SENTIMENT_TABS: { key: SentimentFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "loved", label: "Loved" },
  { key: "mixed", label: "Mixed" },
  { key: "fix", label: "Fix" },
];

const RATING_CHIPS: { key: RatingFilter; label: string }[] = [
  { key: "all", label: "All ratings" },
  { key: "5", label: "5★" },
  { key: "4", label: "4★" },
  { key: "low", label: "≤3★" },
];

function getEffectiveSentiment(review: ReviewRecord): SentimentLabel {
  if (review.analysis?.sentiment) return review.analysis.sentiment;
  if (review.rating >= 4) return "positive";
  if (review.rating === 3) return "mixed";
  return "negative";
}

function SentimentBadge({ sentiment }: { sentiment: SentimentLabel }) {
  if (sentiment === "positive") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-positive-bg px-2.5 py-1 text-[11.5px] font-semibold text-positive-ink">
        <ThumbsUp className="h-3 w-3 fill-current" />
        Positive
      </span>
    );
  }
  if (sentiment === "mixed") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-mixed-bg px-2.5 py-1 text-[11.5px] font-semibold text-mixed-ink">
        <Contrast className="h-3 w-3" />
        Mixed
      </span>
    );
  }
  if (sentiment === "neutral") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-ink-secondary">
        <MinusCircle className="h-3 w-3" />
        Neutral
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-negative-bg px-2.5 py-1 text-[11.5px] font-semibold text-negative-ink">
      <Flag className="h-3 w-3 fill-current" />
      Needs attention
    </span>
  );
}

export function ReviewsScreen() {
  const { business, pulse, reviews, loadingData, openCreateWithReview } = useSaySoApp();

  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>("all");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ReviewRecord | null>(null);

  const filteredReviews = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...reviews].sort((a, b) => {
      const ta = a.published_at ? new Date(a.published_at).getTime() : 0;
      const tb = b.published_at ? new Date(b.published_at).getTime() : 0;
      return tb - ta;
    });

    return sorted.filter((review) => {
      const s = getEffectiveSentiment(review);
      if (sentimentFilter === "loved" && s !== "positive") return false;
      if (sentimentFilter === "mixed" && s !== "mixed" && s !== "neutral") return false;
      if (sentimentFilter === "fix" && s !== "negative") return false;

      if (ratingFilter === "5" && review.rating !== 5) return false;
      if (ratingFilter === "4" && review.rating !== 4) return false;
      if (ratingFilter === "low" && review.rating > 3) return false;

      if (q) {
        const aspectText = review.analysis?.aspects.map((a) => a.topic).join(" ") ?? "";
        const haystack = `${review.author_name} ${review.text} ${aspectText}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [query, ratingFilter, reviews, sentimentFilter]);

  const hasActiveFilters =
    sentimentFilter !== "all" || ratingFilter !== "all" || query.trim().length > 0;

  const clearFilters = () => {
    setSentimentFilter("all");
    setRatingFilter("all");
    setQuery("");
  };

  const totalCount = pulse?.total_reviews ?? reviews.length;
  const avgRating = pulse?.average_rating ?? 0;

  const selectedScrub = useMemo(() => {
    if (!selected || !business) return null;
    return sanitizeQuoteForExport(
      selected.text,
      business.category,
      business.auto_scrub_clinic_details,
    );
  }, [business, selected]);

  const verifiedQuotes = useMemo(() => {
    if (!selected?.analysis?.verbatim_quotes.length) return [];
    return verifyVerbatimQuotes(selected.text, selected.analysis.verbatim_quotes);
  }, [selected]);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3.5 px-4 pt-3 pb-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 py-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-brand-tint text-brand">
              <MessageSquareText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="text-[22px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
                Reviews
              </h1>
              <p className="truncate text-[12.5px] font-medium text-ink-muted">
                {totalCount} verified on Google
              </p>
            </div>
          </div>

          <span className="tabular shrink-0 rounded-full bg-brand-tint px-3 py-1.5 text-[13px] font-semibold text-brand-ink">
            {avgRating > 0 ? `${avgRating.toFixed(1)} ★` : "—"}
          </span>
        </header>

        {/* Sentiment Filter Pills */}
        <div role="tablist" aria-label="Filter reviews by sentiment" className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          {SENTIMENT_TABS.map((tab) => {
            const active = sentimentFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSentimentFilter(tab.key)}
                className={cn(
                  "min-h-[40px] shrink-0 cursor-pointer rounded-full px-4 text-[13.5px] font-semibold whitespace-nowrap transition-transform duration-150 active:scale-[0.96]",
                  active ? "btn-bevel-primary" : "glass-pill text-ink hover:bg-white",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search + Rating Chips */}
        <div className="flex flex-col gap-2">
          <div className="glass-pill flex min-h-[42px] items-center gap-2 rounded-full px-3.5">
            <Search className="h-4 w-4 shrink-0 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reviews or topics..."
              className="w-full bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/[0.06] text-ink-muted hover:bg-black/[0.1]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {RATING_CHIPS.map((chip) => {
              const active = ratingFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setRatingFilter(chip.key)}
                  className={cn(
                    "min-h-[30px] shrink-0 cursor-pointer rounded-full px-3 text-[12px] font-semibold whitespace-nowrap transition-colors",
                    active
                      ? "bg-ink text-white"
                      : "border border-black/[0.08] bg-white/75 text-ink-secondary hover:bg-white",
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Review Feed */}
        {loadingData && reviews.length === 0 ? (
          <div className="flex flex-col gap-3">
            <div className="glass h-28 animate-pulse rounded-[24px]" />
            <div className="glass h-28 animate-pulse rounded-[24px]" />
            <div className="glass h-28 animate-pulse rounded-[24px]" />
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="glass flex flex-col items-center gap-2.5 rounded-[28px] px-5 py-9 text-center">
            <p className="text-[15px] font-bold text-ink">No reviews match your filters</p>
            <p className="text-[13px] text-ink-muted">
              Try a broader search term or switch back to all reviews.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-bevel-glass mt-1 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full px-4 text-[13.5px] font-semibold"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredReviews.map((review) => {
              const sentiment = getEffectiveSentiment(review);
              const displayAuthor = formatDisplayAuthor(
                review.author_name,
                business?.first_name_initial_only ?? true,
              );
              const initials = getAuthorInitials(review.author_name);
              const aspectChips = review.analysis?.aspects.slice(0, 3) ?? [];
              const avatarWarm = sentiment === "mixed" || sentiment === "neutral";

              return (
                <button
                  key={review.id}
                  type="button"
                  onClick={() => setSelected(review)}
                  className="glass flex w-full cursor-pointer flex-col gap-3 rounded-[24px] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985]"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold",
                          avatarWarm
                            ? "bg-mixed-bg text-mixed-ink"
                            : "bg-brand-tint text-brand-ink",
                        )}
                      >
                        {initials}
                      </span>
                      <span className="truncate text-[15px] font-bold tracking-[-0.015em] text-ink">
                        {displayAuthor} · {review.rating}★
                      </span>
                    </div>
                    <SentimentBadge sentiment={sentiment} />
                  </div>

                  <p className="text-[14.5px] leading-[1.45] font-medium text-ink-secondary">
                    “{review.text.trim().replace(/^["“]|["”]$/g, "")}”
                  </p>

                  {aspectChips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {aspectChips.map((aspect, idx) => (
                        <span
                          key={`${aspect.topic}-${idx}`}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            aspect.sentiment === "positive" && "bg-positive-bg/70 text-positive-ink",
                            aspect.sentiment === "negative" && "bg-negative-bg/70 text-negative-ink",
                            (aspect.sentiment === "mixed" || aspect.sentiment === "neutral") &&
                              "bg-black/[0.055] text-ink-muted",
                          )}
                        >
                          {aspect.topic}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Glass Bottom Sheet Detail Drawer */}
      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.button
              type="button"
              aria-label="Close review details"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setSelected(null)}
              className="absolute inset-0 cursor-pointer bg-black/35 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Review details"
              initial={{ y: "100%", opacity: 0.92 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.92 }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="glass-strong relative z-10 flex max-h-[86vh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[32px] p-5 pb-7 sm:rounded-[32px]"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/[0.12] sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
                      getEffectiveSentiment(selected) === "mixed" ||
                        getEffectiveSentiment(selected) === "neutral"
                        ? "bg-mixed-bg text-mixed-ink"
                        : "bg-brand-tint text-brand-ink",
                    )}
                  >
                    {getAuthorInitials(selected.author_name)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-[17px] font-bold tracking-[-0.02em] text-ink">
                      {formatDisplayAuthor(
                        selected.author_name,
                        business?.first_name_initial_only ?? true,
                      )}
                    </h2>
                    <p className="text-[12.5px] font-medium text-ink-muted">
                      {selected.rating}★ · {formatRelativeTime(selected.published_at)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <SentimentBadge sentiment={getEffectiveSentiment(selected)} />
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/[0.055] text-ink-secondary hover:bg-black/[0.1]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3.5 overflow-y-auto pr-0.5">
                <blockquote className="text-[15.5px] leading-[1.52] font-medium text-ink">
                  “{selected.text.trim().replace(/^["“]|["”]$/g, "")}”
                </blockquote>

                {selectedScrub?.scrubbed && (
                  <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-positive-bg px-3 py-1.5 text-[12px] font-semibold text-positive-ink">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    Health details will be auto-scrubbed on Story export
                  </div>
                )}

                {selected.analysis && selected.analysis.aspects.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-ink-muted">Topics</span>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.analysis.aspects.map((aspect, idx) => (
                        <span
                          key={`${aspect.topic}-${idx}`}
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[12px] font-semibold",
                            aspect.sentiment === "positive" && "bg-positive-bg text-positive-ink",
                            aspect.sentiment === "negative" && "bg-negative-bg text-negative-ink",
                            aspect.sentiment === "mixed" && "bg-mixed-bg text-mixed-ink",
                            aspect.sentiment === "neutral" && "bg-black/[0.06] text-ink-secondary",
                          )}
                        >
                          {aspect.topic}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {verifiedQuotes.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-semibold text-ink-muted">Verified quotes</span>
                    <div className="flex flex-wrap gap-1.5">
                      {verifiedQuotes.map((vq, idx) => (
                        <span
                          key={`${vq}-${idx}`}
                          className="rounded-full border border-black/[0.08] bg-white/85 px-3 py-1 text-[12px] font-medium text-ink-secondary"
                        >
                          “{vq}”
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selected.owner_reply && (
                  <div className="rounded-[20px] border border-black/[0.06] bg-black/[0.03] p-3.5">
                    <span className="text-[11.5px] font-semibold text-ink-muted">Owner reply</span>
                    <p className="mt-1 text-[13.5px] leading-[1.45] text-ink-secondary">
                      {selected.owner_reply}
                    </p>
                  </div>
                )}

                {selected.source_url && (
                  <a
                    href={selected.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 self-start text-[13px] font-semibold text-brand hover:underline"
                  >
                    <span>View on Google</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const target = selected;
                    setSelected(null);
                    openCreateWithReview(target);
                  }}
                  className="btn-bevel-primary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold"
                >
                  <Share className="h-[17px] w-[17px]" />
                  <span>Create Instagram Story</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="btn-bevel-glass inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full text-[14px] font-semibold"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
