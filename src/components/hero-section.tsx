import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import {
  ArrowDown,
  Coffee,
  Dumbbell,
  Scissors,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { VERTICAL_LIST, type VerticalKey } from "@/lib/sayso-data";
import { CursorText, HeadlineReviewPopups } from "@/components/effects/cursor-text";
import { HeroReviewBackdrop } from "@/components/hero-review-backdrop";
import { SITE_EASE } from "@/components/scroll-primitives";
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
  const [headlineHovered, setHeadlineHovered] = useState(false);
  const [initialViewport] = useState(readHeroViewport);
  const [isDesktop, setIsDesktop] = useState(initialViewport.isDesktop);
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // Gentle scroll-out choreography connecting the centered hero to the rising phone demo
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -56]);
  const copyScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const playSplash = initialViewport.isDesktop && !initialViewport.reducedMotion;
  const introOffset = playSplash ? 0.92 : 0;

  return (
    <section
      ref={heroRef}
      className="relative -mt-[66px] flex min-h-[min(74svh,580px)] items-center justify-center overflow-x-clip pt-[calc(66px+clamp(22px,4vh,42px))] pb-[clamp(22px,4vh,36px)] md:-mt-[70px] md:min-h-[max(680px,90svh)] md:pt-[calc(70px+clamp(56px,9vh,104px))] md:pb-[clamp(64px,8vh,104px)]"
    >
      {/* Arched floating review cards curving symmetrically along both sides */}
      {isDesktop && <HeroReviewBackdrop playSplash={playSplash} />}

      {/* Subtle reverse radial red wash anchored at the top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[min(640px,86%)]"
        style={{
          background: [
            "radial-gradient(ellipse 84% 58% at 50% -14%, rgba(217,38,50,0.14) 0%, rgba(217,38,50,0.065) 36%, rgba(234,53,65,0.02) 60%, transparent 82%)",
            "radial-gradient(ellipse 46% 28% at 50% -8%, rgba(234,53,65,0.1) 0%, rgba(217,38,50,0.03) 55%, transparent 84%)",
          ].join(", "),
        }}
      />

      <motion.div
        style={isDesktop ? { y: copyY, scale: copyScale, opacity: copyOpacity } : {}}
        className="relative z-10 mx-auto flex w-full max-w-[740px] flex-col items-center px-[clamp(20px,4vw,32px)] text-center md:will-change-transform"
      >
        <div className="relative flex flex-col items-center">
          <div className="relative">
            <HeadlineReviewPopups active={headlineHovered} />
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: introOffset, ease: SITE_EASE }}
              onMouseEnter={() => setHeadlineHovered(true)}
              onMouseLeave={() => setHeadlineHovered(false)}
              className="text-[clamp(2.35rem,4.6vw,4.25rem)] leading-[1.04] font-bold tracking-[-0.044em] text-balance text-ink"
            >
              Know what guests{" "}
              <CursorText active={headlineHovered}>really</CursorText>{" "}
              think.
            </motion.h1>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.56, delay: introOffset + 0.08, ease: SITE_EASE }}
            className="mt-4 max-w-[38ch] text-[clamp(1rem,1.25vw,1.15rem)] leading-[1.52] font-medium tracking-[-0.012em] text-pretty text-ink-secondary md:mt-5"
          >
            Turn Google reviews into clear insights and ready-to-share Stories.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.54, delay: introOffset + 0.14, ease: SITE_EASE }}
            className="mt-7 flex w-full max-w-[320px] flex-col items-center justify-center gap-2.5 sm:w-auto sm:max-w-none sm:flex-row sm:gap-3 md:mt-8"
          >
            <a
              href="#walkthrough"
              className="btn-bevel-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] sm:min-h-[48px] sm:w-auto sm:text-[15px]"
            >
              <Sparkles className="h-[16px] w-[16px]" />
              <span>See the app</span>
            </a>
            <a
              href="#find-shop"
              className="btn-bevel-glass inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] sm:min-h-[48px] sm:w-auto sm:text-[15px]"
            >
              <Search className="h-[16px] w-[16px]" />
              <span>Find your shop</span>
            </a>
          </motion.div>

          {/* Business vertical selector that feeds the expanding app walkthrough & Story Studio below */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: introOffset + 0.2, ease: SITE_EASE }}
            role="group"
            aria-label="Preview by business type"
            className="glass-pill no-scrollbar mt-5 flex w-full max-w-full flex-nowrap items-center justify-between gap-0.5 overflow-x-auto rounded-full p-1 sm:mt-6 sm:w-auto sm:justify-center sm:gap-1"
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
                    "relative inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors duration-200 sm:min-h-[36px] sm:gap-1.5 sm:px-3.5 sm:text-[12.5px]",
                    active ? "text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-vertical-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-[0_3px_10px_-4px_rgba(17,17,19,0.16),0_0_0_1px_rgba(17,17,19,0.05)]"
                    />
                  )}
                  <span className="relative z-10 hidden min-[360px]:inline-flex [&>svg]:h-[13px] [&>svg]:w-[13px] sm:[&>svg]:h-[14px] sm:[&>svg]:w-[14px]">
                    {VERTICAL_ICONS[item.key]}
                  </span>
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </motion.div>

          {/* Subtle scroll bridge cue pointing directly into the rising phone demo */}
          <motion.a
            href="#walkthrough"
            style={{ opacity: cueOpacity }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: introOffset + 0.3, ease: SITE_EASE }}
            aria-label="Scroll to interactive app tour"
            className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted transition-colors hover:text-ink md:mt-8"
          >
            <span>Scroll to explore</span>
            <motion.span
              animate={{ y: [0, 3.5, 0] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
              className="inline-flex"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </motion.span>
          </motion.a>
        </div>
      </motion.div>
    </section>
  );
}
