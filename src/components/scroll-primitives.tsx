import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "motion/react";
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

/** Razor-thin crimson scroll indicator driven directly by scrollYProgress (no double-smoothing lag). */
export const ScrollProgressBar = memo(function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: scrollYProgress }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-brand/85"
    />
  );
});

/**
 * Static single-layer ambient light washes painted once by the compositor.
 * Avoids moving 3 giant fixed translucent layers behind scrolling cards & backdrop-blur surfaces.
 */
export const ScrollAtmosphere = memo(function ScrollAtmosphere() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-surface"
      style={{
        backgroundImage: [
          "radial-gradient(circle at 92% 4%, rgba(217,38,50,0.075) 0%, rgba(253,236,236,0.07) 26%, transparent 50%)",
          "radial-gradient(circle at 2% 46%, rgba(164,182,216,0.2) 0%, rgba(226,232,244,0.12) 26%, transparent 48%)",
          "radial-gradient(circle at 94% 92%, rgba(22,163,74,0.075) 0%, rgba(220,252,231,0.085) 26%, transparent 48%)",
        ].join(", "),
      }}
    />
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
