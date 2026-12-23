import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlignCenter,
  AlignLeft,
  ChevronDown,
  ChevronRight,
  Download,
  Droplets,
  Eye,
  EyeOff,
  Film,
  Flame,
  Flower2,
  Heart,
  ImagePlus,
  MoonStar,
  PartyPopper,
  Pause,
  Play,
  RotateCcw,
  Share,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Waves,
  Wind,
  X,
} from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
import { formatDisplayAuthor, sanitizeQuoteForExport } from "@/lib/privacy";
import { ACCENT_LIST, ACCENT_THEMES, STORY_TEMPLATE_LIST } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";
import type {
  AccentKey,
  BusinessCategory,
  ReviewRecord,
  StoryRatio,
  StoryTemplateKey,
} from "@/types/sayso";
import { loadStudioFonts } from "./fonts";
import { renderStudioGifBlob, renderStudioImageBlob, type StudioRenderInput } from "./renderer";
import { StudioCanvasPreview } from "./studio-canvas-preview";
import { TactileSlider } from "./tactile-slider";
import { STUDIO_THEME_CATEGORIES, STUDIO_THEME_LIST, STUDIO_THEMES } from "./themes";
import {
  DEFAULT_STUDIO_CONTROLS,
  STUDIO_ANIMATION_LIST,
  STUDIO_FONT_LIST,
  type GifQualityPreset,
  type StudioAnimationPreset,
  type StudioBgPosition,
  type StudioControlsState,
  type StudioLayout,
  type StudioLiquidGlassControls,
  type StudioOverlayTint,
  type StudioTextTone,
  type StudioThemeCategory,
  type StudioThemeKey,
} from "./types";

// Lazy-loaded ONLY when user flips on Liquid Glass mode (0 bytes & 0 WebGL overhead otherwise)
const LazyLiquidGlassStage = lazy(() =>
  import("./liquid-glass-stage").then((m) => ({ default: m.LiquidGlassStage })),
);

const RATIOS: { key: StoryRatio; glyphClass: string }[] = [
  { key: "9:16", glyphClass: "h-3.5 w-2" },
  { key: "4:5", glyphClass: "h-[13px] w-2.5" },
  { key: "1:1", glyphClass: "h-3 w-3" },
];

const FEATURED_KEYS: StudioThemeKey[] = [
  "aurora",
  "solar",
  "ember",
  "ocean",
  "pines",
  "dunes",
  "twilight",
  "velvet",
  "crimson-glow",
  "sunset-mesh",
  "paper-editorial",
  "obsidian-mono",
];

const PRIMARY_LAYOUTS: { key: StudioLayout; label: string }[] = [
  { key: "glass", label: "Glass" },
  { key: "editorial", label: "Editorial" },
  { key: "frame", label: "Frame" },
  { key: "polaroid", label: "Polaroid" },
  { key: "split", label: "Split" },
];

const MORE_LAYOUTS: { key: StudioLayout; label: string }[] = [
  { key: "chat", label: "Chat" },
  { key: "ticket", label: "Ticket" },
  { key: "magazine", label: "Magazine" },
];

const MOTION_ICONS: Record<Exclude<StudioAnimationPreset, "none">, typeof Sparkles> = {
  shimmer: Sun,
  "aurora-drift": Waves,
  sparkles: Sparkles,
  confetti: PartyPopper,
  snowfall: Snowflake,
  sakura: Flower2,
  "diya-glow": Flame,
  lanterns: MoonStar,
  hearts: Heart,
  spooky: Wind,
};

const OVERLAY_TINTS: { key: StudioOverlayTint; label: string; swatch: string }[] = [
  { key: "black", label: "Black", swatch: "#111113" },
  { key: "white", label: "White", swatch: "#f8fafc" },
  { key: "warm", label: "Warm", swatch: "#451a03" },
  { key: "cool", label: "Cool", swatch: "#0f172a" },
];

const QUICK_TEXT_SWATCHES = ["#FFFFFF", "#FEF3C7", "#111113", "#1E293B", "#FCE7F3"];

function getStarsString(rating: number, isRecap: boolean, averageRating: number): string {
  if (isRecap && averageRating > 0) return `${averageRating.toFixed(1)} ★`;
  const count = Math.max(1, Math.min(5, Math.round(rating || 5)));
  return "★".repeat(count);
}

/** Samples average luminance (0..255) of an uploaded photo to auto-balance overlay contrast */
function analyzeImageBrightness(dataUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 48;
        c.height = 48;
        const ctx = c.getContext("2d");
        if (!ctx) return resolve(120);
        ctx.drawImage(img, 0, 0, 48, 48);
        const { data } = ctx.getImageData(0, 0, 48, 48);
        let sum = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          sum += 0.299 * (data[i] ?? 0) + 0.587 * (data[i + 1] ?? 0) + 0.114 * (data[i + 2] ?? 0);
          count++;
        }
        resolve(count ? sum / count : 120);
      } catch {
        resolve(120);
      }
    };
    img.onerror = () => resolve(120);
    img.src = dataUrl;
  });
}

export function StoryStudioEditor() {
  const {
    business,
    pulse,
    reviews,
    storyDraft,
    setStoryDraft,
    updateBusinessSettings,
    showToast,
  } = useSaySoApp();

  useEffect(() => {
    loadStudioFonts();
  }, []);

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
  const [themeKey, setThemeKey] = useState<StudioThemeKey>("aurora");
  const [themeCategory, setThemeCategory] = useState<StudioThemeCategory>("all");
  const [layoutOverride, setLayoutOverride] = useState<StudioLayout | null>(null);
  const [accentKey, setAccentKey] = useState<AccentKey>(
    storyDraft?.accent ?? business?.accent_color ?? "crimson",
  );
  const [controls, setControls] = useState<StudioControlsState>(DEFAULT_STUDIO_CONTROLS);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [playing, setPlaying] = useState(true);
  const [glassPillHovered, setGlassPillHovered] = useState(false);
  const [showMoreLayouts, setShowMoreLayouts] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAllInPicker, setShowAllInPicker] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [gifProgress, setGifProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastLayoutRef = useRef<StudioLayout>("glass");
  const lastMotionRef = useRef<Exclude<StudioAnimationPreset, "none">>("shimmer");
  const glassDraggingRef = useRef(false);

  useEffect(() => {
    if (!storyDraft) return;
    setRatio(storyDraft.ratio);
    setTplKey(storyDraft.template);
    setAccentKey(storyDraft.accent);
    if (storyDraft.review_id !== undefined) {
      setSelectedReviewId(storyDraft.review_id);
    }
  }, [storyDraft]);

  const updateControl = useCallback(
    <K extends keyof StudioControlsState>(key: K, value: StudioControlsState[K]) => {
      setControls((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const updateLiquidGlass = useCallback(
    <K extends keyof StudioLiquidGlassControls>(key: K, value: StudioLiquidGlassControls[K]) => {
      setControls((prev) => ({
        ...prev,
        liquidGlass: { ...prev.liquidGlass, [key]: value },
      }));
    },
    [],
  );

  // Safety cleanup if a slider drag releases outside the popover bounds
  useEffect(() => {
    const clearDrag = () => {
      glassDraggingRef.current = false;
    };
    window.addEventListener("pointerup", clearDrag);
    window.addEventListener("pointercancel", clearDrag);
    return () => {
      window.removeEventListener("pointerup", clearDrag);
      window.removeEventListener("pointercancel", clearDrag);
    };
  }, []);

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

  const filteredThemes = useMemo(() => {
    const withoutCustom = STUDIO_THEME_LIST.filter((t) => t.key !== "custom-photo");
    if (themeCategory === "all") return withoutCustom;
    if (themeCategory === "signature") {
      return FEATURED_KEYS.map((k) => STUDIO_THEMES[k]).filter(Boolean);
    }
    if (themeCategory === "gradient") {
      return withoutCustom.filter((t) => t.category === "gradient" || t.key === "paper-editorial");
    }
    return withoutCustom.filter((t) => t.category === themeCategory);
  }, [themeCategory]);

  const shopName = business?.name ?? "Your Shop";
  const category: BusinessCategory = business?.category ?? "cafe";
  const abbreviate = business?.first_name_initial_only ?? true;
  const autoScrub = business?.auto_scrub_clinic_details ?? true;
  const totalReviews = pulse?.total_reviews ?? reviews.length;
  const avgRating = pulse?.average_rating ?? business?.google_rating ?? 0;

  const tplMeta = STORY_TEMPLATE_LIST.find((t) => t.key === tplKey) ?? STORY_TEMPLATE_LIST[0]!;
  const activeTheme = STUDIO_THEMES[themeKey] ?? STUDIO_THEMES.aurora;
  const activeLayout = layoutOverride ?? activeTheme.defaultLayout;
  const isLiquidGlass = activeLayout === "liquid-glass";
  const isGifOn = controls.animation !== "none";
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
    if (activeReview) return `— ${formatDisplayAuthor(activeReview.author_name, abbreviate)}`;
    return storyDraft?.author ? storyDraft.author : "— Verified Guest";
  }, [abbreviate, activeReview, shopName, storyDraft?.author, tplKey]);

  const renderInput: StudioRenderInput = useMemo(
    () => ({
      shopName,
      ratio,
      tag: tplMeta.tag,
      stars: displayStars,
      quote: displayQuote,
      author: displayAuthor,
      accent,
      themeKey,
      layout: activeLayout,
      logoUrl: business?.logo_url ?? null,
      controls,
      format,
    }),
    [
      shopName,
      ratio,
      tplMeta.tag,
      displayStars,
      displayQuote,
      displayAuthor,
      accent,
      themeKey,
      activeLayout,
      business?.logo_url,
      controls,
      format,
    ],
  );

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

  // Themes are strictly visual looks — they NEVER silently toggle GIF mode on or off!
  const handleSelectTheme = useCallback(
    (nextKey: StudioThemeKey) => {
      const nextTheme = STUDIO_THEMES[nextKey];
      setThemeKey(nextKey);
      if (!isLiquidGlass) {
        setLayoutOverride(null);
        if (nextTheme && MORE_LAYOUTS.some((l) => l.key === nextTheme.defaultLayout)) {
          setShowMoreLayouts(true);
        }
      }
      setControls((prev) => ({
        ...prev,
        customBgColor: null,
        grainOverride: false,
        textTone: "auto",
        customTextColor: null,
        customBgImage: nextKey === "custom-photo" ? prev.customBgImage : null,
        overlayDarkness: nextKey === "custom-photo" ? prev.overlayDarkness : 0,
      }));
    },
    [isLiquidGlass],
  );

  const handleToggleLiquidGlass = useCallback(() => {
    if (isLiquidGlass) {
      setLayoutOverride(lastLayoutRef.current);
      setGlassPillHovered(false);
    } else {
      lastLayoutRef.current = activeLayout;
      setLayoutOverride("liquid-glass");
      setGlassPillHovered(true);
    }
  }, [isLiquidGlass, activeLayout]);

  const handleSetOutputMode = useCallback((animated: boolean) => {
    if (!animated) {
      setControls((prev) => {
        if (prev.animation !== "none") lastMotionRef.current = prev.animation;
        return { ...prev, animation: "none" };
      });
    } else {
      setControls((prev) => ({ ...prev, animation: lastMotionRef.current }));
      setPlaying(true);
    }
  }, []);

  const handleSelectReview = (review: ReviewRecord) => {
    setSelectedReviewId(review.id);
    if (tplKey === "recap") setTplKey("day");
    setControls((prev) => ({ ...prev, customQuote: "", customAuthor: "" }));
    persistDraft({ review_id: review.id, template: tplKey === "recap" ? "day" : tplKey });
    setPickerOpen(false);
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;
      const brightness = await analyzeImageBrightness(dataUrl);
      const suggestedOverlay = brightness > 165 ? 0.48 : brightness > 110 ? 0.36 : 0.22;
      setThemeKey("custom-photo");
      setControls((prev) => ({
        ...prev,
        customBgImage: dataUrl,
        customBgColor: null,
        overlayTint: "black",
        overlayDarkness: suggestedOverlay,
        textTone: "light",
        customTextColor: null,
      }));
      showToast("Photo added · overlay balanced automatically");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const safeSlug =
    shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "story";

  const triggerDownload = (blob: Blob, ext: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sayso-${safeSlug}-${themeKey}-${ratio.replace(":", "x")}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    showToast(`Saved ${ext.toUpperCase()} — ready to post!`);
  };

  const handlePrimarySave = async () => {
    if (isGifOn) {
      setExporting(true);
      setGifProgress(0.02);
      try {
        const blob = await renderStudioGifBlob(renderInput, (pct) => setGifProgress(pct));
        if (!blob) {
          showToast("Could not encode GIF");
          return;
        }
        triggerDownload(blob, "gif");
      } catch {
        showToast("GIF export failed — try Compact quality");
      } finally {
        setExporting(false);
        window.setTimeout(() => setGifProgress(null), 500);
      }
      return;
    }

    setExporting(true);
    try {
      const blob = await renderStudioImageBlob({ ...renderInput, format });
      if (!blob) {
        showToast("Could not render image");
        return;
      }
      triggerDownload(blob, format === "jpeg" ? "jpg" : "png");
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const isGifExport = isGifOn;
      const blob = isGifExport
        ? await renderStudioGifBlob(renderInput, (pct) => setGifProgress(pct))
        : await renderStudioImageBlob({ ...renderInput, format });
      if (!blob) {
        showToast("Could not prepare Story");
        return;
      }
      const ext = isGifExport ? "gif" : format === "jpeg" ? "jpg" : "png";
      const mime = isGifExport ? "image/gif" : format === "jpeg" ? "image/jpeg" : "image/png";
      const file = new File([blob], `sayso-story.${ext}`, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${shopName} — SaySo Story` });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }
      triggerDownload(blob, ext);
    } finally {
      setExporting(false);
      window.setTimeout(() => setGifProgress(null), 400);
    }
  };

  const isCustomActive = themeKey === "custom-photo" || Boolean(controls.customBgImage);
  const isDefaultAccent = business?.accent_color === accentKey;
  const showExpandedGlassPill = isLiquidGlass && glassPillHovered;

  return (
    <>
      <div className="mx-auto flex w-full flex-col gap-3.5 px-4 pt-3 pb-6 md:gap-5 md:px-6 md:pt-5 lg:px-8 lg:pt-6 xl:px-10">
        {/* Clean App Header */}
        <header className="flex items-center justify-between gap-2 py-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-brand-tint text-brand md:h-11 md:w-11">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-[22px] leading-[1.15] font-bold tracking-[-0.03em] text-ink md:text-[26px]">
                Create Post
              </h1>
              <p className="hidden truncate text-[13px] font-medium text-ink-muted md:block">
                Pick a look, save it, and post to Stories
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-positive-bg px-3 py-1.5 text-[12px] font-semibold text-positive-ink md:px-3.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{sanitized.scrubbed ? "Clinic scrubbed" : "Privacy safe"}</span>
          </span>
        </header>

        {/* Main Workspace Card — smooth gentle entry matching SaySo */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="glass grid grid-cols-1 overflow-hidden rounded-[32px] p-2.5 sm:p-3 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:rounded-[36px]"
        >
          {/* Left: Calm, Airy Preview Stage with Liquid Glass pill RIGHT on top */}
          <div
            className="relative flex min-h-[500px] flex-col items-center justify-between gap-4 overflow-hidden rounded-[24px] border border-black/[0.045] px-4 py-5 sm:min-h-[600px] sm:rounded-[26px] sm:px-5 sm:py-6"
            style={{
              background:
                "radial-gradient(circle at 18% 20%, rgba(255,255,255,0.98) 0%, transparent 50%), radial-gradient(circle at 86% 84%, rgba(210,218,236,0.48) 0%, transparent 54%), linear-gradient(145deg, #f4f5f9 0%, #e9ebf2 100%)",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle, ${activeTheme.stageGlow} 0%, transparent 68%)`,
              }}
              className="pointer-events-none absolute top-1/2 left-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
            />

            {/* Top Stage Bar: Ratio Pill + Hover-Expanding Liquid Glass Card + Safe Zone Eye */}
            <div className="relative z-30 flex w-full items-start justify-center gap-2">
              <div
                role="tablist"
                aria-label="Post size"
                className="grid h-10 w-[198px] shrink-0 grid-cols-3 gap-0.5 rounded-full border border-white/95 bg-white/92 p-1 shadow-[0_8px_22px_-12px_rgba(17,17,19,0.16)]"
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
                        "relative inline-flex cursor-pointer items-center justify-center gap-1 rounded-full text-[11.5px] font-semibold transition-colors",
                        selected ? "text-ink" : "text-ink-muted hover:text-ink",
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId="studio-simple-ratio-pill"
                          transition={{ type: "spring", stiffness: 400, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(17,17,19,0.14)]"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "relative z-10 inline-block rounded-[2px] border-[1.75px] border-current",
                          r.glyphClass,
                        )}
                      />
                      <span className="relative z-10">{r.key}</span>
                    </button>
                  );
                })}
              </div>

              {/* Liquid Glass Pill — stays right on top bar, expands smoothly below without covering ratio buttons */}
              <div
                className="relative h-10 shrink-0"
                onMouseEnter={() => {
                  if (isLiquidGlass) setGlassPillHovered(true);
                }}
                onMouseLeave={() => {
                  if (!glassDraggingRef.current) setGlassPillHovered(false);
                }}
              >
                <button
                  type="button"
                  aria-pressed={isLiquidGlass}
                  aria-expanded={showExpandedGlassPill}
                  onClick={handleToggleLiquidGlass}
                  className={cn(
                    "inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.96]",
                    isLiquidGlass
                      ? "bg-ink text-white shadow-[0_8px_18px_-8px_rgba(17,17,19,0.48)]"
                      : "glass-pill text-ink-secondary hover:text-ink",
                  )}
                >
                  <Droplets className="h-3.5 w-3.5 shrink-0" />
                  <span>Liquid Glass</span>
                </button>

                <AnimatePresence>
                  {showExpandedGlassPill && (
                    <motion.div
                      key="floating-glass-sliders"
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      onPointerDown={() => {
                        glassDraggingRef.current = true;
                      }}
                      className="absolute top-12 right-0 z-40 flex w-[236px] origin-top-right flex-col gap-3 rounded-[22px] border border-black/[0.08] bg-white p-3.5 shadow-[0_24px_48px_-14px_rgba(17,17,19,0.3)]"
                    >
                      <TactileSlider
                        label="Depth"
                        tone="glass"
                        value={controls.liquidGlass.zRadius}
                        min={6}
                        max={28}
                        step={1}
                        display={`${controls.liquidGlass.zRadius}px`}
                        onChange={(v) =>
                          setControls((prev) => ({
                            ...prev,
                            liquidGlass: {
                              ...prev.liquidGlass,
                              zRadius: v,
                              refraction: Number((0.2 + ((v - 6) / 22) * 0.65).toFixed(2)),
                            },
                          }))
                        }
                      />
                      <TactileSlider
                        label="Frosting"
                        tone="glass"
                        value={controls.liquidGlass.blurAmount}
                        min={0}
                        max={0.65}
                        step={0.01}
                        display={`${Math.round((controls.liquidGlass.blurAmount / 0.65) * 100)}%`}
                        onChange={(v) => updateLiquidGlass("blurAmount", v)}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {ratio === "9:16" && (
                <button
                  type="button"
                  title="Show Instagram Story safe area"
                  aria-pressed={controls.showIgSafeZone}
                  onClick={() => updateControl("showIgSafeZone", !controls.showIgSafeZone)}
                  className={cn(
                    "glass-pill inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
                    controls.showIgSafeZone
                      ? "bg-ink text-white"
                      : "text-ink-secondary hover:text-ink",
                  )}
                >
                  {controls.showIgSafeZone ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>

            {/* Live Card Preview with smooth crossfade when switching to/from Liquid Glass */}
            <div className="relative z-10 flex w-full flex-1 items-center justify-center py-1">
              <AnimatePresence mode="wait" initial={false}>
                {isLiquidGlass ? (
                  <motion.div
                    key="stage-liquid"
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="flex w-full items-center justify-center"
                  >
                    <Suspense
                      fallback={
                        <StudioCanvasPreview
                          input={renderInput}
                          playing={playing}
                          showSafeZone={controls.showIgSafeZone}
                        />
                      }
                    >
                      <LazyLiquidGlassStage
                        input={renderInput}
                        playing={playing}
                        showSafeZone={controls.showIgSafeZone}
                      />
                    </Suspense>
                  </motion.div>
                ) : (
                  <motion.div
                    key="stage-canvas"
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="flex w-full items-center justify-center"
                  >
                    <StudioCanvasPreview
                      input={renderInput}
                      playing={playing}
                      showSafeZone={controls.showIgSafeZone}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Quiet bottom layout label matching landing page pill */}
            <div className="relative z-10 inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/90 px-3.5 py-1.5 text-[11.5px] font-semibold text-ink-secondary shadow-[0_6px_18px_-10px_rgba(17,17,19,0.14)]">
              <span className="text-ink">{activeTheme.label}</span>
              <span aria-hidden="true" className="text-black/20">·</span>
              <span className="capitalize">
                {isLiquidGlass ? "Liquid Glass" : activeLayout}
              </span>
              {isGifOn && (
                <>
                  <span aria-hidden="true" className="text-black/20">·</span>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? "Pause preview" : "Play preview"}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white"
                  >
                    {playing ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                    <span>{playing ? "Live" : "Paused"}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right: Clean, Native SaySo Controls (matches landing page StoryStudioSection!) */}
          <div className="flex flex-col justify-center gap-6 px-[clamp(18px,3vw,38px)] py-7">
            {/* Hidden file input for Your Photo */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleBgUpload}
            />

            {/* 1. Source Review (clean quiet inline row) */}
            {reviews.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-ink-muted">Review</span>
                  <span className="block truncate text-[14px] font-bold tracking-[-0.015em] text-ink">
                    {activeReview
                      ? `${formatDisplayAuthor(activeReview.author_name, abbreviate)} · ${activeReview.rating}★`
                      : "Pick a review"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="btn-bevel-glass inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-full px-3.5 text-[12px] font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
                >
                  <span>Change</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* 2. Theme Swatch Deck — clean SaySo elevation selection (NO checkmark, NO double red stroke!) */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold tracking-[-0.01em] text-ink">
                  {activeTheme.label}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors",
                    isCustomActive
                      ? "bg-ink text-white"
                      : "bg-black/[0.045] text-ink-secondary hover:bg-black/[0.08] hover:text-ink",
                  )}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{controls.customBgImage ? "Change photo" : "Your photo"}</span>
                </button>
              </div>

              {/* Clean Full-Width Segmented Category Track (zero dead empty space!) */}
              <div className="grid w-full grid-cols-5 gap-0.5 rounded-full bg-black/[0.045] p-1">
                {STUDIO_THEME_CATEGORIES.map((cat) => {
                  const active = themeCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setThemeCategory(cat.key)}
                      className={cn(
                        "relative cursor-pointer rounded-full px-2 py-1 text-center text-[11.5px] font-semibold whitespace-nowrap transition-colors",
                        active ? "text-ink" : "text-ink-muted hover:text-ink",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="studio-cat-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(17,17,19,0.12)]"
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Swatch Grid with smooth white top & bottom fade gradients (no hard cut edges!) */}
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-5 bg-gradient-to-b from-[#fafbfd] to-transparent"
                />
                <div className="no-scrollbar grid max-h-[198px] grid-cols-6 gap-2.5 overflow-y-auto px-1.5 pt-3.5 pb-5">
                  {filteredThemes.map((t) => {
                    const active = t.key === themeKey;
                    return (
                      <motion.button
                        key={t.key}
                        type="button"
                        title={t.label}
                        aria-label={t.label}
                        aria-pressed={active}
                        whileTap={{ scale: 0.93 }}
                        onClick={() => handleSelectTheme(t.key)}
                        className={cn(
                          "relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[14px] transition-[opacity,transform,box-shadow] duration-200 ease-out",
                          active
                            ? "z-10 scale-[1.09] -translate-y-0.5 shadow-[0_14px_24px_-8px_rgba(17,17,19,0.45),0_0_0_2px_#ffffff,0_0_0_3px_rgba(17,17,19,0.14)]"
                            : "opacity-75 shadow-[0_2px_6px_-2px_rgba(17,17,19,0.14)] hover:opacity-100 hover:-translate-y-0.5 hover:scale-[1.03]",
                        )}
                        style={{ background: t.cssBackground }}
                      >
                        {t.bgImage && (
                          <img
                            src={t.bgImage}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover object-center"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-[14px] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
                        />
                      </motion.button>
                    );
                  })}
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-7 bg-gradient-to-t from-[#f9fafc] via-[#f9fafc]/80 to-transparent"
                />
              </div>

              {/* Inline Custom Photo options (only when user uploads a photo) */}
              {isCustomActive && (
                <div className="flex flex-col gap-2.5 rounded-[18px] bg-black/[0.03] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold text-ink">Photo overlay</span>
                    <div className="flex items-center gap-1.5">
                      {OVERLAY_TINTS.map((tint) => (
                        <button
                          key={tint.key}
                          type="button"
                          title={`${tint.label} tint`}
                          onClick={() =>
                            setControls((p) => ({
                              ...p,
                              overlayTint: tint.key,
                              overlayDarkness: Math.max(p.overlayDarkness, 0.24),
                              textTone: tint.key === "white" ? "dark" : "light",
                              customTextColor: null,
                            }))
                          }
                          style={{ backgroundColor: tint.swatch }}
                          className={cn(
                            "h-4.5 w-4.5 cursor-pointer rounded-full border border-black/20",
                            controls.overlayTint === tint.key && "ring-2 ring-ink ring-offset-1",
                          )}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setThemeKey("aurora");
                          setControls((p) => ({
                            ...p,
                            customBgImage: null,
                            overlayDarkness: 0,
                            bgBlur: 0,
                            bgZoom: 1,
                            textTone: "auto",
                          }));
                        }}
                        className="ml-1 inline-flex cursor-pointer items-center rounded-full bg-white p-1 text-ink-muted hover:text-ink"
                        title="Remove photo"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <TactileSlider
                      label="Overlay"
                      tone="glass"
                      value={controls.overlayDarkness}
                      min={0}
                      max={0.85}
                      step={0.05}
                      display={`${Math.round(controls.overlayDarkness * 100)}%`}
                      onChange={(v) => updateControl("overlayDarkness", v)}
                    />
                    <TactileSlider
                      label="Blur"
                      tone="glass"
                      value={controls.bgBlur}
                      min={0}
                      max={24}
                      step={1}
                      display={`${controls.bgBlur}px`}
                      onChange={(v) => updateControl("bgBlur", v)}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {(["auto", "light", "dark"] as StudioTextTone[]).map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() =>
                            setControls((p) => ({ ...p, textTone: tone, customTextColor: null }))
                          }
                          className={cn(
                            "cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold capitalize",
                            controls.textTone === tone && !controls.customTextColor
                              ? "bg-ink text-white"
                              : "bg-white/80 text-ink-secondary",
                          )}
                        >
                          {tone === "light" ? "White text" : tone === "dark" ? "Dark text" : "Auto"}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      {(["top", "center", "bottom"] as StudioBgPosition[]).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => updateControl("bgPosition", pos)}
                          className={cn(
                            "cursor-pointer rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize",
                            controls.bgPosition === pos
                              ? "bg-ink text-white"
                              : "bg-white/80 text-ink-secondary",
                          )}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Card Style + Static/GIF Segmented Pill (100% matching landing page!) */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {PRIMARY_LAYOUTS.map((item) => {
                    const active = activeLayout === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setLayoutOverride(item.key)}
                        className={cn(
                          "relative cursor-pointer rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                          active
                            ? "border-transparent text-white"
                            : "border-black/[0.07] bg-white/85 text-ink-secondary hover:bg-white hover:text-ink",
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="studio-layout-pill"
                            transition={{ type: "spring", stiffness: 440, damping: 34 }}
                            className="absolute inset-0 rounded-full bg-ink shadow-[0_6px_14px_-6px_rgba(17,17,19,0.4)]"
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  })}
                  {showMoreLayouts &&
                    MORE_LAYOUTS.map((item) => {
                      const active = activeLayout === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setLayoutOverride(item.key)}
                          className={cn(
                            "relative cursor-pointer rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                            active
                              ? "border-transparent text-white"
                              : "border-black/[0.07] bg-white/85 text-ink-secondary hover:bg-white hover:text-ink",
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="studio-layout-pill"
                              transition={{ type: "spring", stiffness: 440, damping: 34 }}
                              className="absolute inset-0 rounded-full bg-ink shadow-[0_6px_14px_-6px_rgba(17,17,19,0.4)]"
                            />
                          )}
                          <span className="relative z-10">{item.label}</span>
                        </button>
                      );
                    })}
                  <button
                    type="button"
                    onClick={() => setShowMoreLayouts((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-0.5 rounded-full px-2 py-1 text-[11.5px] font-semibold text-ink-muted hover:text-ink"
                  >
                    <span>{showMoreLayouts ? "Less" : "More"}</span>
                    <ChevronDown
                      className={cn("h-3 w-3 transition-transform", showMoreLayouts && "rotate-180")}
                    />
                  </button>
                </div>
              </div>

              {/* Quiet native Static / GIF segmented toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div
                  role="tablist"
                  aria-label="Output format"
                  className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.045] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!isGifOn}
                    onClick={() => handleSetOutputMode(false)}
                    className={cn(
                      "relative cursor-pointer rounded-full px-3.5 py-1 text-[12px] font-semibold transition-colors",
                      !isGifOn ? "text-ink" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {!isGifOn && (
                      <motion.span
                        layoutId="studio-output-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(17,17,19,0.12)]"
                      />
                    )}
                    <span className="relative z-10">Image</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isGifOn}
                    onClick={() => handleSetOutputMode(true)}
                    className={cn(
                      "relative inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1 text-[12px] font-semibold transition-colors",
                      isGifOn ? "text-ink" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {isGifOn && (
                      <motion.span
                        layoutId="studio-output-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(17,17,19,0.12)]"
                      />
                    )}
                    <Film className="relative z-10 h-3 w-3" />
                    <span className="relative z-10">GIF</span>
                  </button>
                </div>

                {/* Quiet collapsible Fine-tune link right opposite Static/GIF */}
                <button
                  type="button"
                  onClick={() => setShowCustomize((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-ink-muted transition-colors hover:text-ink"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Fine-tune</span>
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 transition-transform", showCustomize && "rotate-180")}
                  />
                </button>
              </div>

              {/* Clean Motion Picker Strip (shows ONLY when GIF mode is active) */}
              <AnimatePresence initial={false}>
                {isGifOn && (
                  <motion.div
                    key="gif-strip"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
                        {STUDIO_ANIMATION_LIST.map((anim) => {
                          const Icon =
                            MOTION_ICONS[anim.key as Exclude<StudioAnimationPreset, "none">];
                          const active = controls.animation === anim.key;
                          return (
                            <button
                              key={anim.key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                updateControl("animation", anim.key);
                                setPlaying(true);
                              }}
                              className={cn(
                                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                                active
                                  ? "border-ink bg-ink text-white"
                                  : "border-black/[0.07] bg-white/85 text-ink-secondary hover:bg-white hover:text-ink",
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              <span>{anim.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="text-[11px] font-medium text-ink-muted">Quality</span>
                        <div className="inline-flex gap-0.5 rounded-full bg-black/[0.045] p-0.5">
                          {(["compact", "balanced", "crisp"] as GifQualityPreset[]).map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => updateControl("gifQuality", q)}
                              className={cn(
                                "cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold capitalize transition-colors",
                                controls.gifQuality === q
                                  ? "bg-white text-ink shadow-sm"
                                  : "text-ink-muted hover:text-ink",
                              )}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Quiet Optional Fine-tune Drawer (collapsed by default) */}
              <AnimatePresence initial={false}>
                {showCustomize && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-3 rounded-[20px] bg-black/[0.03] p-3.5">
                      {/* Story type preset */}
                      <div className="flex flex-wrap gap-1.5">
                        {STORY_TEMPLATE_LIST.map((tpl) => {
                          const active = tplKey === tpl.key;
                          const label =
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
                              onClick={() => {
                                setTplKey(tpl.key);
                                persistDraft({ template: tpl.key });
                              }}
                              className={cn(
                                "cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                                active
                                  ? "bg-ink text-white"
                                  : "bg-white/85 text-ink-secondary hover:bg-white",
                              )}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Font + Alignment */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {STUDIO_FONT_LIST.map((f) => (
                            <button
                              key={f.key}
                              type="button"
                              onClick={() => updateControl("fontPreset", f.key)}
                              className={cn(
                                "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                                controls.fontPreset === f.key
                                  ? "bg-ink text-white"
                                  : "bg-white/85 text-ink-secondary",
                              )}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                        <div className="inline-flex shrink-0 gap-0.5 rounded-full bg-black/[0.06] p-0.5">
                          <button
                            type="button"
                            aria-label="Align left"
                            onClick={() => updateControl("textAlign", "left")}
                            className={cn(
                              "cursor-pointer rounded-full p-1",
                              controls.textAlign === "left"
                                ? "bg-white text-ink shadow-sm"
                                : "text-ink-muted",
                            )}
                          >
                            <AlignLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Align center"
                            onClick={() => updateControl("textAlign", "center")}
                            className={cn(
                              "cursor-pointer rounded-full p-1",
                              controls.textAlign === "center"
                                ? "bg-white text-ink shadow-sm"
                                : "text-ink-muted",
                            )}
                          >
                            <AlignCenter className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <TactileSlider
                        label="Text size"
                        value={controls.fontScale}
                        min={0.82}
                        max={1.22}
                        step={0.02}
                        display={`${Math.round(controls.fontScale * 100)}%`}
                        onChange={(v) => updateControl("fontScale", v)}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-ink-muted">Brand</span>
                          {ACCENT_LIST.map((sw) => (
                            <button
                              key={sw.key}
                              type="button"
                              title={sw.label}
                              onClick={() => {
                                setAccentKey(sw.key);
                                persistDraft({ accent: sw.key });
                              }}
                              style={{ backgroundColor: sw.main }}
                              className={cn(
                                "h-5 w-5 cursor-pointer rounded-full border border-black/10",
                                accentKey === sw.key && "ring-2 ring-ink ring-offset-1",
                              )}
                            />
                          ))}
                          {business && !isDefaultAccent && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateBusinessSettings({ accent_color: accentKey })
                              }
                              className="cursor-pointer text-[10.5px] font-semibold text-brand hover:underline"
                            >
                              Save
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-ink-muted">Text</span>
                          {QUICK_TEXT_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updateControl("customTextColor", hex)}
                              style={{ backgroundColor: hex }}
                              className={cn(
                                "h-4.5 w-4.5 cursor-pointer rounded-full border border-black/20",
                                controls.customTextColor === hex &&
                                  "ring-2 ring-ink ring-offset-1",
                              )}
                            />
                          ))}
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={controls.customQuote}
                        onChange={(e) => updateControl("customQuote", e.target.value)}
                        placeholder="Optional: type your own caption…"
                        className="rounded-[12px] border border-black/[0.08] bg-white px-3 py-2 text-[12px] text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              ["showShopRow", "Shop"],
                              ["showStars", "Stars"],
                              ["showTag", "Tag"],
                              ["showSaySoBadge", "SaySo mark"],
                            ] as const
                          ).map(([k, label]) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => updateControl(k, !controls[k])}
                              className={cn(
                                "cursor-pointer rounded-full px-2.5 py-1 text-[10.5px] font-semibold",
                                controls[k] ? "bg-ink text-white" : "bg-white/80 text-ink-muted",
                              )}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setControls(DEFAULT_STUDIO_CONTROLS);
                            setLayoutOverride(null);
                            setThemeKey("aurora");
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-ink"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 4. Actions — exact same beveled buttons as the landing page! */}
            <div className="flex flex-col gap-2.5 pt-1">
              {gifProgress !== null && (
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-black/[0.08]">
                  <div
                    className="h-full rounded-full bg-brand transition-all duration-150"
                    style={{ width: `${Math.round(gifProgress * 100)}%` }}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handlePrimarySave()}
                  className="btn-bevel-glass inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] disabled:opacity-60"
                >
                  {isGifOn ? <Film className="h-[17px] w-[17px]" /> : <Download className="h-[17px] w-[17px]" />}
                  <span>
                    {gifProgress !== null
                      ? `Saving ${Math.round(gifProgress * 100)}%`
                      : isGifOn
                        ? "Save GIF"
                        : format === "jpeg"
                          ? "Save JPG"
                          : "Save PNG"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleShare()}
                  className="btn-bevel-primary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] disabled:opacity-60"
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
                {!isGifOn && (
                  <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-black/[0.045] p-0.5">
                    {(["png", "jpeg"] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormat(fmt)}
                        className={cn(
                          "relative cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold uppercase transition-colors",
                          format === fmt ? "text-ink" : "text-ink-muted hover:text-ink",
                        )}
                      >
                        {format === fmt && (
                          <motion.span
                            layoutId="studio-format-pill"
                            transition={{ type: "spring", stiffness: 440, damping: 34 }}
                            className="absolute inset-0 rounded-full bg-white shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{fmt === "jpeg" ? "JPG" : "PNG"}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Review Picker Modal */}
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
                    !showAllInPicker ? "bg-ink text-white" : "bg-black/[0.055] text-ink-secondary",
                  )}
                >
                  Top rated
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllInPicker(true)}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors",
                    showAllInPicker ? "bg-ink text-white" : "bg-black/[0.055] text-ink-secondary",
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
                          ? "border-black/15 bg-black/[0.04]"
                          : "border-black/[0.07] bg-white/85 hover:bg-white",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-ink">
                          {formatDisplayAuthor(review.author_name, abbreviate)} · {review.rating}★
                        </span>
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
