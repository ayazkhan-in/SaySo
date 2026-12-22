import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Star, Quote, ThumbsUp } from "lucide-react";

export interface ReviewSnippet {
  id: string;
  quote: string;
  author: string;
  rating: string;
  tone: "positive" | "brand" | "mixed";
  rotate: number;
  offsetY: number;
  icon: "star" | "quote" | "thumb";
}

export const DEFAULT_SNIPPETS: ReviewSnippet[] = [
  {
    id: "r1",
    quote: "“Best cardamom bun.”",
    author: "Maya K.",
    rating: "5.0",
    tone: "brand",
    rotate: -2.2,
    offsetY: 4,
    icon: "quote",
  },
  {
    id: "r2",
    quote: "83% Loved this month",
    author: "142 verified",
    rating: "4.8",
    tone: "positive",
    rotate: 0,
    offsetY: -4,
    icon: "thumb",
  },
  {
    id: "r3",
    quote: "“Remembered my order.”",
    author: "Samir P.",
    rating: "5.0",
    tone: "mixed",
    rotate: 2.2,
    offsetY: 4,
    icon: "star",
  },
];

const TONE_STYLES = {
  brand: {
    badgeBg: "bg-brand-tint",
    badgeText: "text-brand-ink",
    border: "border-brand/15",
  },
  positive: {
    badgeBg: "bg-positive-bg",
    badgeText: "text-positive-ink",
    border: "border-positive/20",
  },
  mixed: {
    badgeBg: "bg-mixed-bg",
    badgeText: "text-mixed-ink",
    border: "border-mixed/20",
  },
} as const;

interface CursorTextProps {
  children: React.ReactNode;
  className?: string;
  /** Optional externally controlled hover state (e.g., whole headline hover). */
  active?: boolean;
}

export function CursorText({
  children,
  className = "",
  active,
}: CursorTextProps) {
  const [selfHovered, setSelfHovered] = useState(false);
  const hovered = active ?? selfHovered;

  return (
    <span
      className={`relative inline-block cursor-default whitespace-nowrap ${className}`}
      onMouseEnter={() => setSelfHovered(true)}
      onMouseLeave={() => setSelfHovered(false)}
      onFocus={() => setSelfHovered(true)}
      onBlur={() => setSelfHovered(false)}
    >
      {/* Smooth ink-to-brand word tint */}
      <span
        className={`relative z-10 transition-colors duration-300 ease-out ${
          hovered ? "text-brand" : "text-ink"
        }`}
      >
        {children}
      </span>
    </span>
  );
}

interface HeadlineReviewPopupsProps {
  active: boolean;
  snippets?: ReviewSnippet[];
}

export function HeadlineReviewPopups({
  active,
  snippets = DEFAULT_SNIPPETS,
}: HeadlineReviewPopupsProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[calc(100%+18px)] left-1/2 z-30 hidden -translate-x-1/2 items-end justify-center gap-2.5 sm:flex lg:left-0 lg:translate-x-0 lg:justify-start"
    >
      <AnimatePresence>
        {active &&
          snippets.map((item, idx) => {
            const tone = TONE_STYLES[item.tone];
            return (
              <motion.div
                key={item.id}
                initial={{
                  opacity: 0,
                  scale: 0.9,
                  y: item.offsetY + 14,
                  rotate: 0,
                  filter: "blur(4px)",
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: item.offsetY,
                  rotate: item.rotate,
                  filter: "blur(0px)",
                }}
                exit={{
                  opacity: 0,
                  scale: 0.92,
                  y: item.offsetY + 10,
                  filter: "blur(3px)",
                  transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
                }}
                transition={{
                  type: "spring",
                  stiffness: 250,
                  damping: 24,
                  mass: 0.85,
                  delay: idx * 0.045,
                }}
                className={`flex shrink-0 items-center gap-2 rounded-2xl border bg-white/95 px-2.5 py-2 text-left whitespace-nowrap shadow-[inset_0_1px_0_#fff,0_14px_30px_-14px_rgba(17,17,19,0.18),0_4px_10px_-6px_rgba(17,17,19,0.06)] backdrop-blur-xl ${tone.border}`}
              >
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${tone.badgeBg} ${tone.badgeText}`}
                >
                  {item.icon === "star" ? (
                    <Star className="h-3 w-3 fill-current" />
                  ) : item.icon === "thumb" ? (
                    <ThumbsUp className="h-3 w-3 fill-current" />
                  ) : (
                    <Quote className="h-3 w-3 fill-current" />
                  )}
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-[11.5px] font-semibold text-ink">{item.quote}</span>
                  <span className="mt-0.5 text-[10px] font-medium text-ink-muted">
                    {item.author} · {item.rating}★
                  </span>
                </span>
              </motion.div>
            );
          })}
      </AnimatePresence>
    </div>
  );
}
