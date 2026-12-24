import { memo, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  PulseScreen,
  ReviewsScreen,
  SearchScreen,
  StudioScreen,
} from "@/components/walkthrough-screens";
import { SITE_EASE, useMediaQuery } from "@/components/scroll-primitives";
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

/** Calm branded launch screen shown inside the phone while it zooms & expands from the bottom. */
function LaunchSplash({ verticalKey }: { verticalKey: VerticalKey }) {
  const shop = VERTICALS[verticalKey];
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#f4f5f8] px-6 text-center">
      <div className="glass-strong flex h-[70px] w-[70px] items-center justify-center rounded-[22px]">
        <img src="/sayso-logo.svg" alt="" width={40} height={35} className="h-[34px] w-[40px]" />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-[21px] font-bold tracking-[-0.035em] text-ink">SaySo</span>
        <span className="text-[12.5px] font-medium text-ink-muted">{shop.name}</span>
      </div>
      <div className="flex items-center gap-1.5 pt-1">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
        <span className="text-[11px] font-semibold text-ink-muted">Loading live pulse</span>
      </div>
    </div>
  );
}

/** Smoothly scales the virtual phone screen on mobile so typography stays crisp and proportional. */
function MobileScaledScreen({ children }: { children: React.ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.68);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / 320);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={boxRef} className="relative h-full w-full overflow-hidden">
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: 320,
          height: 694,
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export const AppWalkthrough = memo(function AppWalkthrough({ activeVertical }: AppWalkthroughProps) {
  const containerRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isDesktop = useMediaQuery("(min-width: 1024px)", false);
  const [isExpanded, setIsExpanded] = useState(false);
  const reducedMotion = useReducedMotion();

  // Track section rising from the bottom edge of the viewport up to the top edge
  const { scrollYProgress: rawEntry } = useScroll({
    target: containerRef,
    offset: ["start end", "start start"],
  });

  // Track sticky scroll progression through all 4 app steps + soft exit close
  const { scrollYProgress: rawWalk } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Spring-smooth scroll progress to eliminate touch/momentum jitter on phones and trackpads
  const entryProgress = useSpring(rawEntry, {
    stiffness: 200,
    damping: 32,
    mass: 0.36,
    restDelta: 0.001,
  });
  const walkProgress = useSpring(rawWalk, {
    stiffness: 200,
    damping: 32,
    mass: 0.36,
    restDelta: 0.001,
  });

  // Desktop: clip-path inset sheet expansion from bottom tray -> edge-to-edge -> rounded exit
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

  // Mobile: pure GPU transform zoom-expand from rounded bottom card -> full screen -> soft exit
  const mobileSheetScale = useTransform(entryProgress, [0, 0.88, 1], [0.86, 0.99, 1]);
  const mobileSheetExit = useTransform(walkProgress, [0.9, 1], [1, 0.93]);
  const mobileCombinedScale = useTransform(() => mobileSheetScale.get() * mobileSheetExit.get());
  const mobileSheetRadius = useTransform(
    [entryProgress, walkProgress] as const,
    ([e, w]: number[]) => {
      if ((w ?? 0) > 0.9) return Math.round(((w ?? 0) - 0.9) * 300);
      return Math.round(Math.max(0, 1 - (e ?? 0) / 0.92) * 32);
    },
  );

  // Phone zooms up from compact low preview -> crisp center scale (works identically on mobile & desktop)
  const phoneRiseY = useTransform(entryProgress, [0, 0.94], [isDesktop ? 88 : 10, 0]);
  const phoneRiseScale = useTransform(entryProgress, [0, 0.94], [isDesktop ? 0.84 : 0.78, 1]);
  const phoneExitScale = useTransform(walkProgress, [0.9, 1], [1, 0.95]);
  const phoneFinalScale = useTransform(() => phoneRiseScale.get() * phoneExitScale.get());

  // Progress bar fill across the 4 steps
  const progressBarScale = useTransform(walkProgress, [0, 0.9], [0, 1]);

  useMotionValueEvent(rawEntry, "change", (latest) => {
    setIsExpanded((prev) => {
      if (latest >= 0.9) return true;
      if (latest <= 0.74) return false;
      return prev;
    });
  });

  useMotionValueEvent(rawWalk, "change", (latest) => {
    if (latest > 0.01 && !isExpanded) setIsExpanded(true);
    const clamped = Math.max(0, Math.min(0.999, latest / 0.9));
    const nextIdx = Math.floor(clamped * STEPS.length);
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const showDetails = Boolean(reducedMotion) || isExpanded;
  const step = STEPS[activeIndex] ?? STEPS[0]!;

  const jumpToStep = (idx: number) => {
    setActiveIndex(idx);
    setIsExpanded(true);
    const el = containerRef.current;
    if (!el) return;
    const totalScrollable = el.offsetHeight - window.innerHeight;
    if (totalScrollable <= 0) return;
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
      className="relative h-[280vh] scroll-mt-0 overflow-x-clip lg:h-[420vh]"
    >
      {/* Sticky full-viewport expanding stage on both mobile & desktop */}
      <div className="sticky top-0 h-[100svh] w-full">
        <motion.div
          style={
            reducedMotion
              ? {}
              : isDesktop
                ? { clipPath: sheetClipPath }
                : { scale: mobileCombinedScale, borderRadius: mobileSheetRadius }
          }
          className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-[linear-gradient(180deg,#e4e7f0_0%,#eceff5_52%,#eef0f6_100%)] px-[clamp(16px,4vw,32px)] pt-[74px] pb-[22px] shadow-[inset_0_2px_1px_rgba(255,255,255,0.9)] will-change-transform lg:justify-center lg:rounded-none lg:pt-[76px] lg:pb-[44px] lg:shadow-none"
        >
          {/* Reactive ambient glow tied to the active app screen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -z-0 h-[min(92vw,760px)] w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background] duration-700"
            style={{
              background: `radial-gradient(circle, ${showDetails ? step.accentGlow : "rgba(217,38,50,0.12)"} 0%, transparent 68%)`,
            }}
          />

          {/* Subtle top specular rim visible as the sheet rises */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
          />

          {/* Mobile/Tablet single-row segmented pill selector (appears smoothly once expanded) */}
          <motion.div
            initial={false}
            animate={showDetails ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.36, ease: SITE_EASE }}
            className={cn(
              "glass-pill relative z-10 grid w-full max-w-[330px] shrink-0 grid-cols-4 gap-0.5 rounded-full p-1 lg:hidden",
              !showDetails && "pointer-events-none",
            )}
          >
            {STEPS.map((s, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  className={cn(
                    "relative flex min-h-[32px] cursor-pointer items-center justify-center rounded-full px-1 text-[11.5px] font-semibold whitespace-nowrap transition-colors sm:min-h-[36px] sm:text-[12.5px]",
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
          </motion.div>

          {/* 3-Column Stage on Desktop, crisp compact centered stack on Mobile */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1160px] flex-1 flex-col items-center justify-center gap-3.5 lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-12">
            {/* Desktop Left Column / Mobile Bottom Caption — zero blur filter for smooth 60fps */}
            <motion.div
              initial={false}
              animate={
                showDetails
                  ? { opacity: 1, x: 0, y: 0 }
                  : isDesktop
                    ? { opacity: 0, x: 32, y: 0 }
                    : { opacity: 0, x: 0, y: 14 }
              }
              transition={{ duration: 0.44, ease: SITE_EASE }}
              className={cn(
                "order-2 flex w-full min-w-0 flex-col justify-center text-center lg:order-1 lg:min-h-[160px] lg:text-left",
                !showDetails && "pointer-events-none",
              )}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: SITE_EASE }}
                  className="flex flex-col items-center gap-1.5 lg:items-start lg:gap-4"
                >
                  <div className="glass-pill hidden items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-ink-secondary lg:inline-flex">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: step.accentDot }}
                      className="h-2 w-2 rounded-full"
                    />
                    <span className="tabular">
                      {step.stepNum} of {STEPS.length}
                    </span>
                    <span className="text-ink-muted">· {step.label}</span>
                  </div>

                  <h2 className="text-[clamp(1.38rem,3.6vw,3.15rem)] leading-[1.06] font-bold tracking-[-0.038em] text-balance text-ink lg:leading-[1.03] lg:tracking-[-0.042em]">
                    {step.title}
                  </h2>

                  <p className="max-w-[34ch] text-[13px] leading-[1.45] text-pretty text-ink-secondary sm:text-[14.5px] lg:max-w-[38ch] lg:text-[clamp(1rem,1.25vw,1.15rem)] lg:leading-[1.54]">
                    {step.description}
                  </p>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* Center Phone — compact & zoomable on mobile, proud full height on desktop */}
            <motion.div
              style={reducedMotion ? {} : { y: phoneRiseY, scale: phoneFinalScale }}
              className="order-1 relative flex flex-col items-center will-change-transform lg:order-2"
            >
              <div className="phone-shell relative w-[min(56vw,220px,calc((100svh-290px)*0.461))] rounded-[32px] p-[6px] ring-1 ring-black/[0.06] sm:w-[min(46vw,252px,calc((100svh-290px)*0.461))] sm:rounded-[38px] lg:w-[min(372px,calc((100svh-146px)*0.461))] lg:rounded-[54px] lg:p-[9px]">
                <div className="relative aspect-[393/852] w-full overflow-hidden rounded-[26px] border border-black/[0.07] bg-[#f4f5f8] sm:rounded-[32px] lg:rounded-[45px]">
                  <AnimatePresence mode="wait">
                    {!showDetails ? (
                      <motion.div
                        key="launch-splash"
                        initial={{ opacity: 1 }}
                        exit={{ opacity: 0, scale: 1.04 }}
                        transition={{ duration: 0.28, ease: SITE_EASE }}
                        className="h-full w-full"
                      >
                        {isDesktop ? (
                          <LaunchSplash verticalKey={activeVertical} />
                        ) : (
                          <MobileScaledScreen>
                            <LaunchSplash verticalKey={activeVertical} />
                          </MobileScaledScreen>
                        )}
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`${step.id}-${activeVertical}`}
                        initial={{ opacity: 0, y: 10, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.985 }}
                        transition={{ duration: 0.26, ease: SITE_EASE }}
                        className="h-full w-full"
                      >
                        {isDesktop ? (
                          renderScreen()
                        ) : (
                          <MobileScaledScreen>{renderScreen()}</MobileScaledScreen>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* 4-Segment Progress Indicator (desktop below phone) */}
              <motion.div
                initial={false}
                animate={showDetails ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                transition={{ duration: 0.36, delay: showDetails ? 0.06 : 0, ease: SITE_EASE }}
                role="tablist"
                aria-label="Walkthrough progress"
                className={cn(
                  "mt-3.5 hidden items-center justify-center gap-2 lg:absolute lg:top-[calc(100%+18px)] lg:mt-0 lg:flex",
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

            {/* Right Column: Floating Glass Callout Chips (desktop only) */}
            <motion.div
              initial={false}
              animate={showDetails ? { opacity: 1, x: 0 } : { opacity: 0, x: -32 }}
              transition={{ duration: 0.44, delay: showDetails ? 0.05 : 0, ease: SITE_EASE }}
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
                  transition={{ duration: 0.28, ease: SITE_EASE }}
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

          {/* Mobile step progress dots at very bottom edge */}
          <motion.div
            initial={false}
            animate={showDetails ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.3 }}
            aria-hidden="true"
            className="relative z-10 flex shrink-0 items-center justify-center gap-1.5 pt-2 lg:hidden"
          >
            {STEPS.map((s, idx) => (
              <span
                key={s.id}
                className={cn(
                  "h-[4px] rounded-full transition-all duration-300",
                  idx === activeIndex ? "w-7 bg-brand" : "w-3.5 bg-black/15",
                )}
              />
            ))}
          </motion.div>

          {/* Subtle scroll progress hairline along the bottom edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-black/[0.04]"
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
