import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronRight,
  Coffee,
  Download,
  Dumbbell,
  Scissors,
  Share,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
import { formatDisplayAuthor, sanitizeQuoteForExport } from "@/lib/privacy";
import { ACCENT_LIST, ACCENT_THEMES, STORY_TEMPLATE_LIST } from "@/lib/sayso-data";
import { renderStoryBlob } from "@/lib/story-canvas";
import { cn } from "@/lib/utils";
import type {
  AccentKey,
  BusinessCategory,
  ReviewRecord,
  StoryRatio,
  StoryTemplateKey,
} from "@/types/sayso";

const RATIOS: { key: StoryRatio; glyphClass: string }[] = [
  { key: "9:16", glyphClass: "h-4 w-2.5" },
  { key: "4:5", glyphClass: "h-[15px] w-3" },
  { key: "1:1", glyphClass: "h-3.5 w-3.5" },
];

const CATEGORY_ICONS: Record<BusinessCategory, ReactNode> = {
  cafe: <Coffee className="h-4 w-4" />,
  salon: <Scissors className="h-4 w-4" />,
  clinic: <ShieldCheck className="h-4 w-4" />,
  gym: <Dumbbell className="h-4 w-4" />,
  retail: <ShoppingBag className="h-4 w-4" />,
};

function getStarsString(rating: number, isRecap: boolean, averageRating: number): string {
  if (isRecap && averageRating > 0) return `${averageRating.toFixed(1)} ★`;
  const count = Math.max(1, Math.min(5, Math.round(rating || 5)));
  return "★".repeat(count);
}

export function CreateScreen() {
  const {
    business,
    pulse,
    reviews,
    storyDraft,
    setStoryDraft,
    updateBusinessSettings,
    showToast,
  } = useSaySoApp();

  const defaultReview = useMemo(() => {
    if (!reviews.length) return null;
    if (storyDraft?.review_id) {
      const found = reviews.find((r) => r.id === storyDraft.review_id);
      if (found) return found;
    }
    if (pulse?.highlight_review_id) {
      const hl = reviews.find((r) => r.id === pulse.highlight_review_id);
      if (hl) return hl;
    }
    return (
      reviews.find((r) => r.rating === 5 && r.text.trim().length > 0) ??
      reviews.find((r) => r.rating >= 4 && r.text.trim().length > 0) ??
      reviews[0] ??
      null
    );
  }, [pulse?.highlight_review_id, reviews, storyDraft?.review_id]);

  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(
    storyDraft?.review_id ?? defaultReview?.id ?? null,
  );
  const [ratio, setRatio] = useState<StoryRatio>(storyDraft?.ratio ?? "9:16");
  const [tplKey, setTplKey] = useState<StoryTemplateKey>(storyDraft?.template ?? "day");
  const [accentKey, setAccentKey] = useState<AccentKey>(
    storyDraft?.accent ?? business?.accent_color ?? "crimson",
  );
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [logoFailed, setLogoFailed] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAllInPicker, setShowAllInPicker] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Sync incoming storyDraft when user jumps from Home or Reviews
  useEffect(() => {
    if (!storyDraft) return;
    setRatio(storyDraft.ratio);
    setTplKey(storyDraft.template);
    setAccentKey(storyDraft.accent);
    if (storyDraft.review_id !== undefined) {
      setSelectedReviewId(storyDraft.review_id);
    }
  }, [storyDraft]);

  useEffect(() => {
    setLogoFailed(false);
  }, [business?.logo_url]);

  const activeReview: ReviewRecord | null = useMemo(() => {
    if (selectedReviewId) {
      const match = reviews.find((r) => r.id === selectedReviewId);
      if (match) return match;
    }
    return defaultReview;
  }, [defaultReview, reviews, selectedReviewId]);

  const pickerReviews = useMemo(() => {
    const base = showAllInPicker ? reviews : reviews.filter((r) => r.rating >= 4);
    const list = base.length > 0 ? base : reviews;
    return [...list].sort((a, b) => b.rating - a.rating);
  }, [reviews, showAllInPicker]);

  const shopName = business?.name ?? "Your Shop";
  const category: BusinessCategory = business?.category ?? "cafe";
  const abbreviate = business?.first_name_initial_only ?? true;
  const autoScrub = business?.auto_scrub_clinic_details ?? true;
  const totalReviews = pulse?.total_reviews ?? reviews.length;
  const avgRating = pulse?.average_rating ?? business?.google_rating ?? 0;

  const tplMeta = STORY_TEMPLATE_LIST.find((t) => t.key === tplKey) ?? STORY_TEMPLATE_LIST[0]!;
  const accent = ACCENT_THEMES[accentKey];
  const isDark = tplMeta.dark;

  const rawQuote = useMemo(() => {
    if (tplKey === "recap") {
      return totalReviews > 0
        ? `${totalReviews} verified Google reviews and a ${avgRating.toFixed(1)}★ rating. Thank you for showing up.`
        : "Grateful for every verified Google review from our community.";
    }
    if (tplKey === "milestone" && !activeReview) {
      return `${totalReviews}+ neighborhood visits shared on Google.`;
    }
    return (
      activeReview?.text ??
      storyDraft?.quote ??
      "Thank you for supporting our local business and leaving a review on Google."
    );
  }, [activeReview, avgRating, storyDraft?.quote, totalReviews, tplKey]);

  const sanitized = useMemo(
    () => sanitizeQuoteForExport(rawQuote, category, autoScrub),
    [autoScrub, category, rawQuote],
  );

  const displayQuote =
    tplKey === "recap" ? sanitized.text : `“${sanitized.text}”`;

  const displayStars = getStarsString(
    activeReview?.rating ?? storyDraft?.stars ?? 5,
    tplKey === "recap",
    avgRating,
  );

  const displayAuthor = useMemo(() => {
    if (tplKey === "recap") return `— ${shopName}`;
    if (activeReview) {
      return `— ${formatDisplayAuthor(activeReview.author_name, abbreviate)}`;
    }
    return storyDraft?.author ? storyDraft.author : "— Verified Guest";
  }, [abbreviate, activeReview, shopName, storyDraft?.author, tplKey]);

  const quotePreviewSize =
    sanitized.text.length > 155
      ? "text-[13.5px] leading-[1.35]"
      : sanitized.text.length > 105
        ? "text-[15.5px] leading-[1.32]"
        : "text-[18px] leading-[1.28]";

  const persistDraft = (next: {
    review_id?: string | null;
    template?: StoryTemplateKey;
    ratio?: StoryRatio;
    accent?: AccentKey;
  }) => {
    const nextReviewId = next.review_id !== undefined ? next.review_id : selectedReviewId;
    const nextReview = nextReviewId ? reviews.find((r) => r.id === nextReviewId) : activeReview;
    setStoryDraft({
      review_id: nextReviewId,
      template: next.template ?? tplKey,
      ratio: next.ratio ?? ratio,
      accent: next.accent ?? accentKey,
      quote: nextReview?.text ?? rawQuote,
      author: nextReview ? `— ${formatDisplayAuthor(nextReview.author_name, abbreviate)}` : displayAuthor,
      stars: nextReview?.rating ?? 5,
    });
  };

  const handleSelectReview = (review: ReviewRecord) => {
    setSelectedReviewId(review.id);
    if (tplKey === "recap") setTplKey("day");
    persistDraft({ review_id: review.id, template: tplKey === "recap" ? "day" : tplKey });
    setPickerOpen(false);
  };

  const createBlob = () =>
    renderStoryBlob({
      shopName,
      ratio,
      tag: tplMeta.tag,
      stars: displayStars,
      quote: displayQuote,
      author: displayAuthor,
      dark: isDark,
      accent,
      logoUrl: business?.logo_url ?? null,
      format,
      showBadge: true,
    });

  const triggerDownload = (blob: Blob) => {
    const ext = format === "jpeg" ? "jpg" : "png";
    const safeSlug = shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "story";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sayso-${safeSlug}-${tplKey}-${ratio.replace(":", "x")}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Story ${ext.toUpperCase()} saved`);
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const blob = await createBlob();
      if (!blob) {
        showToast("Could not render Story image");
        return;
      }
      triggerDownload(blob);
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const blob = await createBlob();
      if (!blob) {
        showToast("Could not render Story image");
        return;
      }
      const ext = format === "jpeg" ? "jpg" : "png";
      const mime = format === "jpeg" ? "image/jpeg" : "image/png";
      const file = new File([blob], `sayso-story.${ext}`, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${shopName} — SaySo Story`,
          });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }
      triggerDownload(blob);
      showToast(`Saved ${ext.toUpperCase()} — ready to upload to Stories`);
    } finally {
      setExporting(false);
    }
  };

  const isDefaultAccent = business?.accent_color === accentKey;

  return (
    <>
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3.5 px-4 pt-3 pb-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-2 py-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-brand-tint text-brand">
              <Sparkles className="h-5 w-5" />
            </span>
            <h1 className="truncate text-[22px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
              Story Studio
            </h1>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-positive-bg px-3 py-1.5 text-[12px] font-semibold text-positive-ink">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{sanitized.scrubbed ? "Clinic scrubbed" : "Privacy safe"}</span>
          </span>
        </header>

        {/* Aspect Ratio Segmented Control */}
        <div
          role="tablist"
          aria-label="Story aspect ratio"
          className="grid w-full grid-cols-3 gap-1 rounded-full border border-white/90 bg-black/[0.04] p-1 shadow-[inset_0_1px_2px_rgba(17,17,19,0.05)]"
        >
          {RATIOS.map((r) => {
            const selected = ratio === r.key;
            return (
              <button
                key={r.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setRatio(r.key);
                  persistDraft({ ratio: r.key });
                }}
                className={cn(
                  "relative inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors",
                  selected ? "text-ink" : "text-ink-muted hover:text-ink",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="app-studio-ratio-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm"
                  />
                )}
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative z-10 inline-block rounded-[3px] border-2 border-current",
                    r.glyphClass,
                  )}
                />
                <span className="relative z-10">{r.key}</span>
              </button>
            );
          })}
        </div>

        {/* Live Story Card Preview */}
        <div className="flex w-full items-center justify-center py-1">
          <div
            className={cn(
              "relative flex flex-col justify-between overflow-hidden rounded-[28px] border p-5 shadow-[0_26px_54px_-22px_rgba(17,17,19,0.24),0_8px_20px_-12px_rgba(17,17,19,0.08)] transition-all duration-300",
              ratio === "9:16" && "aspect-[9/16] w-[min(100%,256px)]",
              ratio === "4:5" && "aspect-[4/5] w-[min(100%,292px)]",
              ratio === "1:1" && "aspect-square w-[min(100%,300px)]",
              isDark ? "border-white/14 bg-ink text-white" : "border-white bg-white text-ink",
            )}
          >
            {isDark && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full blur-2xl"
                style={{ backgroundColor: `${accent.main}44` }}
              />
            )}

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {business?.logo_url && !logoFailed ? (
                  <img
                    src={business.logo_url}
                    alt={`${shopName} logo`}
                    onError={() => setLogoFailed(true)}
                    className="h-8 w-8 shrink-0 rounded-[10px] object-cover ring-1 ring-black/10"
                  />
                ) : (
                  <span
                    style={{
                      background: `linear-gradient(180deg, ${accent.main} 0%, ${accent.depth} 100%)`,
                    }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                  >
                    {CATEGORY_ICONS[category]}
                  </span>
                )}
                <span className="truncate text-[12px] leading-[1.18] font-semibold">
                  {shopName}
                </span>
              </div>
              <span
                style={
                  isDark
                    ? { backgroundColor: "rgba(255,255,255,0.14)", color: "#FFFFFF" }
                    : { backgroundColor: accent.tint, color: accent.ink }
                }
                className="shrink-0 rounded-full px-2.5 py-1 text-center text-[10px] leading-tight font-semibold"
              >
                {tplMeta.tag}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${tplKey}-${activeReview?.id ?? "none"}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="relative z-10 flex flex-col gap-2.5 py-2"
              >
                <div
                  style={{ color: accent.main }}
                  className="text-[16px] leading-none tracking-[2px]"
                >
                  {displayStars}
                </div>
                <blockquote className={cn("font-bold tracking-[-0.025em] text-pretty", quotePreviewSize)}>
                  {displayQuote}
                </blockquote>
                <span
                  className={cn(
                    "text-[12.5px] font-medium",
                    isDark ? "text-white/70" : "text-ink-muted",
                  )}
                >
                  {displayAuthor}
                </span>
              </motion.div>
            </AnimatePresence>

            <div
              className={cn(
                "relative z-10 flex items-center justify-between border-t pt-2.5 text-[11px] font-medium",
                isDark ? "border-white/14 text-white/65" : "border-black/[0.08] text-ink-muted",
              )}
            >
              <span>Made with SaySo</span>
              <span>Google Review</span>
            </div>
          </div>
        </div>

        {/* Review Selector Row */}
        {reviews.length > 0 && (
          <div className="glass-pill flex items-center justify-between gap-2 rounded-full py-1.5 pr-1.5 pl-4">
            <span className="min-w-0 truncate text-[12.5px] font-medium text-ink-secondary">
              {activeReview
                ? `${formatDisplayAuthor(activeReview.author_name, abbreviate)} · ${activeReview.rating}★`
                : "Select a review"}
            </span>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-full bg-black/[0.055] px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-black/[0.1]"
            >
              <span>Change review</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Template Pills */}
        <div role="group" aria-label="Story templates" className="flex flex-wrap gap-2">
          {STORY_TEMPLATE_LIST.map((tpl) => {
            const active = tplKey === tpl.key;
            return (
              <button
                key={tpl.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTplKey(tpl.key);
                  persistDraft({ template: tpl.key });
                }}
                style={
                  active
                    ? {
                        background: `linear-gradient(180deg, ${accent.main} 0%, ${accent.depth} 100%)`,
                        borderColor: accent.depth,
                      }
                    : undefined
                }
                className={cn(
                  "min-h-[40px] cursor-pointer rounded-full px-4 text-[13.5px] font-semibold whitespace-nowrap transition-transform duration-150 active:scale-[0.96]",
                  active
                    ? "border text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_10px_20px_-10px_rgba(17,17,19,0.35)]"
                    : "glass-pill text-ink hover:bg-white",
                )}
              >
                {tpl.label}
              </button>
            );
          })}
        </div>

        {/* Brand Accent Swatches */}
        <div className="flex items-center justify-between gap-3 px-0.5">
          <div className="flex items-center gap-2.5">
            <span className="text-[12.5px] font-semibold text-ink-muted">Accent</span>
            <div role="group" aria-label="Story accent color" className="flex items-center gap-2">
              {ACCENT_LIST.map((sw) => {
                const active = accentKey === sw.key;
                return (
                  <button
                    key={sw.key}
                    type="button"
                    aria-label={sw.label}
                    aria-pressed={active}
                    onClick={() => {
                      setAccentKey(sw.key);
                      persistDraft({ accent: sw.key });
                    }}
                    style={{
                      backgroundColor: sw.main,
                      boxShadow: active
                        ? `0 0 0 2px ${sw.main}, 0 0 0 4px rgba(255,255,255,0.95)`
                        : "0 0 0 1px rgba(17,17,19,0.12)",
                    }}
                    className="h-7 w-7 cursor-pointer rounded-full border-2 border-white transition-transform duration-150 hover:scale-105"
                  />
                );
              })}
            </div>
          </div>

          {business && !isDefaultAccent && (
            <button
              type="button"
              onClick={() => void updateBusinessSettings({ accent_color: accentKey })}
              className="cursor-pointer text-[12px] font-semibold text-brand hover:underline"
            >
              Save as default
            </button>
          )}
        </div>

        {/* Export Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownload()}
            className="btn-bevel-glass inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-65"
          >
            <Download className="h-[18px] w-[18px]" />
            <span>{format === "jpeg" ? "Save JPG" : "Save PNG"}</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleShare()}
            className="btn-bevel-primary inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-65"
          >
            <Share className="h-[18px] w-[18px]" />
            <span>Share</span>
          </button>
        </div>

        {/* Privacy Note + Format Toggle */}
        <div className="flex items-center justify-between gap-2 px-0.5 text-[12px] text-ink-muted">
          <span className="truncate">
            {abbreviate ? "First name + initial shown." : "Full reviewer name shown."} Review before
            posting.
          </span>
          <div className="inline-flex shrink-0 items-center rounded-full border border-black/[0.08] bg-white/75 p-0.5">
            {(["png", "jpeg"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={cn(
                  "cursor-pointer rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase transition-colors",
                  format === fmt ? "bg-ink text-white" : "text-ink-muted hover:text-ink",
                )}
              >
                {fmt === "jpeg" ? "JPG" : "PNG"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Sheet: Change Review Picker */}
      <AnimatePresence>
        {pickerOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.button
              type="button"
              aria-label="Close review picker"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setPickerOpen(false)}
              className="absolute inset-0 cursor-pointer bg-black/35 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Choose a review"
              initial={{ y: "100%", opacity: 0.92 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.92 }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="glass-strong relative z-10 flex max-h-[82vh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[32px] p-5 pb-7 sm:rounded-[32px]"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/[0.12] sm:hidden" />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
                    Choose a review
                  </h2>
                  <p className="text-[12.5px] font-medium text-ink-muted">
                    {showAllInPicker ? "Showing all Google reviews" : "Showing 4★ & 5★ favorites"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="Close"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/[0.055] text-ink-secondary hover:bg-black/[0.1]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAllInPicker(false)}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors",
                    !showAllInPicker
                      ? "bg-ink text-white"
                      : "bg-black/[0.055] text-ink-secondary",
                  )}
                >
                  Top rated
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllInPicker(true)}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors",
                    showAllInPicker
                      ? "bg-ink text-white"
                      : "bg-black/[0.055] text-ink-secondary",
                  )}
                >
                  All ({reviews.length})
                </button>
              </div>

              <div className="mt-3 flex flex-col gap-2 overflow-y-auto pr-0.5">
                {pickerReviews.map((review) => {
                  const selectedNow = activeReview?.id === review.id;
                  return (
                    <button
                      key={review.id}
                      type="button"
                      onClick={() => handleSelectReview(review)}
                      className={cn(
                        "flex w-full cursor-pointer flex-col gap-1.5 rounded-[20px] border p-3.5 text-left transition-colors",
                        selectedNow
                          ? "border-brand/35 bg-brand-tint/45"
                          : "border-black/[0.07] bg-white/85 hover:bg-white",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-ink">
                          {formatDisplayAuthor(review.author_name, abbreviate)} · {review.rating}★
                        </span>
                        {selectedNow && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-2 text-[13px] leading-[1.42] text-ink-secondary">
                        “{review.text.trim().replace(/^["“]|["”]$/g, "")}”
                      </p>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
