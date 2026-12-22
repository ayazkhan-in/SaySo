import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "motion/react";
import {
  Check,
  Clock,
  Coffee,
  Dumbbell,
  Flag,
  Home,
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
} from "lucide-react";
import { VERTICAL_LIST, VERTICALS, type VerticalKey } from "@/lib/sayso-data";
import { CursorText, HeadlineReviewPopups } from "@/components/effects/cursor-text";
import { HeroReviewBackdrop } from "@/components/hero-review-backdrop";
import { AnimatedMetric } from "@/components/animated-number";
import { cn } from "@/lib/utils";

const VERTICAL_ICONS: Record<VerticalKey, ReactNode> = {
  cafe: <Coffee className="h-[15px] w-[15px]" />,
  salon: <Scissors className="h-[15px] w-[15px]" />,
  clinic: <ShieldCheck className="h-[15px] w-[15px]" />,
  gym: <Dumbbell className="h-[15px] w-[15px]" />,
  retail: <ShoppingBag className="h-[15px] w-[15px]" />,
};

interface HeroSectionProps {
  activeVertical: VerticalKey;
  onSelectVertical: (key: VerticalKey) => void;
}

function readHeroViewport() {
  if (typeof window === "undefined") {
    return { isDesktop: false, reducedMotion: false };
  }
  return {
    isDesktop: window.matchMedia("(min-width: 768px)").matches,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

export function HeroSection({ activeVertical, onSelectVertical }: HeroSectionProps) {
  const data = VERTICALS[activeVertical];
  const [headlineHovered, setHeadlineHovered] = useState(false);
  const [initialViewport] = useState(readHeroViewport);
  const [isDesktop, setIsDesktop] = useState(initialViewport.isDesktop);
  const stageRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });
  const phoneY = useTransform(scrollYProgress, [0, 1], [18, -22]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Play the full-screen arched review stream as a splash, then clear the center as hero content enters
  const playSplash = initialViewport.isDesktop && !initialViewport.reducedMotion;
  const introOffset = playSplash ? 1.0 : 0;

  return (
    <section className="relative -mt-[66px] flex min-h-[100svh] items-center overflow-hidden pt-[calc(66px+clamp(28px,4vh,48px))] pb-[clamp(40px,6vh,72px)] md:-mt-[70px] md:pt-[calc(70px+clamp(36px,5vh,58px))]">
      {/* Unmounted on mobile (<768px) to keep old phones fast and clean */}
      {isDesktop && <HeroReviewBackdrop playSplash={playSplash} />}

      {/* Subtle reverse radial red glow anchored at the top edge (sits above the backdrop scrim for a seamless edge-to-edge wash) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[min(680px,82%)]"
        style={{
          background: [
            "radial-gradient(ellipse 90% 56% at 50% -14%, rgba(217,38,50,0.16) 0%, rgba(217,38,50,0.085) 34%, rgba(234,53,65,0.03) 58%, transparent 80%)",
            "radial-gradient(ellipse 52% 28% at 50% -8%, rgba(234,53,65,0.13) 0%, rgba(217,38,50,0.04) 55%, transparent 84%)",
          ].join(", "),
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <div className="grid grid-cols-1 items-center gap-[clamp(32px,5vw,56px)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
          {/* Left Copy Column — centered on mobile, balanced left on desktop */}
          <div className="relative flex min-w-0 flex-col items-center gap-[18px] text-center md:gap-6 lg:items-start lg:text-left">
            <div className="relative">
              <HeadlineReviewPopups active={headlineHovered} />
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.62, delay: introOffset, ease: [0.22, 1, 0.36, 1] }}
                onMouseEnter={() => setHeadlineHovered(true)}
                onMouseLeave={() => setHeadlineHovered(false)}
                className="text-[clamp(2.45rem,4.7vw,4.35rem)] leading-[1.06] font-bold tracking-[-0.045em] text-balance text-ink"
              >
                Know what guests{" "}
                <CursorText active={headlineHovered}>really</CursorText>{" "}
                think.
              </motion.h1>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: introOffset + 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[38ch] text-[clamp(1.06rem,1.45vw,1.25rem)] leading-[1.48] tracking-[-0.012em] text-pretty text-ink-secondary"
            >
              Turn Google reviews into clear insights and ready-to-share Stories.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.58, delay: introOffset + 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="mt-1 flex w-full max-w-[360px] flex-col gap-2.5 sm:max-w-none sm:w-auto sm:flex-row sm:gap-3 lg:justify-start"
            >
              <a
                href="#sentiment"
                className="btn-bevel-primary inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-7 text-[15.5px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] sm:min-h-[54px] sm:w-auto sm:text-[16px]"
              >
                <Sparkles className="h-[18px] w-[18px]" />
                <span>Explore sentiment</span>
              </a>
              <a
                href="#find-shop"
                className="btn-bevel-glass inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-7 text-[15.5px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] sm:min-h-[54px] sm:w-auto sm:text-[16px]"
              >
                <Search className="h-[18px] w-[18px]" />
                <span>Find your shop</span>
              </a>
            </motion.div>

            {/* Interactive Business Vertical Switcher — all 5 fit cleanly in one row on mobile */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.56, delay: introOffset + 0.2, ease: [0.22, 1, 0.36, 1] }}
              role="group"
              aria-label="Preview by business type"
              className="glass-pill no-scrollbar mt-1 flex w-full max-w-full flex-nowrap items-center justify-between gap-0.5 overflow-x-auto rounded-full p-1 sm:mt-2 sm:w-auto sm:justify-start sm:gap-1.5 sm:p-1.5"
            >
              {VERTICAL_LIST.map((item) => {
                const active = item.key === activeVertical;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectVertical(item.key)}
                    className={cn(
                      "inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full px-2 text-[11.5px] font-semibold whitespace-nowrap transition-all duration-200 sm:min-h-[40px] sm:gap-1.5 sm:px-3.5 sm:text-[13.5px]",
                      active
                        ? "bg-white text-ink shadow-[0_3px_10px_-4px_rgba(17,17,19,0.16),0_0_0_1px_rgba(17,17,19,0.05)]"
                        : "text-ink-muted hover:bg-white/60 hover:text-ink",
                    )}
                  >
                    <span className="hidden min-[360px]:inline-flex [&>svg]:h-[13px] [&>svg]:w-[13px] sm:[&>svg]:h-[15px] sm:[&>svg]:w-[15px]">
                      {VERTICAL_ICONS[item.key]}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </motion.div>
          </div>

          {/* Right Live App Phone Showcase */}
          <div ref={stageRef} className="relative flex items-center justify-center pt-2 pb-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute aspect-square w-[min(98%,520px)] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(217,38,50,0.09) 0%, rgba(253,236,236,0.24) 40%, rgba(253,236,236,0.06) 62%, transparent 76%)",
              }}
            />

            <motion.div
              style={{ y: phoneY }}
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.68, delay: introOffset + 0.12, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Interactive preview of the SaySo mobile app"
              className="phone-shell relative z-10 w-[min(90vw,344px)] min-w-[292px] rounded-[50px] p-[9px] sm:rounded-[54px] lg:w-[min(100%,352px)]"
            >
              <div className="flex min-h-[650px] w-full flex-col justify-between gap-2.5 overflow-hidden rounded-[41px] border border-black/[0.06] bg-[#f4f5f8] px-3 pt-3.5 pb-2.5 sm:aspect-[393/852] sm:min-h-0 sm:rounded-[45px]">
                {/* App Top Bar */}
                <div className="flex items-center justify-between gap-2.5 px-0.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="btn-bevel-primary inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full">
                      <MessageSquareText className="h-[18px] w-[18px]" />
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-[15px] font-bold tracking-[-0.02em] text-ink">
                        {data.name}
                      </span>
                      <span className="tabular whitespace-nowrap text-[11.5px] text-ink-muted">
                        {data.sub}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded-full border border-black/[0.08] bg-white/90 px-2.5 py-1.5 text-[11.5px] font-semibold whitespace-nowrap text-ink-muted">
                    {data.badge}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={data.key}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col gap-3"
                  >
                    {/* 2x2 Metric Grid */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex flex-col gap-1.5 rounded-[20px] border border-black/[0.06] bg-white/92 p-3 shadow-[inset_0_1px_0_#fff,0_4px_12px_-6px_rgba(17,17,19,0.06)]">
                        <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink-muted">
                          <span>Google Rating</span>
                          <Star className="h-[14px] w-[14px] fill-brand text-brand" />
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="tabular text-[24px] leading-none font-bold tracking-[-0.03em] text-ink">
                            <AnimatedMetric
                              value={data.rating}
                              immediate
                              delay={introOffset + 0.25}
                            />
                          </span>
                          <span className="tabular text-[11.5px] font-semibold text-positive-ink">
                            {data.ratingDelta}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 rounded-[20px] border border-black/[0.06] bg-white/92 p-3 shadow-[inset_0_1px_0_#fff,0_4px_12px_-6px_rgba(17,17,19,0.06)]">
                        <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink-muted">
                          <span>Total Reviews</span>
                          <MessageSquareText className="h-[14px] w-[14px] text-brand" />
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="tabular text-[24px] leading-none font-bold tracking-[-0.03em] text-ink">
                            <AnimatedMetric
                              value={data.count}
                              immediate
                              delay={introOffset + 0.3}
                            />
                          </span>
                          <span className="tabular text-[11.5px] font-semibold text-positive-ink">
                            {data.countDelta}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 rounded-[20px] border border-black/[0.06] bg-white/92 p-3 shadow-[inset_0_1px_0_#fff,0_4px_12px_-6px_rgba(17,17,19,0.06)]">
                        <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink-muted">
                          <span>Positive</span>
                          <ThumbsUp className="h-[14px] w-[14px] fill-positive-ink text-positive-ink" />
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="tabular text-[24px] leading-none font-bold tracking-[-0.03em] text-ink">
                            <AnimatedMetric
                              value={data.positiveLabel}
                              immediate
                              delay={introOffset + 0.35}
                            />
                          </span>
                          <span className="tabular text-[11.5px] font-semibold text-positive-ink">
                            {data.positiveCount}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 rounded-[20px] border border-black/[0.06] bg-white/92 p-3 shadow-[inset_0_1px_0_#fff,0_4px_12px_-6px_rgba(17,17,19,0.06)]">
                        <div className="flex items-center justify-between text-[11.5px] font-semibold text-ink-muted">
                          <span>Needs Fix</span>
                          <Flag className="h-[14px] w-[14px] fill-negative text-negative" />
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="tabular text-[24px] leading-none font-bold tracking-[-0.03em] text-ink">
                            <AnimatedMetric
                              value={data.fix}
                              immediate
                              delay={introOffset + 0.4}
                            />
                          </span>
                          <span className="tabular text-[11.5px] font-semibold text-negative">
                            {data.fixCount}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Themes Donut Card */}
                    <div className="flex flex-col gap-3 rounded-[22px] border border-black/[0.06] bg-white/92 p-3.5 shadow-[inset_0_1px_0_#fff,0_4px_12px_-6px_rgba(17,17,19,0.06)]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <svg viewBox="0 0 42 42" className="h-[50px] w-[50px] shrink-0" aria-hidden="true">
                            <circle
                              cx="21"
                              cy="21"
                              r="15.915"
                              fill="transparent"
                              stroke="#F2F2F7"
                              strokeWidth="5"
                            />
                            <motion.circle
                              cx="21"
                              cy="21"
                              r="15.915"
                              fill="transparent"
                              stroke="#D92632"
                              strokeWidth="5"
                              strokeDashoffset="25"
                              strokeLinecap="round"
                              initial={{ strokeDasharray: "0 100" }}
                              animate={{
                                strokeDasharray: `${data.positive} ${100 - data.positive}`,
                              }}
                              transition={{
                                duration: 0.85,
                                delay: introOffset + 0.26,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                            />
                            <text
                              x="21"
                              y="24"
                              textAnchor="middle"
                              fill="#111113"
                              fontSize="9"
                              fontWeight="700"
                            >
                              {data.donutLabel}
                            </text>
                          </svg>
                          <div>
                            <div className="text-[15.5px] leading-tight font-bold tracking-[-0.02em] text-ink">
                              Themes
                            </div>
                            <div className="text-[11.5px] text-ink-muted">
                              Share of Google Reviews
                            </div>
                          </div>
                        </div>
                        <span className="tabular rounded-full bg-brand-tint px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap text-brand-ink">
                          {data.totalChip}
                        </span>
                      </div>

                      <div className="flex flex-col gap-2.5">
                        {data.themes.map((theme, idx) => (
                          <div key={theme.label} className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2 text-[12.5px]">
                              <span className="flex items-center gap-2 font-medium text-ink">
                                <span
                                  className={cn(
                                    "inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[10px]",
                                    theme.tone === "negative"
                                      ? "bg-negative-bg text-negative-ink"
                                      : "bg-positive-bg text-positive-ink",
                                  )}
                                >
                                  {theme.tone === "negative" ? (
                                    <Clock className="h-[14px] w-[14px]" />
                                  ) : idx === 1 ? (
                                    <Smile className="h-[14px] w-[14px]" />
                                  ) : (
                                    <Check className="h-[14px] w-[14px]" strokeWidth={2.5} />
                                  )}
                                </span>
                                <span>{theme.label}</span>
                              </span>
                              <span className="tabular font-semibold text-ink">
                                <AnimatedMetric
                                  value={theme.pct}
                                  immediate
                                  delay={introOffset + 0.32 + idx * 0.08}
                                />
                              </span>
                            </div>
                            <div className="h-[7px] w-full overflow-hidden rounded-full bg-[#f2f2f7]">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: theme.width }}
                                transition={{
                                  duration: 0.78,
                                  delay: introOffset + 0.32 + idx * 0.08,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className="h-full rounded-full bg-brand"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Highlight Review Card */}
                    <div className="flex flex-col gap-2.5 rounded-[22px] border border-black/[0.06] bg-white/92 p-3.5 shadow-[inset_0_1px_0_#fff,0_4px_12px_-6px_rgba(17,17,19,0.06)]">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold",
                            data.highlightTone === "positive"
                              ? "bg-positive-bg text-positive-ink"
                              : "bg-brand-tint text-brand-ink",
                          )}
                        >
                          <Sparkles className="h-3 w-3" />
                          {data.highlightChip}
                        </span>
                        <span className="text-[11.5px] text-ink-muted">{data.author}</span>
                      </div>
                      <p className="text-[13.5px] leading-[1.44] font-medium tracking-[-0.01em] text-ink">
                        {data.quote}
                      </p>
                      <a
                        href="#studio"
                        className="btn-bevel-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97]"
                      >
                        <Share className="h-[16px] w-[16px]" />
                        <span>Create Instagram Story</span>
                      </a>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Floating App Bottom Nav */}
                {/* Compact Puffy App Bottom Nav */}
                <div
                  aria-hidden="true"
                  className="glass-pill mt-auto grid shrink-0 grid-cols-4 gap-0.5 rounded-full p-1"
                >
                  <span className="flex flex-col items-center gap-0.5 rounded-full bg-brand-tint py-1 text-[9.5px] font-semibold text-brand-ink">
                    <Home className="h-3.5 w-3.5" />
                    Home
                  </span>
                  <span className="flex flex-col items-center gap-0.5 rounded-full py-1 text-[9.5px] font-semibold text-ink-muted">
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Reviews
                  </span>
                  <span className="flex flex-col items-center gap-0.5 rounded-full py-1 text-[9.5px] font-semibold text-ink-muted">
                    <Sparkles className="h-3.5 w-3.5" />
                    Create
                  </span>
                  <span className="flex flex-col items-center gap-0.5 rounded-full py-1 text-[9.5px] font-semibold text-ink-muted">
                    <Store className="h-3.5 w-3.5" />
                    Profile
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
