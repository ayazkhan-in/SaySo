import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  Check,
  Coffee,
  Download,
  Dumbbell,
  Scissors,
  Share,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import {
  ACCENT_LIST,
  ACCENT_THEMES,
  STORY_TEMPLATE_LIST,
  VERTICAL_LIST,
  VERTICALS,
  type AccentKey,
  type StoryRatio,
  type StoryTemplateKey,
  type VerticalKey,
} from "@/lib/sayso-data";
import {
  STORY_LAYOUT_LIST,
  STORY_THEME_LIST,
  STORY_THEMES,
  type StoryLayout,
  type StoryThemeKey,
} from "@/lib/story-themes";
import { renderStoryBlob } from "@/lib/story-canvas";
import { StoryCardPreview } from "@/components/story-card-preview";
import { StickerText } from "@/components/effects/sticker-text";
import { cn } from "@/lib/utils";

const RATIOS: { key: StoryRatio; glyphClass: string }[] = [
  { key: "9:16", glyphClass: "h-4 w-2.5" },
  { key: "4:5", glyphClass: "h-[15px] w-3" },
  { key: "1:1", glyphClass: "h-3.5 w-3.5" },
];

const SHOP_ICONS: Record<VerticalKey, ReactNode> = {
  cafe: <Coffee className="h-3.5 w-3.5" />,
  salon: <Scissors className="h-3.5 w-3.5" />,
  clinic: <ShieldCheck className="h-3.5 w-3.5" />,
  gym: <Dumbbell className="h-3.5 w-3.5" />,
  retail: <ShoppingBag className="h-3.5 w-3.5" />,
};

interface StoryStudioSectionProps {
  activeVertical: VerticalKey;
  onSelectVertical: (key: VerticalKey) => void;
  onToast: (msg: string) => void;
}

export function StoryStudioSection({
  activeVertical,
  onSelectVertical,
  onToast,
}: StoryStudioSectionProps) {
  const [ratio, setRatio] = useState<StoryRatio>("9:16");
  const [tplKey, setTplKey] = useState<StoryTemplateKey>("day");
  const [themeKey, setThemeKey] = useState<StoryThemeKey>("aurora");
  const [layoutOverride, setLayoutOverride] = useState<StoryLayout | null>(null);
  const [accentKey, setAccentKey] = useState<AccentKey>("crimson");
  const [useAccentStars, setUseAccentStars] = useState(false);

  const vertical = VERTICALS[activeVertical];
  const tplMeta =
    STORY_TEMPLATE_LIST.find((t) => t.key === tplKey) ?? STORY_TEMPLATE_LIST[0]!;
  const activeTheme = STORY_THEMES[themeKey] ?? STORY_THEMES.aurora;
  const activeLayout = layoutOverride ?? activeTheme.defaultLayout;
  const accent = ACCENT_THEMES[accentKey];

  const storyCopy = vertical.stories[tplKey];
  const quote = storyCopy.quote;
  const stars = tplKey === "recap" ? vertical.stories.recap.stars : "★★★★★";
  const author = "author" in storyCopy ? storyCopy.author : `— ${vertical.name}`;

  const handleSelectTheme = (nextKey: StoryThemeKey) => {
    setThemeKey(nextKey);
    // Reset layout override so the theme's curated default shines immediately
    setLayoutOverride(null);
  };

  const handleSelectTemplate = (nextTpl: StoryTemplateKey) => {
    setTplKey(nextTpl);
    if (nextTpl === "recap" && !activeTheme.isDarkBackdrop) {
      setThemeKey("solar");
      setLayoutOverride(null);
    }
  };

  const createStoryBlob = () =>
    renderStoryBlob({
      shopName: vertical.name,
      ratio,
      tag: tplMeta.tag,
      stars,
      quote,
      author,
      dark: activeTheme.isDarkBackdrop,
      accent,
      themeKey,
      layout: activeLayout,
      logoTone: "auto",
      useAccentStars,
    });

  const handleDownload = async () => {
    const blob = await createStoryBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sayso-${activeVertical}-${themeKey}-${tplKey}-${ratio.replace(":", "x")}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(`Saved ${activeTheme.label} Story PNG`);
  };

  const handleShare = async () => {
    const blob = await createStoryBlob();
    if (!blob) return;
    const file = new File([blob], "sayso-story.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${vertical.name} — SaySo Story` });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    onToast("Tap Save PNG on desktop to post your Story");
  };

  return (
    <section id="studio" className="scroll-mt-20 py-[clamp(56px,8.5vw,122px)]">
      <div className="mx-auto max-w-[1220px] px-[clamp(16px,4vw,32px)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end"
        >
          <div className="flex max-w-[680px] flex-col gap-3">
            <StickerText>
              <h2 className="text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.03] font-bold tracking-[-0.04em] text-balance text-ink">
                And when you spot a gem, share it in one tap.
              </h2>
            </StickerText>
            <p className="max-w-[52ch] text-[clamp(1.06rem,1.45vw,1.22rem)] leading-[1.52] text-pretty text-ink-secondary">
              Pick from 14 curated Story themes—aurora glass, film-grain gradients, and calm nature
              backdrops—each stamped with your brand and the SaySo mark.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.65, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="glass mt-[clamp(28px,4vw,44px)] grid grid-cols-1 overflow-hidden rounded-[36px] p-3 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)]"
        >
          {/* Left: Calm, Airy Live Story Preview Stage */}
          <div
            className="relative flex min-h-[540px] flex-col items-center justify-between gap-5 overflow-hidden rounded-[26px] border border-black/[0.05] px-5 py-6 sm:min-h-[620px]"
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
              className="pointer-events-none absolute top-1/2 left-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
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
                    onClick={() => setRatio(r.key)}
                    className={cn(
                      "relative inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-colors duration-200",
                      selected ? "text-ink" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {selected && (
                      <motion.span
                        layoutId="studio-ratio-pill"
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
                shopName={vertical.name}
                shopIcon={SHOP_ICONS[activeVertical]}
                ratio={ratio}
                tag={tplMeta.tag}
                stars={stars}
                quote={quote}
                author={author}
                themeKey={themeKey}
                layout={activeLayout}
                logoTone="auto"
                accentMain={accent.main}
                accentDepth={accent.depth}
                useAccentStars={useAccentStars}
                animKey={`${activeVertical}-${tplKey}-${themeKey}-${activeLayout}`}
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
                      selected
                        ? "bg-ink text-white shadow-sm"
                        : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Calm, Minimal Studio Controls */}
          <div className="flex flex-col justify-center gap-7 px-[clamp(20px,3.2vw,44px)] py-8">
            {/* 1. Compact Shop Switcher (subtle segmented track) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Preview shop"
                className="no-scrollbar inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-black/[0.045] p-1"
              >
                {VERTICAL_LIST.map((v) => {
                  const active = v.key === activeVertical;
                  return (
                    <button
                      key={v.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectVertical(v.key)}
                      className={cn(
                        "relative inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold whitespace-nowrap transition-colors",
                        active ? "text-ink" : "text-ink-muted hover:text-ink",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="studio-shop-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(17,17,19,0.12)]"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {SHOP_ICONS[v.key]}
                        <span>{v.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Pure Visual Theme Deck (all 14 themes, zero clutter) */}
            <div className="flex flex-col gap-3">
              <span className="text-[13px] font-bold tracking-[-0.01em] text-ink">
                {activeTheme.label}
              </span>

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

              <div className="flex items-center gap-2.5">
                <span className="text-[11.5px] font-medium text-ink-muted">Accent</span>
                <div role="group" aria-label="Story accent color" className="flex items-center gap-2.5">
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
            </div>

            {/* 4. Actions */}
            <div className="flex flex-col gap-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="btn-bevel-glass inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965]"
                >
                  <Download className="h-[17px] w-[17px]" />
                  <span>Save PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="btn-bevel-primary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965]"
                >
                  <Share className="h-[17px] w-[17px]" />
                  <span>Share</span>
                </button>
              </div>
              <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-positive-ink" />
                <span>Privacy safe · first name + initial only</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
