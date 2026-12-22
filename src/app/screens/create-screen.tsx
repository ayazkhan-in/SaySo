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
import { StoryCardPreview } from "@/components/story-card-preview";
import { formatDisplayAuthor, sanitizeQuoteForExport } from "@/lib/privacy";
import { ACCENT_LIST, ACCENT_THEMES, STORY_TEMPLATE_LIST } from "@/lib/sayso-data";
import { renderStoryBlob } from "@/lib/story-canvas";
import {
  STORY_LAYOUT_LIST,
  STORY_THEME_LIST,
  STORY_THEMES,
  type StoryLayout,
  type StoryThemeKey,
} from "@/lib/story-themes";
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
  cafe: <Coffee className="h-3.5 w-3.5" />,
  salon: <Scissors className="h-3.5 w-3.5" />,
  clinic: <ShieldCheck className="h-3.5 w-3.5" />,
  gym: <Dumbbell className="h-3.5 w-3.5" />,
  retail: <ShoppingBag className="h-3.5 w-3.5" />,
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
  const [themeKey, setThemeKey] = useState<StoryThemeKey>("aurora");
  const [layoutOverride, setLayoutOverride] = useState<StoryLayout | null>(null);
  const [accentKey, setAccentKey] = useState<AccentKey>(
    storyDraft?.accent ?? business?.accent_color ?? "crimson",
  );
  const [useAccentStars, setUseAccentStars] = useState(false);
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
  const activeTheme = STORY_THEMES[themeKey] ?? STORY_THEMES.aurora;
  const activeLayout = layoutOverride ?? activeTheme.defaultLayout;
  const accent = ACCENT_THEMES[accentKey];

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

  const displayQuote = tplKey === "recap" ? sanitized.text : `“${sanitized.text}”`;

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
      author: nextReview
        ? `— ${formatDisplayAuthor(nextReview.author_name, abbreviate)}`
        : displayAuthor,
      stars: nextReview?.rating ?? 5,
    });
  };

  const handleSelectTheme = (nextKey: StoryThemeKey) => {
    setThemeKey(nextKey);
    setLayoutOverride(null);
  };

  const handleSelectTemplate = (nextTpl: StoryTemplateKey) => {
    setTplKey(nextTpl);
    if (nextTpl === "recap" && !activeTheme.isDarkBackdrop) {
      setThemeKey("solar");
      setLayoutOverride(null);
    }
    persistDraft({ template: nextTpl });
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
      dark: activeTheme.isDarkBackdrop,
      accent,
      themeKey,
      layout: activeLayout,
      logoTone: "auto",
      useAccentStars,
      logoUrl: business?.logo_url && !logoFailed ? business.logo_url : null,
      format,
      showBadge: true,
    });

  const triggerDownload = (blob: Blob) => {
    const ext = format === "jpeg" ? "jpg" : "png";
    const safeSlug =
      shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "story";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sayso-${safeSlug}-${themeKey}-${tplKey}-${ratio.replace(":", "x")}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Saved ${activeTheme.label} Story ${ext.toUpperCase()}`);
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
      <div className="mx-auto flex w-full flex-col gap-3.5 px-4 pt-3 pb-6 md:gap-5 md:px-6 md:pt-5 lg:px-8 lg:pt-6 xl:px-10">
        {/* Header */}
        <header className="flex items-center justify-between gap-2 py-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-brand-tint text-brand md:h-11 md:w-11">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-[22px] leading-[1.15] font-bold tracking-[-0.03em] text-ink md:text-[26px]">
                Story Studio
              </h1>
              <p className="hidden truncate text-[13px] font-medium text-ink-muted md:block">
                14 curated themes · aurora glass, film-grain gradients, and nature backdrops
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-positive-bg px-3 py-1.5 text-[12px] font-semibold text-positive-ink md:px-3.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{sanitized.scrubbed ? "Clinic scrubbed" : "Privacy safe"}</span>
          </span>
        </header>

        {/* Main Story Studio Glass Card */}
        <div className="glass grid grid-cols-1 overflow-hidden rounded-[32px] p-2.5 sm:p-3 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:rounded-[36px]">
          {/* Left: Airy Live Story Preview Stage */}
          <div
            className="relative flex min-h-[480px] flex-col items-center justify-between gap-5 overflow-hidden rounded-[24px] border border-black/[0.05] px-4 py-5 sm:min-h-[600px] sm:rounded-[26px] sm:px-5 sm:py-6"
            style={{
              background:
                "radial-gradient(circle at 18% 20%, rgba(255,255,255,0.96) 0%, transparent 48%), radial-gradient(circle at 86% 84%, rgba(210,218,236,0.52) 0%, transparent 52%), linear-gradient(145deg, #f3f4f8 0%, #e7e9f0 100%)",
            }}
          >
            {/* Dynamic ambient glow matching selected theme */}
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle, ${activeTheme.stageGlow} 0%, transparent 68%)`,
              }}
              className="pointer-events-none absolute top-1/2 left-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
            />

            {/* Aspect Ratio Segmented Control */}
            <div
              role="tablist"
              aria-label="Story aspect ratio"
              className="relative z-10 grid w-full max-w-[272px] shrink-0 grid-cols-3 gap-1 rounded-full border border-white/90 bg-white/88 p-1 shadow-[0_8px_22px_-12px_rgba(17,17,19,0.16)] backdrop-blur-sm"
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
                      "relative inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-colors duration-200",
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

            {/* Live Story Card Frame */}
            <div className="relative z-10 flex w-full flex-1 items-center justify-center">
              <StoryCardPreview
                shopName={shopName}
                shopIcon={CATEGORY_ICONS[category]}
                shopLogoUrl={business?.logo_url && !logoFailed ? business.logo_url : null}
                ratio={ratio}
                tag={tplMeta.tag}
                stars={displayStars}
                quote={displayQuote}
                author={displayAuthor}
                themeKey={themeKey}
                layout={activeLayout}
                logoTone="auto"
                accentMain={accent.main}
                accentDepth={accent.depth}
                useAccentStars={useAccentStars}
                animKey={`${activeReview?.id ?? "none"}-${tplKey}-${themeKey}-${activeLayout}`}
              />
            </div>

            {/* Layout Switcher Pill */}
            <div
              role="group"
              aria-label="Card layout"
              className="relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full border border-white/90 bg-white/88 p-1 shadow-[0_6px_18px_-10px_rgba(17,17,19,0.16)] backdrop-blur-sm"
            >
              {STORY_LAYOUT_LIST.map((item) => {
                const selected = activeLayout === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setLayoutOverride(item.key)}
                    className={cn(
                      "cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all",
                      selected ? "bg-ink text-white shadow-sm" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Calm Studio Controls */}
          <div className="flex flex-col justify-center gap-5 px-2.5 py-5 sm:gap-6 sm:px-[clamp(18px,3vw,40px)] sm:py-7">
            {/* 1. Featured Google Review Picker */}
            {reviews.length > 0 && (
              <div className="flex flex-col gap-2 rounded-[20px] border border-black/[0.06] bg-white/75 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold text-ink-muted">
                      Featured review
                    </span>
                    <span className="block truncate text-[13.5px] font-bold text-ink">
                      {activeReview
                        ? `${formatDisplayAuthor(activeReview.author_name, abbreviate)} · ${activeReview.rating}★`
                        : "Select a review"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-full bg-black/[0.055] px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-black/[0.1]"
                  >
                    <span>Change review</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                {activeReview && tplKey !== "recap" && (
                  <p className="line-clamp-2 text-[12.5px] leading-[1.42] text-ink-secondary">
                    “{activeReview.text.trim().replace(/^["“]|["”]$/g, "")}”
                  </p>
                )}
              </div>
            )}

            {/* 2. Pure Visual Theme Deck (all 14 themes) */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold tracking-[-0.01em] text-ink">
                  {activeTheme.label}
                </span>
                <span className="text-[11.5px] font-medium text-ink-muted">14 themes</span>
              </div>

              <div
                role="group"
                aria-label="Story themes"
                className="no-scrollbar flex flex-nowrap gap-2.5 overflow-x-auto px-0.5 py-1.5 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0"
              >
                {STORY_THEME_LIST.map((t) => {
                  const active = t.key === themeKey;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      title={t.label}
                      aria-label={`${t.label} theme`}
                      aria-pressed={active}
                      onClick={() => handleSelectTheme(t.key)}
                      className={cn(
                        "group relative aspect-[3/4] w-[58px] shrink-0 cursor-pointer overflow-hidden rounded-[15px] transition-all duration-200 sm:w-auto",
                        active
                          ? "-translate-y-0.5 shadow-[0_12px_24px_-8px_rgba(17,17,19,0.42)] ring-2 ring-ink ring-offset-2 ring-offset-[#f8f9fc]"
                          : "border border-black/[0.08] shadow-[0_4px_12px_-6px_rgba(17,17,19,0.2)] hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-8px_rgba(17,17,19,0.3)]",
                      )}
                      style={{ background: t.cssBackground }}
                    >
                      {t.bgImage && (
                        <img
                          src={t.bgImage}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[15px] shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]"
                      />
                      {active && (
                        <span className="absolute right-1.5 bottom-1.5 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white text-ink shadow-[0_2px_6px_rgba(0,0,0,0.28)]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Single-Row Story Type + Brand Accent Dots */}
            <div className="flex flex-col gap-4">
              <div
                role="group"
                aria-label="Story type"
                className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5"
              >
                {STORY_TEMPLATE_LIST.map((tpl) => {
                  const active = tplKey === tpl.key;
                  const shortLabel =
                    tpl.key === "day"
                      ? "Daily"
                      : tpl.key === "month"
                        ? "Monthly"
                        : tpl.key === "recap"
                          ? "Recap"
                          : tpl.key === "milestone"
                            ? "Milestone"
                            : "Thanks";
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectTemplate(tpl.key)}
                      style={
                        active
                          ? {
                              background: `linear-gradient(180deg, ${accent.main} 0%, ${accent.depth} 100%)`,
                              borderColor: accent.depth,
                            }
                          : undefined
                      }
                      className={cn(
                        "min-h-[34px] shrink-0 cursor-pointer rounded-full px-3.5 text-[12px] font-semibold whitespace-nowrap transition-all",
                        active
                          ? "border text-white shadow-[0_6px_14px_-6px_rgba(17,17,19,0.35)]"
                          : "border border-black/[0.07] bg-white/85 text-ink-secondary hover:bg-white hover:text-ink",
                      )}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-[11.5px] font-medium text-ink-muted">Accent</span>
                  <div
                    role="group"
                    aria-label="Story accent color"
                    className="flex items-center gap-2.5"
                  >
                    {ACCENT_LIST.map((sw) => {
                      const active = accentKey === sw.key;
                      return (
                        <button
                          key={sw.key}
                          type="button"
                          title={sw.label}
                          aria-label={sw.label}
                          aria-pressed={active}
                          onClick={() => {
                            setAccentKey(sw.key);
                            setUseAccentStars(true);
                            persistDraft({ accent: sw.key });
                          }}
                          style={{
                            backgroundColor: sw.main,
                            boxShadow: active
                              ? `0 0 0 2px #f8f9fc, 0 0 0 3.5px ${sw.main}`
                              : "0 0 0 1px rgba(17,17,19,0.14)",
                          }}
                          className="h-6 w-6 cursor-pointer rounded-full transition-transform duration-150 hover:scale-110"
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
            </div>

            {/* 4. Actions + Format Toggle */}
            <div className="flex flex-col gap-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleDownload()}
                  className="btn-bevel-glass inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] disabled:opacity-65"
                >
                  <Download className="h-[17px] w-[17px]" />
                  <span>{format === "jpeg" ? "Save JPG" : "Save PNG"}</span>
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleShare()}
                  className="btn-bevel-primary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] disabled:opacity-65"
                >
                  <Share className="h-[17px] w-[17px]" />
                  <span>Share</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-0.5 text-[11.5px] text-ink-muted">
                <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-positive-ink" />
                  <span className="truncate">
                    {abbreviate ? "First name + initial only." : "Full reviewer name shown."}
                  </span>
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
          </div>
        </div>
      </div>

      {/* Bottom Sheet / Modal: Change Review Picker */}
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
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="glass-strong relative z-10 flex max-h-[82vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[32px] p-5 pb-7 sm:rounded-[32px] sm:p-6"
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
