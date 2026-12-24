import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

export const SITE_EASE = [0.22, 1, 0.36, 1] as const;

/** Tracks whether the viewport matches a min-width breakpoint (used to skip heavy parallax on phones). */
export function useMediaQuery(query: string, fallback = false) {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(query).matches : fallback,
  );

  useEffect(() => {
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

/** Razor-thin crimson scroll indicator anchored cleanly to the top viewport edge. */
export const ScrollProgressBar = memo(function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 36,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-brand/85"
    />
  );
});

/**
 * Scroll-linked ambient light washes using pure radial gradients + GPU transforms
 * (static on mobile to keep touch scrolling buttery smooth with zero layer churn).
 */
export const ScrollAtmosphere = memo(function ScrollAtmosphere() {
  const isDesktop = useMediaQuery("(min-width: 768px)", false);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.4,
  });

  const redY = useTransform(smoothProgress, [0, 0.5, 1], ["0vh", "22vh", "6vh"]);
  const redX = useTransform(smoothProgress, [0, 0.5, 1], ["0vw", "-10vw", "6vw"]);

  const slateY = useTransform(smoothProgress, [0, 0.5, 1], ["0vh", "-18vh", "12vh"]);
  const slateX = useTransform(smoothProgress, [0, 0.5, 1], ["0vw", "16vw", "-4vw"]);

  const greenY = useTransform(smoothProgress, [0, 0.45, 1], ["18vh", "-10vh", "-26vh"]);
  const greenOpacity = useTransform(smoothProgress, [0, 0.28, 0.55, 0.85, 1], [0.45, 0.9, 0.8, 0.4, 0.6]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-surface"
    >
      <motion.div
        style={isDesktop ? { x: redX, y: redY } : {}}
        className="absolute -top-[18vw] -right-[10vw] h-[min(72vw,760px)] w-[min(72vw,760px)] rounded-full md:will-change-transform"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(217,38,50,0.075) 0%, rgba(253,236,236,0.07) 44%, transparent 72%)",
          }}
        />
      </motion.div>

      <motion.div
        style={isDesktop ? { x: slateX, y: slateY } : {}}
        className="absolute top-[26vh] -left-[18vw] h-[min(68vw,680px)] w-[min(68vw,680px)] rounded-full md:will-change-transform"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(164,182,216,0.2) 0%, rgba(226,232,244,0.12) 45%, transparent 72%)",
          }}
        />
      </motion.div>

      <motion.div
        style={isDesktop ? { y: greenY, opacity: greenOpacity } : { opacity: 0.6 }}
        className="absolute -right-[12vw] bottom-[2vh] h-[min(58vw,580px)] w-[min(58vw,580px)] rounded-full md:will-change-transform"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(22,163,74,0.08) 0%, rgba(220,252,231,0.09) 46%, transparent 72%)",
          }}
        />
      </motion.div>
    </div>
  );
});

interface ParallaxItemProps {
  children: ReactNode;
  offset?: number;
  className?: string;
}

/** Gentle continuous vertical scroll parallax for cards and media inside a section. */
export function ParallaxItem({ children, offset = 24, className }: ParallaxItemProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }} className="h-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

interface SectionHeadingProps {
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  aside?: ReactNode;
  className?: string;
}

/** Shared editorial heading lockup keeping scale, tracking, and rhythm consistent across sections. */
export function SectionHeading({
  title,
  description,
  align = "left",
  aside,
  className,
}: SectionHeadingProps) {
  if (aside) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.28 }}
        transition={{ duration: 0.62, ease: SITE_EASE }}
        className={cn(
          "flex flex-col items-start justify-between gap-6 md:flex-row md:items-end",
          className,
        )}
      >
        <div className="flex max-w-[600px] flex-col gap-3">
          <h2 className="text-[clamp(2.15rem,4.6vw,3.65rem)] leading-[1.02] font-bold tracking-[-0.042em] text-balance text-ink">
            {title}
          </h2>
          {description && (
            <p className="max-w-[46ch] text-[clamp(1.02rem,1.35vw,1.18rem)] leading-[1.52] text-pretty text-ink-secondary">
              {description}
            </p>
          )}
        </div>
        {aside}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.28 }}
      transition={{ duration: 0.62, ease: SITE_EASE }}
      className={cn(
        "flex flex-col gap-3",
        align === "center"
          ? "mx-auto max-w-[660px] items-center text-center"
          : "max-w-[640px] items-start text-left",
        className,
      )}
    >
      <h2 className="text-[clamp(2.15rem,4.6vw,3.65rem)] leading-[1.02] font-bold tracking-[-0.042em] text-balance text-ink">
        {title}
      </h2>
      {description && (
        <p className="max-w-[46ch] text-[clamp(1.02rem,1.35vw,1.18rem)] leading-[1.52] text-pretty text-ink-secondary">
          {description}
        </p>
      )}
    </motion.div>
  );
}
