import { memo, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "motion/react";
import {
  PulseScreen,
  ReviewsScreen,
  SearchScreen,
  StudioScreen,
} from "@/components/walkthrough-screens";
import type { VerticalKey } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";

interface WalkthroughStep {
  id: "search" | "pulse" | "reviews" | "story";
  index: string;
  label: string;
  title: string;
  description: string;
  primaryBadge: {
    title: string;
    detail: string;
  };
  secondaryBadge: string;
  accentGlow: string;
}

const STEPS: WalkthroughStep[] = [
  {
    id: "search",
    index: "01",
    label: "Search",
    title: "Find your shop once",
    description:
      "Search your exact Google listing to lock the right branch—no spreadsheets, no day-one Google OAuth hurdles.",
    primaryBadge: {
      title: "Verified Google listing",
      detail: "Canonical place ID locked",
    },
    secondaryBadge: "Zero login required to start",
    accentGlow: "rgba(217, 38, 50, 0.14)",
  },
  {
    id: "pulse",
    index: "02",
    label: "Pulse",
    title: "Instant sentiment pulse",
    description:
      "See your rating, positive share, and top praise or fix themes at a glance—calculated accurately from real review counts.",
    primaryBadge: {
      title: "83% positive sentiment",
      detail: "142 verified reviews synced",
    },
    secondaryBadge: "Updated automatically",
    accentGlow: "rgba(22, 163, 74, 0.14)",
  },
  {
    id: "reviews",
    index: "03",
    label: "Reviews",
    title: "Every review, organized",
    description:
      "Filter verified Google reviews by Loved, Mixed, or Fix so you always see the exact customer words behind every trend.",
    primaryBadge: {
      title: "Smart sentiment tags",
      detail: "Loved · Mixed · Fix",
    },
    secondaryBadge: "Direct quote evidence",
    accentGlow: "rgba(217, 119, 6, 0.14)",
  },
  {
    id: "story",
    index: "04",
    label: "Stories",
    title: "Straight to Instagram Stories",
    description:
      "Turn standout 5-star reviews into clean, privacy-safe Story cards. Pick a format, export a crisp PNG, or share in one tap.",
    primaryBadge: {
      title: "Ready to share",
      detail: "9:16 · 4:5 · 1:1 PNG",
    },
    secondaryBadge: "Privacy safe by default",
    accentGlow: "rgba(217, 38, 50, 0.16)",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

interface AppWalkthroughProps {
  activeVertical: VerticalKey;
}

export const AppWalkthrough = memo(function AppWalkthrough({ activeVertical }: AppWalkthroughProps) {
  const containerRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const clamped = Math.max(0, Math.min(0.999, latest));
    const nextIdx = Math.floor(clamped * STEPS.length);
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const step = STEPS[activeIndex] ?? STEPS[0]!;

  const jumpToStep = (idx: number) => {
    setActiveIndex(idx);
    const el = containerRef.current;
    if (!el || window.innerWidth < 1024) return;
    const totalScrollable = el.offsetHeight - window.innerHeight;
    const targetTop = el.offsetTop + (totalScrollable * (idx + 0.15)) / STEPS.length;
    window.scrollTo({ top: targetTop, behavior: "smooth" });
  };

  const renderScreen = () => {
    switch (step.id) {
      case "search":
        return <SearchScreen verticalKey={activeVertical} />;
      case "pulse":
        return <PulseScreen verticalKey={activeVertical} />;
      case "reviews":
        return <ReviewsScreen verticalKey={activeVertical} />;
      case "story":
        return <StudioScreen verticalKey={activeVertical} />;
    }
  };

  return (
    <section
      id="walkthrough"
      ref={containerRef}
      aria-label="SaySo app walkthrough"
      className="relative scroll-mt-20 py-[clamp(48px,7vw,96px)] lg:h-[360vh] lg:scroll-mt-0 lg:py-0"
    >
      <div className="relative mx-auto flex w-full max-w-[1160px] flex-col items-center justify-center px-[clamp(16px,4vw,32px)] lg:sticky lg:top-0 lg:h-[100svh] lg:pt-[76px] lg:pb-[44px]">
        {/* Dynamic soft glow reacting to the active app screen (no GPU blur pass) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[min(78vw,620px)] w-[min(78vw,620px)] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: `radial-gradient(circle, ${step.accentGlow} 0%, transparent 70%)`,
          }}
        />

        {/* Mobile/Tablet single-row segmented pill selector */}
        <div className="glass-pill mb-7 grid w-full max-w-[400px] grid-cols-4 gap-1 rounded-full p-1 lg:hidden">
          {STEPS.map((s, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpToStep(idx)}
                className={cn(
                  "flex min-h-[38px] cursor-pointer items-center justify-center rounded-full px-1.5 text-[12px] font-semibold whitespace-nowrap transition-all sm:text-[13px]",
                  active
                    ? "bg-ink text-white shadow-sm"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* 3-Column Stage — w-full guarantees equal 1fr side tracks so the phone stays dead-center */}
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-12">
          {/* Left Column: Index + Large Minimal Title + Short Copy */}
          <div className="order-2 flex min-h-[160px] w-full min-w-0 flex-col justify-center text-center lg:order-1 lg:text-left">
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.34, ease: EASE }}
                className="flex flex-col items-center gap-4 lg:items-start"
              >
                <div className="flex items-center gap-3 text-[13px] font-semibold tracking-[0.06em] text-ink-muted">
                  <span className="tabular text-brand">{step.index}</span>
                  <span aria-hidden="true" className="h-px w-10 bg-black/15" />
                  <span>{step.label}</span>
                </div>

                <h2 className="text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.04] font-bold tracking-[-0.04em] text-balance text-ink">
                  {step.title}
                </h2>

                <p className="max-w-[38ch] text-[clamp(1rem,1.25vw,1.15rem)] leading-[1.55] text-pretty text-ink-secondary">
                  {step.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Center Column: Sheer Frosted iPhone 16 Pro Frame — proud scale fitted cleanly inside 100svh */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="order-1 relative flex flex-col items-center lg:order-2"
          >
            <div className="phone-shell relative w-[min(90vw,344px)] min-w-[290px] rounded-[50px] p-[9px] sm:rounded-[54px] lg:w-[min(376px,calc((100svh-140px)*0.461))] lg:min-w-0">
              <div className="relative aspect-[393/852] w-full overflow-hidden rounded-[41px] border border-black/[0.06] bg-[#f4f5f8] sm:rounded-[45px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${step.id}-${activeVertical}`}
                    initial={{ opacity: 0, y: 12, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.985 }}
                    transition={{ duration: 0.28, ease: EASE }}
                    className="h-full w-full"
                  >
                    {renderScreen()}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Bottom 4-Segment Progress Indicator — positioned below frame on lg so the phone stays vertically centered */}
            <div
              role="tablist"
              aria-label="Walkthrough progress"
              className="mt-6 flex items-center justify-center gap-2 lg:absolute lg:top-[calc(100%+18px)] lg:mt-0"
            >
              {STEPS.map((s, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Step ${s.index}: ${s.title}`}
                    onClick={() => jumpToStep(idx)}
                    className={cn(
                      "relative h-[4px] cursor-pointer overflow-hidden rounded-full bg-black/15 transition-all duration-300 hover:bg-black/30",
                      active ? "w-10" : "w-7",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="walkthrough-active-progress"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-brand"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Right Column: Minimal Floating Glass Callout Chips */}
          <div className="order-3 hidden min-h-[160px] w-full min-w-0 flex-col items-start justify-center gap-3 lg:flex">
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: 18, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -12, scale: 0.97 }}
                transition={{ duration: 0.34, ease: EASE }}
                className="flex flex-col items-start gap-3"
              >
                <div className="glass-strong rounded-[20px] px-5 py-4">
                  <strong className="block text-[15px] font-bold tracking-[-0.015em] text-ink">
                    {step.primaryBadge.title}
                  </strong>
                  <span className="tabular mt-0.5 block text-[13px] font-medium text-ink-muted">
                    {step.primaryBadge.detail}
                  </span>
                </div>

                <div className="glass rounded-full px-4 py-2 text-[13px] font-semibold text-ink-secondary">
                  {step.secondaryBadge}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
});
