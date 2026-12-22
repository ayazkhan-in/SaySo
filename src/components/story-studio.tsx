import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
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
import { renderStoryBlob } from "@/lib/story-canvas";
import { StickerText } from "@/components/effects/sticker-text";
import { cn } from "@/lib/utils";

const RATIOS: { key: StoryRatio; glyphClass: string }[] = [
  { key: "9:16", glyphClass: "h-4 w-2.5" },
  { key: "4:5", glyphClass: "h-[15px] w-3" },
  { key: "1:1", glyphClass: "h-3.5 w-3.5" },
];

const SHOP_ICONS: Record<VerticalKey, ReactNode> = {
  cafe: <Coffee className="h-4 w-4" />,
  salon: <Scissors className="h-4 w-4" />,
  clinic: <ShieldCheck className="h-4 w-4" />,
  gym: <Dumbbell className="h-4 w-4" />,
  retail: <ShoppingBag className="h-4 w-4" />,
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
  const [accentKey, setAccentKey] = useState<AccentKey>("crimson");

  const vertical = VERTICALS[activeVertical];
  const tplMeta =
    STORY_TEMPLATE_LIST.find((t) => t.key === tplKey) ?? STORY_TEMPLATE_LIST[0]!;
  const accent = ACCENT_THEMES[accentKey];
  const isDark = tplMeta.dark;

  const storyCopy = vertical.stories[tplKey];
  const quote = storyCopy.quote;
  const stars = tplKey === "recap" ? vertical.stories.recap.stars : "★★★★★";
  const author = "author" in storyCopy ? storyCopy.author : `— ${vertical.name}`;

  const createStoryBlob = () =>
    renderStoryBlob({
      shopName: vertical.name,
      ratio,
      tag: tplMeta.tag,
      stars,
      quote,
      author,
      dark: isDark,
      accent,
    });

  const handleDownload = async () => {
    const blob = await createStoryBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sayso-${activeVertical}-${tplKey}-${ratio.replace(":", "x")}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast("Story PNG saved");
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
      <div className="mx-auto max-w-[1180px] px-[clamp(16px,4vw,32px)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end"
        >
          <div className="flex max-w-[660px] flex-col gap-3">
            <StickerText>
              <h2 className="text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.03] font-bold tracking-[-0.04em] text-balance text-ink">
                And when you spot a gem, share it in one tap.
              </h2>
            </StickerText>
            <p className="max-w-[48ch] text-[clamp(1.06rem,1.45vw,1.25rem)] leading-[1.52] text-pretty text-ink-secondary">
              Turn any standout review into a branded Story card—ready for Instagram, WhatsApp, or
              PNG download.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="glass mt-[clamp(28px,4vw,44px)] grid grid-cols-1 overflow-hidden rounded-[36px] p-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
        >
          {/* Left: Rich Studio Stage with Layered Frosted Backdrop + Accent Glow */}
          <div
            className="relative flex min-h-[420px] flex-col items-center justify-between gap-4 overflow-hidden rounded-[26px] border border-black/[0.04] px-4 py-5 sm:min-h-[500px] sm:gap-5 sm:px-5 sm:py-6"
            style={{
              background:
                "radial-gradient(circle at 18% 20%, rgba(255,255,255,0.95) 0%, transparent 48%), radial-gradient(circle at 86% 84%, rgba(210,218,236,0.5) 0%, transparent 52%), linear-gradient(145deg, #f3f4f8 0%, #e7e9f0 100%)",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle, ${accent.main}33 0%, transparent 68%)`,
              }}
              className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500"
            />

            {/* Aspect Ratio Segmented Control */}
            <div
              role="tablist"
              aria-label="Story aspect ratio"
              className="relative z-10 grid w-full max-w-[300px] grid-cols-3 gap-1 rounded-full border border-white/90 bg-white/88 p-1 shadow-[0_8px_22px_-12px_rgba(17,17,19,0.16)] backdrop-blur-sm"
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
                      "relative inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors duration-200",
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
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex w-full flex-1 items-center justify-center py-2"
            >
              <div
                className={cn(
                  "relative flex flex-col justify-between rounded-[28px] border p-5 shadow-[0_34px_70px_-20px_rgba(17,17,19,0.28),0_10px_24px_-12px_rgba(17,17,19,0.1)] transition-all duration-300 sm:p-6",
                  ratio === "9:16" && "aspect-[9/16] w-[min(100%,240px)] sm:w-[min(100%,266px)]",
                  ratio === "4:5" && "aspect-[4/5] w-[min(100%,284px)] sm:w-[min(100%,312px)]",
                  ratio === "1:1" && "aspect-square w-[min(100%,288px)] sm:w-[min(100%,316px)]",
                  isDark
                    ? "border-white/14 bg-ink text-white"
                    : "border-white bg-white text-ink",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      style={{
                        background: `linear-gradient(180deg, ${accent.main} 0%, ${accent.depth} 100%)`,
                      }}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                    >
                      {SHOP_ICONS[activeVertical]}
                    </span>
                    <span className="text-[12.5px] leading-[1.18] font-semibold">
                      {vertical.name}
                    </span>
                  </div>
                  <span
                    style={
                      isDark
                        ? { backgroundColor: "rgba(255,255,255,0.14)", color: "#FFFFFF" }
                        : { backgroundColor: accent.tint, color: accent.ink }
                    }
                    className="shrink-0 rounded-full px-2 py-1 text-center text-[10px] leading-tight font-semibold"
                  >
                    {tplMeta.label}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeVertical}-${tplKey}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col gap-3"
                  >
                    <div
                      style={{ color: accent.main }}
                      className="text-[17px] leading-none tracking-[2px]"
                    >
                      {stars}
                    </div>
                    <blockquote className="text-[clamp(1.12rem,2vw,1.32rem)] leading-[1.28] font-bold tracking-[-0.025em] text-pretty">
                      {quote}
                    </blockquote>
                    <span
                      className={cn(
                        "text-[13px] font-medium",
                        isDark ? "text-white/70" : "text-ink-muted",
                      )}
                    >
                      {author}
                    </span>
                  </motion.div>
                </AnimatePresence>

                <div
                  className={cn(
                    "flex items-center justify-between border-t pt-3 text-[11px] font-medium",
                    isDark
                      ? "border-white/14 text-white/65"
                      : "border-black/[0.08] text-ink-muted",
                  )}
                >
                  <span>Made with SaySo</span>
                  <span>Google Review</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right: Clean Studio Controls */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.58, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-center gap-6 px-[clamp(16px,3vw,36px)] py-7"
          >
            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-semibold text-ink-muted">Preview shop</span>
              <div className="no-scrollbar scroll-fade-right flex flex-nowrap gap-1.5 overflow-x-auto pr-6 pb-0.5 sm:flex-wrap sm:overflow-visible sm:pr-0">
                {VERTICAL_LIST.map((v) => {
                  const active = v.key === activeVertical;
                  return (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => onSelectVertical(v.key)}
                      className={cn(
                        "inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-all",
                        active
                          ? "bg-ink text-white"
                          : "border border-black/[0.08] bg-white/80 text-ink-secondary hover:bg-white",
                      )}
                    >
                      {SHOP_ICONS[v.key]}
                      <span>{v.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-semibold text-ink-muted">Template</span>
              <div role="group" aria-label="Story templates" className="no-scrollbar scroll-fade-right flex flex-nowrap gap-2 overflow-x-auto pr-6 pb-0.5 sm:flex-wrap sm:overflow-visible sm:pr-0">
                {STORY_TEMPLATE_LIST.map((tpl) => {
                  const active = tplKey === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTplKey(tpl.key)}
                      style={
                        active
                          ? {
                              background: `linear-gradient(180deg, ${accent.main} 0%, ${accent.depth} 100%)`,
                              borderColor: accent.depth,
                            }
                          : undefined
                      }
                      className={cn(
                        "min-h-[42px] shrink-0 cursor-pointer rounded-full px-4 text-[13.5px] font-semibold whitespace-nowrap transition-all duration-150",
                        active
                          ? "border text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_10px_22px_-10px_rgba(17,17,19,0.38)]"
                          : "border border-black/[0.08] bg-white/88 text-ink shadow-[inset_0_1px_0_#fff] hover:-translate-y-0.5 hover:bg-white",
                      )}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-[13px] font-semibold text-ink-muted">Brand accent</span>
              <div role="group" aria-label="Story accent color" className="flex items-center gap-3">
                {ACCENT_LIST.map((sw) => {
                  const active = accentKey === sw.key;
                  return (
                    <button
                      key={sw.key}
                      type="button"
                      aria-label={sw.label}
                      aria-pressed={active}
                      onClick={() => setAccentKey(sw.key)}
                      style={{
                        backgroundColor: sw.main,
                        boxShadow: active
                          ? `0 0 0 2.5px ${sw.main}, 0 0 0 5px rgba(255,255,255,0.95)`
                          : "0 0 0 1px rgba(17,17,19,0.14), 0 4px 10px -4px rgba(17,17,19,0.25)",
                      }}
                      className="h-[36px] w-[36px] cursor-pointer rounded-full border-2 border-white transition-transform duration-150 hover:scale-105"
                    />
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownload}
                className="btn-bevel-glass inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965]"
              >
                <Download className="h-[18px] w-[18px]" />
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="btn-bevel-primary inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965]"
              >
                <Share className="h-[18px] w-[18px]" />
                <span>Share</span>
              </button>
            </div>

            <div className="inline-flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
              <span className="inline-flex items-center gap-1 rounded-full bg-positive-bg px-2.5 py-1 text-[12px] font-semibold text-positive-ink">
                <ShieldCheck className="h-3.5 w-3.5" />
                Privacy safe
              </span>
              <span>First name + initial shown by default.</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
