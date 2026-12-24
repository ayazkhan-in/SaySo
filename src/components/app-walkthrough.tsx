import { memo, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  PulseScreen,
  ReviewsScreen,
  SearchScreen,
  StudioScreen,
} from "@/components/walkthrough-screens";
import { SITE_EASE } from "@/components/scroll-primitives";
import { VERTICALS, type VerticalKey } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";

interface WalkthroughStep {
  id: "search" | "pulse" | "reviews" | "story";
  stepNum: number;
  label: string;
  title: string;
  description: string;
  primaryBadge: {
    title: string;
    detail: string;
  };
  secondaryBadge: string;
  accentGlow: string;
  accentDot: string;
}

const STEPS: WalkthroughStep[] = [
  {
    id: "search",
    stepNum: 1,
    label: "Search",
    title: "Find your shop",
    description:
      "Search your exact Google listing to lock the right branch—no spreadsheets, no day-one Google OAuth hurdles.",
    primaryBadge: {
      title: "Verified Google listing",
      detail: "Canonical place ID locked",
    },
    secondaryBadge: "Zero login required to start",
    accentGlow: "rgba(217, 38, 50, 0.14)",
    accentDot: "#D92632",
  },
  {
    id: "pulse",
    stepNum: 2,
    label: "Pulse",
    title: "Instant pulse",
    description:
      "See your rating, positive share, and top praise or fix themes at a glance—calculated accurately from real review counts.",
    primaryBadge: {
      title: "83% positive sentiment",
      detail: "142 verified reviews synced",
    },
    secondaryBadge: "Updated automatically",
    accentGlow: "rgba(22, 163, 74, 0.14)",
    accentDot: "#16A34A",
  },
  {
    id: "reviews",
    stepNum: 3,
    label: "Reviews",
    title: "Every review sorted",
    description:
      "Filter verified Google reviews by Loved, Mixed, or Fix so you always see the exact customer words behind every trend.",
    primaryBadge: {
      title: "Smart sentiment tags",
      detail: "Loved · Mixed · Fix",
    },
    secondaryBadge: "Direct quote evidence",
    accentGlow: "rgba(217, 119, 6, 0.14)",
    accentDot: "#D97706",
  },
  {
    id: "story",
    stepNum: 4,
    label: "Stories",
    title: "Share as Stories",
    description:
      "Turn standout 5-star reviews into clean, privacy-safe Story cards. Pick a format, export a crisp PNG, or share in one tap.",
    primaryBadge: {
      title: "Ready to share",
      detail: "9:16 · 4:5 · 1:1 PNG",
    },
    secondaryBadge: "Privacy safe by default",
    accentGlow: "rgba(217, 38, 50, 0.16)",
    accentDot: "#D92632",
  },
];

interface AppWalkthroughProps {
  activeVertical: VerticalKey;
}

/** Calm branded launch screen shown inside the phone while it expands from the bottom. */
function LaunchSplash({ verticalKey }: { verticalKey: VerticalKey }) {
  const shop = VERTICALS[verticalKey];
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-5 bg-[#f4f5f8] px-6 text-center">
      <div className="glass-strong flex h-[76px] w-[76px] items-center justify-center rounded-[24px]">
        <img src="/sayso-logo.svg" alt="" width={44} height={38} className="h-[36px] w-[42px]" />
      </div>
      <div className="flex flex-col items-center gap-1.5">
        <span className="text-[22px] font-bold tracking-[-0.035em] text-ink">SaySo</span>
        <span className="text-[12.5px] font-medium text-ink-muted">{shop.name}</span>
      </div>
      <div className="flex items-center gap-1.5 pt-2">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
        <span className="text-[11px] font-semibold text-ink-muted">Loading live pulse</span>
      </div>
    </div>
  );
}

export const AppWalkthrough = memo(function AppWalkthrough({ activeVertical }: AppWalkthroughProps) {
  const containerRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : false,
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Track section rising up from the bottom edge of the viewport to the top edge
  const { scrollYProgress: entryProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "start start"],
  });

  // Track sticky progression through the 4 interactive app steps + gentle exit close
  const { scrollYProgress: walkProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Expand stage sheet from bottom tray -> full screen (edge-to-edge) -> softly round on exit
  const sheetInsetTop = useTransform(entryProgress, [0, 0.88, 1], [6, 0.8, 0]);
  const sheetInsetX = useTransform(entryProgress, [0, 0.88, 1], [18, 1.2, 0]);
  const sheetRadius = useTransform(entryProgress, [0, 0.88, 1], [44, 24, 0]);

  const exitInsetTop = useTransform(walkProgress, [0.9, 1], [0, 2]);
  const exitInsetX = useTransform(walkProgress, [0.9, 1], [0, 3]);
  const exitInsetBottom = useTransform(walkProgress, [0.9, 1], [0, 2.5]);
  const exitRadius = useTransform(walkProgress, [0.9, 1], [0, 36]);

  const combinedTop = useTransform(() => sheetInsetTop.get() + exitInsetTop.get());
  const combinedX = useTransform(() => sheetInsetX.get() + exitInsetX.get());
  const combinedRadius = useTransform(() => Math.max(sheetRadius.get(), exitRadius.get()));

  const sheetClipPath = useMotionTemplate`inset(${combinedTop}% ${combinedX}% ${exitInsetBottom}% ${combinedX}% round ${combinedRadius}px)`;

  // Phone rises cleanly from bottom edge up to full center prominence during expansion
  const phoneRiseY = useTransform(entryProgress, [0, 0.98], [92, 0]);
  const phoneRiseScale = useTransform(entryProgress, [0, 0.98], [0.84, 1]);
  const phoneExitScale = useTransform(walkProgress, [0.9, 1], [1, 0.96]);
  const phoneFinalScale = useTransform(() => phoneRiseScale.get() * phoneExitScale.get());

  // Slight mobile rise effect without sticky lock
  const mobileScale = useTransform(entryProgress, [0, 0.85], [0.94, 1]);
  const mobileY = useTransform(entryProgress, [0, 0.85], [26, 0]);

  // Subtle vertical progress fill inside the walkthrough bar
  const progressBarScale = useTransform(walkProgress, [0, 0.9], [0, 1]);

  useMotionValueEvent(entryProgress, "change", (latest) => {
    if (!isDesktop) return;
    setIsExpanded((prev) => {
      if (latest >= 0.93) return true;
      if (latest <= 0.78) return false;
      return prev;
    });
  });

  useMotionValueEvent(walkProgress, "change", (latest) => {
    if (latest > 0.01 && !isExpanded) setIsExpanded(true);
    const clamped = Math.max(0, Math.min(0.999, latest / 0.9));
    const nextIdx = Math.floor(clamped * STEPS.length);
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const showDetails = reducedMotion || !isDesktop || isExpanded;
  const step = STEPS[activeIndex] ?? STEPS[0]!;

  const jumpToStep = (idx: number) => {
    setActiveIndex(idx);
    setIsExpanded(true);
    const el = containerRef.current;
    if (!el || window.innerWidth < 1024) return;
    const totalScrollable = el.offsetHeight - window.innerHeight;
    const targetTop = el.offsetTop + (totalScrollable * 0.9 * (idx + 0.16)) / STEPS.length;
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
      className="relative scroll-mt-16 overflow-x-clip px-[clamp(12px,3vw,20px)] py-[clamp(32px,6vw,72px)] lg:h-[420vh] lg:scroll-mt-0 lg:px-0 lg:py-0"
    >
      {/* Desktop: sticky full-viewport expanding stage. Mobile: clean elevated rounded card. */}
      <div className="relative mx-auto w-full lg:sticky lg:top-0 lg:h-[100svh]">
        <motion.div
          style={
            reducedMotion
              ? {}
              : isDesktop
                ? { clipPath: sheetClipPath }
                : { scale: mobileScale, y: mobileY }
          }
          className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[32px] border border-white/90 bg-[linear-gradient(180deg,#e4e7f0_0%,#eceff5_52%,#eef0f6_100%)] px-[clamp(16px,4vw,32px)] py-8 shadow-[inset_0_2px_1px_rgba(255,255,255,0.92),0_28px_72px_-32px_rgba(17,17,19,0.18)] lg:rounded-none lg:border-0 lg:pt-[76px] lg:pb-[44px] lg:shadow-none"
        >
          {/* Reactive ambient glow tied to the active app screen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -z-0 h-[min(86vw,760px)] w-[min(86vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background] duration-700"
            style={{
              background: `radial-gradient(circle, ${showDetails ? step.accentGlow : "rgba(217,38,50,0.12)"} 0%, transparent 68%)`,
            }}
          />

          {/* Subtle top tonal hairline visible while the sheet rises */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
          />

          {/* Mobile/Tablet single-row segmented pill selector */}
          <div className="glass-pill relative z-10 mb-7 grid w-full max-w-[400px] grid-cols-4 gap-1 rounded-full p-1 lg:hidden">
            {STEPS.map((s, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  className={cn(
                    "relative flex min-h-[38px] cursor-pointer items-center justify-center rounded-full px-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors sm:text-[13px]",
                    active ? "text-white" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="walkthrough-mobile-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-ink shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* 3-Column Stage — w-full ensures equal 1fr side tracks so the phone stays dead-center */}
          <div className="relative z-10 mx-auto grid w-full max-w-[1160px] grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-12">
            {/* Left Column: appears cleanly only once the phone covers the screen */}
            <motion.div
              initial={false}
              animate={
                showDetails
                  ? { opacity: 1, x: 0, filter: "blur(0px)" }
                  : { opacity: 0, x: 34, filter: "blur(6px)" }
              }
              transition={{ duration: 0.56, ease: SITE_EASE }}
              className={cn(
                "order-2 flex min-h-[160px] w-full min-w-0 flex-col justify-center text-center lg:order-1 lg:text-left",
                !showDetails && "pointer-events-none",
              )}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.34, ease: SITE_EASE }}
                  className="flex flex-col items-center gap-4 lg:items-start"
                >
                  <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-ink-secondary">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: step.accentDot }}
                      className="h-2 w-2 rounded-full"
                    />
                    <span className="tabular">{step.stepNum} of {STEPS.length}</span>
                    <span className="text-ink-muted">· {step.label}</span>
                  </div>

                  <h2 className="text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.03] font-bold tracking-[-0.042em] text-balance text-ink">
                    {step.title}
                  </h2>

                  <p className="max-w-[38ch] text-[clamp(1rem,1.25vw,1.15rem)] leading-[1.54] text-pretty text-ink-secondary">
                    {step.description}
                  </p>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* Center Column: Frosted iPhone frame rising from bottom -> full center */}
            <motion.div
              style={
                reducedMotion || !isDesktop
                  ? {}
                  : { y: phoneRiseY, scale: phoneFinalScale }
              }
              className="order-1 relative flex flex-col items-center will-change-transform lg:order-2"
            >
              <div className="phone-shell relative w-[min(86vw,336px)] min-w-[280px] rounded-[50px] p-[9px] ring-1 ring-black/[0.06] sm:rounded-[54px] lg:w-[min(372px,calc((100svh-146px)*0.461))] lg:min-w-0">
                <div className="relative aspect-[393/852] w-full overflow-hidden rounded-[41px] border border-black/[0.07] bg-[#f4f5f8] sm:rounded-[45px]">
                  <AnimatePresence mode="wait">
                    {!showDetails ? (
                      <motion.div
                        key="launch-splash"
                        initial={{ opacity: 1 }}
                        exit={{ opacity: 0, scale: 1.04 }}
                        transition={{ duration: 0.34, ease: SITE_EASE }}
                        className="h-full w-full"
                      >
                        <LaunchSplash verticalKey={activeVertical} />
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`${step.id}-${activeVertical}`}
                        initial={{ opacity: 0, y: 12, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.985 }}
                        transition={{ duration: 0.3, ease: SITE_EASE }}
                        className="h-full w-full"
                      >
                        {renderScreen()}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Bottom 4-Segment Progress Indicator — reveals alongside text */}
              <motion.div
                initial={false}
                animate={showDetails ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={{ duration: 0.44, delay: showDetails ? 0.08 : 0, ease: SITE_EASE }}
                role="tablist"
                aria-label="Walkthrough progress"
                className={cn(
                  "mt-6 flex items-center justify-center gap-2 lg:absolute lg:top-[calc(100%+18px)] lg:mt-0",
                  !showDetails && "pointer-events-none",
                )}
              >
                {STEPS.map((s, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Step ${s.stepNum}: ${s.title}`}
                      onClick={() => jumpToStep(idx)}
                      className={cn(
                        "relative h-[4.5px] cursor-pointer overflow-hidden rounded-full bg-black/15 transition-all duration-300 hover:bg-black/30",
                        active ? "w-11" : "w-7",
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
              </motion.div>
            </motion.div>

            {/* Right Column: Floating Glass Callout Chips — appears once the phone covers the screen */}
            <motion.div
              initial={false}
              animate={
                showDetails
                  ? { opacity: 1, x: 0, filter: "blur(0px)" }
                  : { opacity: 0, x: -34, filter: "blur(6px)" }
              }
              transition={{ duration: 0.56, delay: showDetails ? 0.06 : 0, ease: SITE_EASE }}
              className={cn(
                "order-3 hidden min-h-[160px] w-full min-w-0 flex-col items-start justify-center gap-3 lg:flex",
                !showDetails && "pointer-events-none",
              )}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: 16, scale: 0.97 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -12, scale: 0.97 }}
                  transition={{ duration: 0.34, ease: SITE_EASE }}
                  className="flex flex-col items-start gap-3"
                >
                  <div className="glass-strong rounded-[22px] px-5 py-4">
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
            </motion.div>
          </div>

          {/* Minimal scroll progress hairline inside the bottom of the fullscreen stage (desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[2.5px] bg-black/[0.04] lg:block"
          >
            <motion.div
              style={{ scaleX: progressBarScale, opacity: showDetails ? 1 : 0 }}
              className="h-full origin-left bg-brand/60 transition-opacity duration-300"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
});
