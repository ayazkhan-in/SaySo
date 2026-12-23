import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlignCenter,
  AlignLeft,
  Check,
  ChevronRight,
  Download,
  Droplets,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  LayoutGrid,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Share,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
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
import { STUDIO_THEME_CATEGORIES, STUDIO_THEME_LIST, STUDIO_THEMES } from "./themes";
import {
  DEFAULT_LIQUID_GLASS_CONTROLS,
  DEFAULT_STUDIO_CONTROLS,
  STUDIO_ANIMATION_LIST,
  STUDIO_FONT_LIST,
  STUDIO_LAYOUT_LIST,
  type GifQualityPreset,
  type StudioBgPosition,
  type StudioControlsState,
  type StudioLayout,
  type StudioLiquidGlassControls,
  type StudioOverlayTint,
  type StudioTextTone,
  type StudioThemeCategory,
  type StudioThemeKey,
} from "./types";

// Lazy-loaded ONLY when user activates Liquid Glass mode (0 bytes & 0 WebGL overhead otherwise)
const LazyLiquidGlassStage = lazy(() =>
  import("./liquid-glass-stage").then((m) => ({ default: m.LiquidGlassStage })),
);

type ControlTab = "themes" | "layout" | "customize" | "animate";

const RATIOS: { key: StoryRatio; glyphClass: string }[] = [
  { key: "9:16", glyphClass: "h-4 w-2.5" },
  { key: "4:5", glyphClass: "h-[15px] w-3" },
  { key: "1:1", glyphClass: "h-3.5 w-3.5" },
];

const QUICK_BG_SWATCHES = [
  "#09090b",
  "#1e293b",
  "#7c2d12",
  "#064e3b",
  "#4c1d95",
  "#881337",
  "#fef3c7",
  "#f4efe6",
];

const QUICK_STAR_SWATCHES = [
  { label: "Theme", value: null },
  { label: "Gold", value: "#FBBF24" },
  { label: "White", value: "#FFFFFF" },
  { label: "SaySo Red", value: "#ED1B24" },
  { label: "Rose", value: "#F43F5E" },
  { label: "Cyan", value: "#22D3EE" },
  { label: "Emerald", value: "#10B981" },
  { label: "Ink", value: "#111113" },
];

const QUICK_TEXT_SWATCHES = [
  "#FFFFFF",
  "#FEF3C7",
  "#111113",
  "#1E293B",
  "#FCE7F3",
  "#E0F2FE",
];

const OVERLAY_TINTS: { key: StudioOverlayTint; label: string; swatch: string }[] = [
  { key: "black", label: "Black", swatch: "#09090b" },
  { key: "white", label: "White", swatch: "#f8fafc" },
  { key: "warm", label: "Warm", swatch: "#451a03" },
  { key: "cool", label: "Cool", swatch: "#0f172a" },
];

/** Samples average luminance (0..255) of an uploaded photo to auto-pick crisp overlay & text color */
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

function getStarsString(rating: number, isRecap: boolean, averageRating: number): string {
  if (isRecap && averageRating > 0) return `${averageRating.toFixed(1)} ★`;
  const count = Math.max(1, Math.min(5, Math.round(rating || 5)));
  return "★".repeat(count);
}

function LayoutMiniIcon({ layout }: { layout: StudioLayout }) {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-9 w-7 shrink-0 flex-col items-center justify-center overflow-hidden rounded-[6px] border border-current/25 bg-current/[0.04] p-1"
    >
      {layout === "glass" && (
        <span className="h-5 w-full rounded-[3px] border border-current/40 bg-current/15" />
      )}
      {layout === "liquid-glass" && (
        <span className="relative h-5 w-full overflow-hidden rounded-[4px] border border-current/60 bg-gradient-to-br from-sky-400/35 via-white/25 to-pink-400/30 shadow-inner">
          <span className="absolute inset-x-0 top-0 h-1.5 bg-white/60" />
        </span>
      )}
      {layout === "editorial" && (
        <span className="flex w-full flex-col gap-0.5">
          <span className="h-1 w-2 rounded-full bg-current/60" />
          <span className="h-1 w-full rounded-full bg-current/80" />
          <span className="h-1 w-4/5 rounded-full bg-current/50" />
        </span>
      )}
      {layout === "frame" && (
        <span className="flex h-full w-full flex-col items-center justify-center gap-0.5 border border-current/45">
          <span className="h-0.5 w-3 bg-current/70" />
          <span className="h-0.5 w-4 bg-current/50" />
        </span>
      )}
      {layout === "polaroid" && (
        <span className="flex h-6 w-full flex-col rounded-[2px] border border-current/45 bg-white p-[2px]">
          <span className="h-3.5 w-full bg-current/35" />
        </span>
      )}
      {layout === "ticket" && (
        <span className="flex h-6 w-full flex-col justify-between rounded-[2px] border border-current/45 p-[2px]">
          <span className="h-[1px] w-full border-t border-dashed border-current/60" />
          <span className="h-1.5 w-full bg-current/25" />
          <span className="h-0.5 w-full bg-current/65" />
        </span>
      )}
      {layout === "split" && (
        <span className="flex h-6 w-full flex-col overflow-hidden rounded-[2px] border border-current/40">
          <span className="h-2.5 w-full bg-current/60" />
          <span className="h-3.5 w-full bg-current/10" />
        </span>
      )}
      {layout === "chat" && (
        <span className="flex w-full flex-col items-end gap-0.5">
          <span className="h-4 w-full rounded-[4px] rounded-bl-none border border-current/40 bg-current/20" />
          <span className="h-1.5 w-2.5 rounded-full bg-current/55" />
        </span>
      )}
      {layout === "magazine" && (
        <span className="flex h-full w-full flex-col justify-between py-0.5">
          <span className="h-[1px] w-full bg-current/65" />
          <span className="text-[11px] leading-none font-bold opacity-55">”</span>
          <span className="h-[1px] w-full bg-current/65" />
        </span>
      )}
    </span>
  );
}

function ControlSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (next: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-semibold text-ink-secondary">{label}</span>
        <span className="tabular font-semibold text-ink-muted">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-black/[0.08] accent-brand"
      />
    </label>
  );
}

function ToggleChip({
  label,
  active,
  onToggle,
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
        active
          ? "border-brand/25 bg-brand-tint text-brand-ink"
          : "border-black/[0.07] bg-white/85 text-ink-secondary hover:bg-white hover:text-ink",
      )}
    >
      {active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 opacity-55" />}
      <span>{label}</span>
    </button>
  );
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

  // Load optional Google fonts only when this lazy module mounts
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
  const [activeTab, setActiveTab] = useState<ControlTab>("themes");
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [playing, setPlaying] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAllInPicker, setShowAllInPicker] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [gifProgress, setGifProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!storyDraft) return;
    setRatio(storyDraft.ratio);
    setTplKey(storyDraft.template);
    setAccentKey(storyDraft.accent);
    if (storyDraft.review_id !== undefined) {
      setSelectedReviewId(storyDraft.review_id);
    }
  }, [storyDraft]);

  const updateControl = <K extends keyof StudioControlsState>(
    key: K,
    value: StudioControlsState[K],
  ) => {
    setControls((prev) => ({ ...prev, [key]: value }));
  };

  const updateLiquidGlass = <K extends keyof StudioLiquidGlassControls>(
    key: K,
    value: StudioLiquidGlassControls[K],
  ) => {
    setControls((prev) => ({
      ...prev,
      liquidGlass: { ...prev.liquidGlass, [key]: value },
    }));
  };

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
    if (themeCategory === "all") return STUDIO_THEME_LIST;
    return STUDIO_THEME_LIST.filter((t) => t.category === themeCategory);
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

  const handleSelectTheme = (nextKey: StudioThemeKey) => {
    const nextTheme = STUDIO_THEMES[nextKey];
    setThemeKey(nextKey);
    setLayoutOverride(null);
    if (nextKey === "custom-photo") {
      setControls((prev) => ({
        ...prev,
        customBgColor: null,
        overlayDarkness: prev.customBgImage ? prev.overlayDarkness : 0.35,
        textTone: prev.customBgImage ? prev.textTone : "light",
      }));
      return;
    }
    if (nextTheme) {
      setControls((prev) => ({
        ...prev,
        animation: nextTheme.defaultAnimation ?? prev.animation,
        customBgColor: null,
        grainOverride: false,
        textTone: "auto",
        customTextColor: null,
      }));
    }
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
      // Bright photo → stronger dark scrim + white text for crisp editorial contrast
      // Dark photo → gentle dark scrim + white text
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
      showToast("Photo added · overlay auto-balanced");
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
    link.download = `sayso-${safeSlug}-${themeKey}-${activeLayout}-${ratio.replace(":", "x")}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    showToast(`Saved ${activeTheme.label} ${ext.toUpperCase()}`);
  };

  const handleDownloadImage = async () => {
    setExporting(true);
    try {
      const blob = await renderStudioImageBlob({ ...renderInput, format });
      if (!blob) {
        showToast("Could not render Story image");
        return;
      }
      triggerDownload(blob, format === "jpeg" ? "jpg" : "png");
    } finally {
      setExporting(false);
    }
  };

  const handleExportGif = async () => {
    if (controls.animation === "none") {
      setControls((prev) => ({ ...prev, animation: "shimmer" }));
      setActiveTab("animate");
      showToast("Added Shimmer animation — tap Export GIF again!");
      return;
    }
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
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const blob = await renderStudioImageBlob({ ...renderInput, format });
      if (!blob) {
        showToast("Could not render Story image");
        return;
      }
      const ext = format === "jpeg" ? "jpg" : "png";
      const mime = format === "jpeg" ? "image/jpeg" : "image/png";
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
    }
  };

  const isDefaultAccent = business?.accent_color === accentKey;
  const hasAnimation = controls.animation !== "none";

  const TABS: { key: ControlTab; label: string; icon: React.ReactNode }[] = [
    { key: "themes", label: "Themes", icon: <Palette className="h-3.5 w-3.5" /> },
    { key: "layout", label: "Layout", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
    { key: "animate", label: "Motion", icon: <Film className="h-3.5 w-3.5" /> },
    { key: "customize", label: "Tune", icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
  ];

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
                Create Story
              </h1>
              <p className="hidden truncate text-[13px] font-medium text-ink-muted md:block">
                Pick a look, customize if you like, export as PNG or GIF
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-positive-bg px-3 py-1.5 text-[12px] font-semibold text-positive-ink md:px-3.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{sanitized.scrubbed ? "Clinic scrubbed" : "Privacy safe"}</span>
          </span>
        </header>

        {/* Main Studio Workspace */}
        <div className="glass grid grid-cols-1 overflow-hidden rounded-[32px] p-2.5 sm:p-3 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:rounded-[36px]">
          {/* Left: Unified Live Canvas Stage */}
          <div
            className="relative flex min-h-[480px] flex-col items-center justify-between gap-4 overflow-hidden rounded-[24px] border border-black/[0.05] px-4 py-5 sm:min-h-[640px] sm:rounded-[26px] sm:px-5 sm:py-6"
            style={{
              background:
                "radial-gradient(circle at 18% 20%, rgba(255,255,255,0.96) 0%, transparent 48%), radial-gradient(circle at 86% 84%, rgba(210,218,236,0.52) 0%, transparent 52%), linear-gradient(145deg, #f3f4f8 0%, #e7e9f0 100%)",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle, ${activeTheme.stageGlow} 0%, transparent 68%)`,
              }}
              className="pointer-events-none absolute top-1/2 left-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
            />

            {/* Top stage bar: Ratio + Liquid Glass + Safe Zone toggle (fits cleanly with zero clipping) */}
            <div className="relative z-10 flex w-full flex-wrap items-center justify-center gap-2">
              <div
                role="tablist"
                aria-label="Story aspect ratio"
                className="grid w-[204px] shrink-0 grid-cols-3 gap-0.5 rounded-full border border-white/90 bg-white/88 p-1 shadow-[0_8px_22px_-12px_rgba(17,17,19,0.16)]"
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
                        "relative inline-flex min-h-[32px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-colors",
                        selected ? "text-ink" : "text-ink-muted hover:text-ink",
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId="studio-mod-ratio-pill"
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
              <button
                type="button"
                title="Toggle real WebGL Liquid Glass mode"
                aria-pressed={activeLayout === "liquid-glass"}
                onClick={() =>
                  setLayoutOverride(
                    activeLayout === "liquid-glass" ? activeTheme.defaultLayout : "liquid-glass",
                  )
                }
                className={cn(
                  "glass-pill inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold transition-colors",
                  activeLayout === "liquid-glass"
                    ? "bg-brand-tint text-brand-ink ring-1 ring-brand/25"
                    : "text-ink-secondary hover:text-ink",
                )}
              >
                <Droplets className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Liquid Glass</span>
              </button>
              {ratio === "9:16" && (
                <button
                  type="button"
                  title="Toggle Instagram Safe Zone guide"
                  aria-pressed={controls.showIgSafeZone}
                  onClick={() => updateControl("showIgSafeZone", !controls.showIgSafeZone)}
                  className={cn(
                    "glass-pill inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
                    controls.showIgSafeZone
                      ? "bg-brand-tint text-brand-ink ring-1 ring-brand/25"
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

            {/* Live Preview — swaps to real WebGL @ybouane/liquidglass ONLY when enabled */}
            <div className="relative z-10 flex w-full flex-1 items-center justify-center">
              {activeLayout === "liquid-glass" ? (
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
              ) : (
                <StudioCanvasPreview
                  input={renderInput}
                  playing={playing}
                  showSafeZone={controls.showIgSafeZone}
                />
              )}
            </div>

            {/* Bottom stage bar: Active meta + play/pause when animated */}
            <div className="relative z-10 flex w-full flex-col items-center gap-2.5">
              {/* Quick Depth & Frosting sliders right under the preview when Liquid Glass is active */}
              {activeLayout === "liquid-glass" && (
                <div className="glass-pill grid w-full max-w-[332px] grid-cols-2 gap-3 rounded-[20px] px-3.5 py-2.5">
                  <ControlSlider
                    label="Depth"
                    value={controls.liquidGlass.zRadius}
                    min={6}
                    max={30}
                    step={1}
                    display={`${controls.liquidGlass.zRadius}px`}
                    onChange={(v) => {
                      setControls((prev) => ({
                        ...prev,
                        liquidGlass: {
                          ...prev.liquidGlass,
                          zRadius: v,
                          refraction: Number((0.2 + ((v - 6) / 24) * 0.75).toFixed(2)),
                        },
                      }));
                    }}
                  />
                  <ControlSlider
                    label="Frosting"
                    value={controls.liquidGlass.blurAmount}
                    min={0}
                    max={0.65}
                    step={0.01}
                    display={`${Math.round((controls.liquidGlass.blurAmount / 0.65) * 100)}%`}
                    onChange={(v) => updateLiquidGlass("blurAmount", v)}
                  />
                </div>
              )}

              <div className="flex items-center gap-2 rounded-full border border-white/90 bg-white/88 px-3 py-1.5 text-[11.5px] font-semibold text-ink shadow-[0_6px_18px_-10px_rgba(17,17,19,0.16)]">
                <span>{activeTheme.label}</span>
                <span className="text-ink-muted">·</span>
                <span className="capitalize text-ink-secondary">
                  {activeLayout === "liquid-glass" ? "Liquid Glass" : activeLayout}
                </span>
                {hasAnimation && (
                  <>
                    <span className="text-ink-muted">·</span>
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      aria-label={playing ? "Pause animation" : "Play animation"}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-brand-tint px-2 py-0.5 text-[10.5px] font-bold text-brand-ink"
                    >
                      {playing ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                      <span>{playing ? "Live" : "Paused"}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Modular Tabbed Controls */}
          <div className="flex flex-col gap-4 px-2.5 py-4 sm:gap-5 sm:px-[clamp(18px,2.8vw,36px)] sm:py-6">
            {/* Compact Featured Review Bar */}
            {reviews.length > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-[18px] border border-black/[0.06] bg-white/75 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-semibold text-ink-muted">
                    Source review
                  </span>
                  <span className="block truncate text-[13px] font-bold text-ink">
                    {activeReview
                      ? `${formatDisplayAuthor(activeReview.author_name, abbreviate)} · ${activeReview.rating}★`
                      : "Select a review"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-full bg-black/[0.055] px-3 text-[11.5px] font-semibold text-ink transition-colors hover:bg-black/[0.1]"
                >
                  <span>Change</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Studio Control Tabs — SaySo brand-tint active state, labels always visible */}
            <div
              role="tablist"
              aria-label="Studio controls"
              className="grid grid-cols-4 gap-1 rounded-full bg-black/[0.045] p-1"
            >
              {TABS.map((t) => {
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(t.key)}
                    className={cn(
                      "relative inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-[12px] font-semibold transition-colors",
                      active ? "text-brand-ink" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="studio-control-tab"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-brand-tint shadow-[0_1px_4px_rgba(217,38,50,0.12)]"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1">
                      {t.icon}
                      <span>{t.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Hidden file input shared by Themes & Control tabs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleBgUpload}
            />

            {/* Tab Content Panel */}
            <div className="min-h-[260px] flex-1">
              {activeTab === "themes" && (
                <div className="flex flex-col gap-3.5">
                  {/* Category filter chips */}
                  <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
                    {STUDIO_THEME_CATEGORIES.map((cat) => {
                      const active = themeCategory === cat.key;
                      return (
                        <button
                          key={cat.key}
                          type="button"
                          onClick={() => setThemeCategory(cat.key)}
                          className={cn(
                            "shrink-0 cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors",
                            active
                              ? "bg-brand-tint text-brand-ink"
                              : "bg-black/[0.04] text-ink-secondary hover:bg-black/[0.075]",
                          )}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Theme Swatch Grid — roomy 4-col desktop grid so full theme names read cleanly */}
                  <div className="grid max-h-[272px] grid-cols-3 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-4">
                    {filteredThemes.map((t) => {
                      const active = t.key === themeKey;
                      const isCustom = t.key === "custom-photo";
                      const previewImg = isCustom ? controls.customBgImage : t.bgImage;
                      return (
                        <button
                          key={t.key}
                          type="button"
                          title={t.label}
                          aria-pressed={active}
                          onClick={() => handleSelectTheme(t.key)}
                          className={cn(
                            "group relative flex aspect-[3/4] cursor-pointer flex-col justify-end overflow-hidden rounded-[14px] p-1.5 text-left transition-all duration-150",
                            active
                              ? "shadow-[0_10px_22px_-8px_rgba(17,17,19,0.45)] ring-2 ring-ink ring-offset-2 ring-offset-[#f8f9fc]"
                              : isCustom
                                ? "border border-dashed border-ink/35 hover:-translate-y-0.5 hover:border-ink hover:shadow-md"
                                : "border border-black/[0.08] hover:-translate-y-0.5 hover:shadow-md",
                          )}
                          style={{ background: t.cssBackground }}
                        >
                          {previewImg && (
                            <img
                              src={previewImg}
                              alt=""
                              loading="lazy"
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          )}
                          {isCustom && !previewImg && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 flex items-center justify-center pb-3 text-white/90"
                            >
                              <ImagePlus className="h-5 w-5" />
                            </span>
                          )}
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
                          />
                          {isCustom && (
                            <span className="absolute top-1.5 left-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[7.5px] font-bold text-ink shadow-sm">
                              {previewImg ? "EDIT" : "OWN"}
                            </span>
                          )}
                          {!isCustom && t.defaultAnimation && t.defaultAnimation !== "none" && (
                            <span className="absolute top-1.5 left-1.5 rounded-full bg-black/55 px-1.5 py-0.5 text-[8px] font-bold text-white backdrop-blur-sm">
                              GIF
                            </span>
                          )}
                          {active && (
                            <span className="absolute top-1.5 right-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-brand text-white shadow">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                          <span className="relative z-10 line-clamp-1 text-[10.5px] leading-tight font-bold text-white drop-shadow">
                            {isCustom ? "Custom" : t.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Custom Photo & Contrast Controls right below the grid */}
                  {(themeKey === "custom-photo" || controls.customBgImage) && (
                    <div className="flex flex-col gap-3 rounded-[18px] border border-black/[0.08] bg-white/80 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-ink">
                          {controls.customBgImage ? "Custom photo options" : "Upload your background"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-white hover:bg-ink/90"
                          >
                            <ImagePlus className="h-3 w-3" />
                            <span>{controls.customBgImage ? "Replace" : "Choose image"}</span>
                          </button>
                          {controls.customBgImage && (
                            <button
                              type="button"
                              onClick={() =>
                                setControls((p) => ({
                                  ...p,
                                  customBgImage: null,
                                  bgBlur: 0,
                                  bgZoom: 1,
                                  overlayDarkness: 0.25,
                                }))
                              }
                              className="inline-flex cursor-pointer items-center rounded-full bg-black/[0.06] p-1.5 text-ink-muted hover:text-ink"
                              title="Remove photo"
                              aria-label="Remove photo"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <ControlSlider
                          label="Overlay"
                          value={controls.overlayDarkness}
                          min={0}
                          max={0.85}
                          step={0.05}
                          display={`${Math.round(controls.overlayDarkness * 100)}%`}
                          onChange={(v) => updateControl("overlayDarkness", v)}
                        />
                        <ControlSlider
                          label="Photo blur"
                          value={controls.bgBlur}
                          min={0}
                          max={24}
                          step={1}
                          display={`${controls.bgBlur}px`}
                          onChange={(v) => updateControl("bgBlur", v)}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10.5px] font-semibold text-ink-muted">Tint</span>
                          {OVERLAY_TINTS.map((tint) => {
                            const active = controls.overlayTint === tint.key;
                            return (
                              <button
                                key={tint.key}
                                type="button"
                                title={`${tint.label} overlay`}
                                onClick={() => {
                                  setControls((p) => ({
                                    ...p,
                                    overlayTint: tint.key,
                                    overlayDarkness: Math.max(p.overlayDarkness, 0.25),
                                    textTone: tint.key === "white" ? "dark" : "light",
                                    customTextColor: null,
                                  }));
                                }}
                                style={{ backgroundColor: tint.swatch }}
                                className={cn(
                                  "h-5 w-5 cursor-pointer rounded-full border border-black/20 transition-transform hover:scale-110",
                                  active && "ring-2 ring-ink ring-offset-1",
                                )}
                              />
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="mr-0.5 text-[10.5px] font-semibold text-ink-muted">
                            Text
                          </span>
                          {(["auto", "light", "dark"] as StudioTextTone[]).map((tone) => (
                            <button
                              key={tone}
                              type="button"
                              onClick={() =>
                                setControls((p) => ({
                                  ...p,
                                  textTone: tone,
                                  customTextColor: null,
                                }))
                              }
                              className={cn(
                                "cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold capitalize transition-colors",
                                controls.textTone === tone && !controls.customTextColor
                                  ? "bg-ink text-white"
                                  : "bg-black/[0.055] text-ink-secondary hover:bg-black/[0.1]",
                              )}
                            >
                              {tone === "light" ? "White" : tone}
                            </button>
                          ))}
                        </div>
                      </div>

                      {controls.customBgImage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2">
                          <div className="flex items-center gap-1">
                            <span className="mr-0.5 text-[10.5px] font-semibold text-ink-muted">
                              Crop
                            </span>
                            {(["top", "center", "bottom"] as StudioBgPosition[]).map((pos) => (
                              <button
                                key={pos}
                                type="button"
                                onClick={() => updateControl("bgPosition", pos)}
                                className={cn(
                                  "cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold capitalize",
                                  controls.bgPosition === pos
                                    ? "bg-ink text-white"
                                    : "bg-black/[0.055] text-ink-secondary",
                                )}
                              >
                                {pos}
                              </button>
                            ))}
                          </div>
                          <div className="w-[120px]">
                            <ControlSlider
                              label="Zoom"
                              value={controls.bgZoom}
                              min={1}
                              max={1.5}
                              step={0.05}
                              display={`${controls.bgZoom.toFixed(2)}×`}
                              onChange={(v) => updateControl("bgZoom", v)}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "layout" && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {STUDIO_LAYOUT_LIST.map((item) => {
                      const active = activeLayout === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setLayoutOverride(item.key)}
                          className={cn(
                            "flex cursor-pointer items-center gap-2.5 rounded-[16px] border p-2.5 text-left transition-colors",
                            active
                              ? "border-brand/30 bg-brand-tint text-brand-ink shadow-sm"
                              : "border-black/[0.07] bg-white/85 text-ink hover:bg-white",
                          )}
                        >
                          <LayoutMiniIcon layout={item.key} />
                          <div className="min-w-0">
                            <span className="block truncate text-[12px] font-bold">
                              {item.label}
                            </span>
                            <span
                              className={cn(
                                "block truncate text-[10px]",
                                active ? "text-brand-ink/75" : "text-ink-muted",
                              )}
                            >
                              {item.hint}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Story Type Pills */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[11.5px] font-semibold text-ink-muted">Story preset</span>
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
                              "cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all",
                              active
                                ? "border text-white shadow-sm"
                                : "border border-black/[0.07] bg-white/85 text-ink-secondary hover:bg-white",
                            )}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Accent Color */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11.5px] font-semibold text-ink-muted">
                        Brand accent
                      </span>
                      <div className="flex items-center gap-2">
                        {ACCENT_LIST.map((sw) => {
                          const active = accentKey === sw.key;
                          return (
                            <button
                              key={sw.key}
                              type="button"
                              title={sw.label}
                              onClick={() => {
                                setAccentKey(sw.key);
                                persistDraft({ accent: sw.key });
                              }}
                              style={{
                                backgroundColor: sw.main,
                                boxShadow: active
                                  ? `0 0 0 2px #f8f9fc, 0 0 0 3.5px ${sw.main}`
                                  : "0 0 0 1px rgba(17,17,19,0.14)",
                              }}
                              className="h-5 w-5 cursor-pointer rounded-full transition-transform hover:scale-110"
                            />
                          );
                        })}
                      </div>
                    </div>
                    {business && !isDefaultAccent && (
                      <button
                        type="button"
                        onClick={() => void updateBusinessSettings({ accent_color: accentKey })}
                        className="cursor-pointer text-[11.5px] font-semibold text-brand hover:underline"
                      >
                        Set default
                      </button>
                    )}
                  </div>

                  {/* Real WebGL Liquid Glass Shader Controls (visible only when mode is active) */}
                  {activeLayout === "liquid-glass" && (
                    <div className="flex flex-col gap-3 rounded-[18px] border border-brand/15 bg-brand-tint/35 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-brand-ink">
                          <Droplets className="h-3.5 w-3.5" />
                          <span>Liquid Glass (WebGL)</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateLiquidGlass("floating", !controls.liquidGlass.floating)
                            }
                            className={cn(
                              "cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-colors",
                              controls.liquidGlass.floating
                                ? "bg-brand-tint text-brand-ink ring-1 ring-brand/25"
                                : "bg-white/80 text-ink-secondary",
                            )}
                          >
                            {controls.liquidGlass.floating ? "Draggable" : "Locked"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateControl("liquidGlass", DEFAULT_LIQUID_GLASS_CONTROLS)
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold text-ink-muted hover:text-ink"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                        <ControlSlider
                          label="Depth"
                          value={controls.liquidGlass.zRadius}
                          min={6}
                          max={30}
                          step={1}
                          display={`${controls.liquidGlass.zRadius}px`}
                          onChange={(v) => updateLiquidGlass("zRadius", v)}
                        />
                        <ControlSlider
                          label="Frosting"
                          value={controls.liquidGlass.blurAmount}
                          min={0}
                          max={0.65}
                          step={0.01}
                          display={`${Math.round((controls.liquidGlass.blurAmount / 0.65) * 100)}%`}
                          onChange={(v) => updateLiquidGlass("blurAmount", v)}
                        />
                        <ControlSlider
                          label="Refraction"
                          value={controls.liquidGlass.refraction}
                          min={0}
                          max={1.2}
                          step={0.05}
                          display={controls.liquidGlass.refraction.toFixed(2)}
                          onChange={(v) => updateLiquidGlass("refraction", v)}
                        />
                        <ControlSlider
                          label="Chromatic"
                          value={controls.liquidGlass.chromAberration}
                          min={0}
                          max={0.3}
                          step={0.01}
                          display={controls.liquidGlass.chromAberration.toFixed(2)}
                          onChange={(v) => updateLiquidGlass("chromAberration", v)}
                        />
                        <ControlSlider
                          label="Edge glow"
                          value={controls.liquidGlass.edgeHighlight}
                          min={0}
                          max={1}
                          step={0.05}
                          display={`${Math.round(controls.liquidGlass.edgeHighlight * 100)}%`}
                          onChange={(v) => updateLiquidGlass("edgeHighlight", v)}
                        />
                        <ControlSlider
                          label="Specular"
                          value={controls.liquidGlass.specular}
                          min={0}
                          max={0.6}
                          step={0.02}
                          display={`${Math.round((controls.liquidGlass.specular / 0.6) * 100)}%`}
                          onChange={(v) => updateLiquidGlass("specular", v)}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-[11px] font-semibold text-ink-secondary">
                          Lens shape
                        </span>
                        <div className="inline-flex items-center gap-1 rounded-full bg-white/80 p-0.5">
                          {(
                            [
                              { v: 0, label: "Pill" },
                              { v: 1, label: "Dome" },
                            ] as const
                          ).map((mode) => (
                            <button
                              key={mode.v}
                              type="button"
                              onClick={() => updateLiquidGlass("bevelMode", mode.v)}
                              className={cn(
                                "cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-colors",
                                controls.liquidGlass.bevelMode === mode.v
                                  ? "bg-brand-tint text-brand-ink"
                                  : "text-ink-muted hover:text-ink",
                              )}
                            >
                              {mode.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "customize" && (
                <div className="flex max-h-[300px] flex-col gap-4 overflow-y-auto pr-1.5">
                  {/* Font + Alignment */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-ink-muted">Typography</span>
                      <div className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.06] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateControl("textAlign", "left")}
                          className={cn(
                            "cursor-pointer rounded-full p-1",
                            controls.textAlign === "left" ? "bg-white text-ink shadow-sm" : "text-ink-muted",
                          )}
                          aria-label="Align left"
                        >
                          <AlignLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateControl("textAlign", "center")}
                          className={cn(
                            "cursor-pointer rounded-full p-1",
                            controls.textAlign === "center" ? "bg-white text-ink shadow-sm" : "text-ink-muted",
                          )}
                          aria-label="Align center"
                        >
                          <AlignCenter className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {STUDIO_FONT_LIST.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => updateControl("fontPreset", f.key)}
                          className={cn(
                            "cursor-pointer rounded-[12px] border px-2 py-2 text-[11.5px] font-semibold transition-colors",
                            controls.fontPreset === f.key
                              ? "border-brand/30 bg-brand-tint text-brand-ink"
                              : "border-black/[0.07] bg-white/85 text-ink hover:bg-white",
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sliders */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <ControlSlider
                      label="Text size"
                      value={controls.fontScale}
                      min={0.8}
                      max={1.25}
                      step={0.02}
                      display={`${Math.round(controls.fontScale * 100)}%`}
                      onChange={(v) => updateControl("fontScale", v)}
                    />
                    <ControlSlider
                      label="Padding"
                      value={controls.paddingScale}
                      min={0.78}
                      max={1.22}
                      step={0.02}
                      display={`${Math.round(controls.paddingScale * 100)}%`}
                      onChange={(v) => updateControl("paddingScale", v)}
                    />
                    <ControlSlider
                      label="Glass blur"
                      value={controls.cardBlur}
                      min={0}
                      max={48}
                      step={2}
                      display={`${controls.cardBlur}px`}
                      onChange={(v) => updateControl("cardBlur", v)}
                    />
                    <ControlSlider
                      label="Card opacity"
                      value={controls.cardOpacity}
                      min={0.25}
                      max={1}
                      step={0.05}
                      display={`${Math.round(controls.cardOpacity * 100)}%`}
                      onChange={(v) => updateControl("cardOpacity", v)}
                    />
                    <ControlSlider
                      label="Corner radius"
                      value={controls.cardRadius}
                      min={10}
                      max={58}
                      step={2}
                      display={`${controls.cardRadius}px`}
                      onChange={(v) => updateControl("cardRadius", v)}
                    />
                    <ControlSlider
                      label="Film grain"
                      value={controls.grainOverride ? controls.grainAmount : activeTheme.grainOpacity}
                      min={0}
                      max={0.14}
                      step={0.005}
                      display={`${Math.round((controls.grainOverride ? controls.grainAmount : activeTheme.grainOpacity) * 100)}%`}
                      onChange={(v) =>
                        setControls((p) => ({ ...p, grainOverride: true, grainAmount: v }))
                      }
                    />
                    <ControlSlider
                      label="Overlay"
                      value={controls.overlayDarkness}
                      min={0}
                      max={0.85}
                      step={0.05}
                      display={`${Math.round(controls.overlayDarkness * 100)}%`}
                      onChange={(v) => updateControl("overlayDarkness", v)}
                    />
                    <ControlSlider
                      label="Photo blur"
                      value={controls.bgBlur}
                      min={0}
                      max={24}
                      step={1}
                      display={`${controls.bgBlur}px`}
                      onChange={(v) => updateControl("bgBlur", v)}
                    />
                    {activeLayout === "polaroid" && (
                      <ControlSlider
                        label="Polaroid tilt"
                        value={controls.polaroidTilt}
                        min={-4}
                        max={4}
                        step={0.2}
                        display={`${controls.polaroidTilt.toFixed(1)}°`}
                        onChange={(v) => updateControl("polaroidTilt", v)}
                      />
                    )}
                  </div>

                  {/* Text Color Override */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-ink-muted">Text color</span>
                      <div className="flex items-center gap-1">
                        {(["auto", "light", "dark"] as StudioTextTone[]).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() =>
                              setControls((p) => ({
                                ...p,
                                textTone: tone,
                                customTextColor: null,
                              }))
                            }
                            className={cn(
                              "cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold capitalize",
                              controls.textTone === tone && !controls.customTextColor
                                ? "bg-ink text-white"
                                : "bg-black/[0.055] text-ink-secondary",
                            )}
                          >
                            {tone === "light" ? "White" : tone}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {QUICK_TEXT_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          title={`Text color ${hex}`}
                          onClick={() => updateControl("customTextColor", hex)}
                          style={{ backgroundColor: hex }}
                          className={cn(
                            "h-6 w-6 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-110",
                            controls.customTextColor === hex && "ring-2 ring-ink ring-offset-1",
                          )}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Pick custom text color"
                        value={controls.customTextColor ?? "#ffffff"}
                        onChange={(e) => updateControl("customTextColor", e.target.value)}
                        className="h-6 w-6 cursor-pointer overflow-hidden rounded-full border border-black/15 bg-transparent p-0"
                      />
                    </div>
                  </div>

                  {/* Star Color */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11.5px] font-semibold text-ink-muted">Star color</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {QUICK_STAR_SWATCHES.map((sw) => {
                        const active = controls.starColorOverride === sw.value;
                        return (
                          <button
                            key={sw.label}
                            type="button"
                            title={sw.label}
                            onClick={() => updateControl("starColorOverride", sw.value)}
                            className={cn(
                              "h-6 cursor-pointer rounded-full border text-[10px] font-bold transition-transform hover:scale-105",
                              sw.value === null
                                ? "px-2.5 bg-white text-ink border-black/15"
                                : "w-6 border-black/15",
                              active && "ring-2 ring-ink ring-offset-1",
                            )}
                            style={sw.value ? { backgroundColor: sw.value } : undefined}
                          >
                            {sw.value === null ? "Auto" : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Background Color or Photo Upload */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-ink-muted">
                        Custom backdrop
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-black/[0.03]"
                        >
                          <ImagePlus className="h-3 w-3" />
                          <span>Upload photo</span>
                        </button>
                        {(controls.customBgImage || controls.customBgColor) && (
                          <button
                            type="button"
                            onClick={() =>
                              setControls((p) => ({
                                ...p,
                                customBgImage: null,
                                customBgColor: null,
                                overlayDarkness: 0,
                              }))
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/[0.06] p-1 text-ink-muted hover:text-ink"
                            title="Clear custom backdrop"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {QUICK_BG_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            setControls((p) => ({ ...p, customBgColor: hex, customBgImage: null }))
                          }
                          style={{ backgroundColor: hex }}
                          className={cn(
                            "h-6 w-6 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-110",
                            controls.customBgColor === hex && "ring-2 ring-ink ring-offset-1",
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Element Visibility Toggles */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[11.5px] font-semibold text-ink-muted">
                      Show / hide elements
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <ToggleChip
                        label="Shop"
                        active={controls.showShopRow}
                        onToggle={() => updateControl("showShopRow", !controls.showShopRow)}
                      />
                      <ToggleChip
                        label="Tag"
                        active={controls.showTag}
                        onToggle={() => updateControl("showTag", !controls.showTag)}
                      />
                      <ToggleChip
                        label="Stars"
                        active={controls.showStars}
                        onToggle={() => updateControl("showStars", !controls.showStars)}
                      />
                      <ToggleChip
                        label="Author"
                        active={controls.showAuthor}
                        onToggle={() => updateControl("showAuthor", !controls.showAuthor)}
                      />
                      <ToggleChip
                        label="Google label"
                        active={controls.showVerifiedLine}
                        onToggle={() =>
                          updateControl("showVerifiedLine", !controls.showVerifiedLine)
                        }
                      />
                      <ToggleChip
                        label="SaySo mark"
                        active={controls.showSaySoBadge}
                        onToggle={() => updateControl("showSaySoBadge", !controls.showSaySoBadge)}
                      />
                    </div>
                  </div>

                  {/* Manual Text Overrides */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={controls.customTag}
                      onChange={(e) => updateControl("customTag", e.target.value)}
                      placeholder={`Tag: ${tplMeta.tag}`}
                      className="rounded-[12px] border border-black/[0.09] bg-white/85 px-3 py-2 text-[12px] text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                    />
                    <input
                      type="text"
                      value={controls.customAuthor}
                      onChange={(e) => updateControl("customAuthor", e.target.value)}
                      placeholder={`Author: ${displayAuthor}`}
                      className="rounded-[12px] border border-black/[0.09] bg-white/85 px-3 py-2 text-[12px] text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={controls.customQuote}
                      onChange={(e) => updateControl("customQuote", e.target.value)}
                      placeholder="Optional custom caption / quote override…"
                      className="rounded-[12px] border border-black/[0.09] bg-white/85 px-3 py-2 text-[12px] text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none sm:col-span-2"
                    />
                  </div>

                  {/* Logo Tone + Reset */}
                  <div className="flex items-center justify-between gap-2 pb-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-ink-muted">Logo</span>
                      {(["auto", "white", "black", "red"] as const).map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => updateControl("logoTone", tone)}
                          className={cn(
                            "cursor-pointer rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize",
                            controls.logoTone === tone
                              ? "bg-ink text-white"
                              : "bg-black/[0.05] text-ink-secondary",
                          )}
                        >
                          {tone}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setControls(DEFAULT_STUDIO_CONTROLS);
                        setLayoutOverride(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-semibold text-ink-muted hover:text-ink"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "animate" && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {STUDIO_ANIMATION_LIST.map((anim) => {
                      const active = controls.animation === anim.key;
                      return (
                        <button
                          key={anim.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            updateControl("animation", anim.key);
                            if (anim.key !== "none") setPlaying(true);
                          }}
                          className={cn(
                            "flex cursor-pointer flex-col items-center gap-1 rounded-[16px] border px-2 py-2.5 text-center transition-colors",
                            active
                              ? "border-brand/30 bg-brand-tint text-brand-ink shadow-sm"
                              : "border-black/[0.07] bg-white/85 text-ink hover:bg-white",
                          )}
                        >
                          <span className="text-[16px] leading-none">{anim.emoji}</span>
                          <span className="text-[11px] font-bold">{anim.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <ControlSlider
                      label="Speed"
                      value={controls.animationSpeed}
                      min={0.6}
                      max={1.8}
                      step={0.1}
                      display={`${controls.animationSpeed.toFixed(1)}×`}
                      onChange={(v) => updateControl("animationSpeed", v)}
                    />
                    <ControlSlider
                      label="Intensity"
                      value={controls.animationIntensity}
                      min={0.4}
                      max={1.5}
                      step={0.1}
                      display={`${Math.round(controls.animationIntensity * 100)}%`}
                      onChange={(v) => updateControl("animationIntensity", v)}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-[16px] border border-black/[0.06] bg-white/75 px-3.5 py-2.5">
                    <div className="flex flex-col">
                      <span className="text-[12px] font-bold text-ink">GIF Quality</span>
                      <span className="text-[10.5px] text-ink-muted">
                        Encoded on-device with gifenc
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] p-0.5">
                      {(["compact", "balanced", "crisp"] as GifQualityPreset[]).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => updateControl("gifQuality", q)}
                          className={cn(
                            "cursor-pointer rounded-full px-2.5 py-1 text-[10.5px] font-bold capitalize transition-colors",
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
              )}
            </div>

            {/* Export Action Bar */}
            <div className="flex flex-col gap-2.5 border-t border-black/[0.06] pt-3.5">
              {gifProgress !== null && (
                <div className="flex items-center gap-2.5 px-1">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.08]">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-150"
                      style={{ width: `${Math.round(gifProgress * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-bold text-ink-muted">
                    {Math.round(gifProgress * 100)}%
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleDownloadImage()}
                  className="btn-bevel-glass inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  <span>{format === "jpeg" ? "Save JPG" : "Save PNG"}</span>
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleExportGif()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-brand/20 bg-brand-tint text-[13px] font-semibold text-brand-ink transition-transform hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-60"
                >
                  <Film className="h-4 w-4" />
                  <span>{gifProgress !== null ? "Encoding…" : "Save GIF"}</span>
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleShare()}
                  className="btn-bevel-primary inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.97] disabled:opacity-60"
                >
                  <Share className="h-4 w-4" />
                  <span>Share</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-ink-muted">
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
                        "cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold uppercase transition-colors",
                        format === fmt ? "bg-brand-tint text-brand-ink" : "text-ink-muted hover:text-ink",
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
