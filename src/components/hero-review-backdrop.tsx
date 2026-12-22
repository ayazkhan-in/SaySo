import { memo, useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "positive" | "mixed" | "negative" | "brand";
type CardSize = "compact" | "medium" | "tall";

interface FloatingReview {
  id: string;
  initials: string;
  author: string;
  rating: string;
  tone: Tone;
  size: CardSize;
  quote: string;
}

interface ArcRowConfig {
  id: string;
  path: string;
  direction: "forward" | "reverse";
  durationSec: number;
  cards: FloatingReview[];
}

const SIZE_STYLES: Record<CardSize, string> = {
  compact: "w-[228px] px-4 py-3",
  medium: "w-[268px] px-4 py-3.5",
  tall: "w-[280px] px-4.5 py-4",
};

const ARC_ROWS: ArcRowConfig[] = [
  {
    id: "arc-1",
    path: "M -340 190 Q 840 -15 2020 190",
    direction: "forward",
    durationSec: 48,
    cards: [
      {
        id: "a1-1",
        initials: "MK",
        author: "Maya K.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Best cardamom bun around.",
      },
      {
        id: "a1-2",
        initials: "NP",
        author: "Nadia P.",
        rating: "5.0",
        tone: "brand",
        size: "tall",
        quote:
          "First salon that actually listened to what I asked for. The color matched my reference photo exactly and I left feeling completely refreshed.",
      },
      {
        id: "a1-3",
        initials: "ET",
        author: "Elena T.",
        rating: "4.0",
        tone: "mixed",
        size: "medium",
        quote: "Loved the oat latte and friendly barista, though sourdough sold out early.",
      },
      {
        id: "a1-4",
        initials: "RS",
        author: "Rohan S.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Zero ego at 6am class.",
      },
      {
        id: "a1-5",
        initials: "CD",
        author: "Claire D.",
        rating: "5.0",
        tone: "brand",
        size: "medium",
        quote: "Every hand-written staff pick I have taken home has been an instant favorite.",
      },
    ],
  },
  {
    id: "arc-2",
    path: "M -340 400 Q 840 195 2020 400",
    direction: "reverse",
    durationSec: 56,
    cards: [
      {
        id: "a2-1",
        initials: "HL",
        author: "Hannah L.",
        rating: "5.0",
        tone: "positive",
        size: "tall",
        quote:
          "Calmest studio I have ever visited. Everything was explained step by step before we even started, which made the whole visit effortless.",
      },
      {
        id: "a2-2",
        initials: "SP",
        author: "Samir P.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Warm croissants every morning.",
      },
      {
        id: "a2-3",
        initials: "DR",
        author: "David R.",
        rating: "2.0",
        tone: "negative",
        size: "medium",
        quote: "Pastries were great, but the Saturday morning line took 22 minutes.",
      },
      {
        id: "a2-4",
        initials: "PM",
        author: "Priya M.",
        rating: "5.0",
        tone: "brand",
        size: "tall",
        quote:
          "Zero rush and super thoughtful styling advice I can actually do at home. Easily the most relaxed appointment I have had all year.",
      },
      {
        id: "a2-5",
        initials: "AV",
        author: "Arjun V.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Free kraft gift wrap!",
      },
    ],
  },
  {
    id: "arc-3",
    path: "M -340 610 Q 840 405 2020 610",
    direction: "forward",
    durationSec: 52,
    cards: [
      {
        id: "a3-1",
        initials: "TG",
        author: "Talia G.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Spotless floors, always racked.",
      },
      {
        id: "a3-2",
        initials: "KW",
        author: "Kira W.",
        rating: "3.0",
        tone: "mixed",
        size: "medium",
        quote: "Great haircut overall, just wish weekend booking was easier to reschedule.",
      },
      {
        id: "a3-3",
        initials: "ON",
        author: "Omar N.",
        rating: "5.0",
        tone: "brand",
        size: "tall",
        quote:
          "Gentle team, clear walk-through at every step, and zero waiting room stress. They even followed up the next afternoon to check in.",
      },
      {
        id: "a3-4",
        initials: "MD",
        author: "Marcus D.",
        rating: "5.0",
        tone: "positive",
        size: "medium",
        quote: "Coaches remember everyone's goals and celebrate every small PR together.",
      },
      {
        id: "a3-5",
        initials: "NK",
        author: "Nora K.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Makes you put your phone away.",
      },
    ],
  },
];

const TONE_STYLES: Record<Tone, { badge: string; avatar: string; star: string }> = {
  positive: {
    badge: "bg-positive-bg/90 text-positive-ink",
    avatar: "bg-positive-bg/90 text-positive-ink",
    star: "fill-positive text-positive",
  },
  brand: {
    badge: "bg-brand-tint/90 text-brand-ink",
    avatar: "bg-brand-tint/90 text-brand-ink",
    star: "fill-brand text-brand",
  },
  mixed: {
    badge: "bg-mixed-bg/90 text-mixed-ink",
    avatar: "bg-mixed-bg/90 text-mixed-ink",
    star: "fill-mixed text-mixed",
  },
  negative: {
    badge: "bg-negative-bg/90 text-negative-ink",
    avatar: "bg-negative-bg/90 text-negative-ink",
    star: "fill-negative text-negative",
  },
};

const MOBILE_ROW_TOP: FloatingReview[] = [
  ...ARC_ROWS[0]!.cards,
  ...ARC_ROWS[0]!.cards,
];
const MOBILE_ROW_MID: FloatingReview[] = [
  ...ARC_ROWS[1]!.cards,
  ...ARC_ROWS[1]!.cards,
];
const MOBILE_ROW_BOTTOM: FloatingReview[] = [
  ...ARC_ROWS[2]!.cards,
  ...ARC_ROWS[2]!.cards,
];

function ReviewCard({ card, compactMobile = false }: { card: FloatingReview; compactMobile?: boolean }) {
  const tone = TONE_STYLES[card.tone];
  return (
    <div
      className={cn(
        "hero-review-card rounded-[20px] border border-black/[0.08] bg-white/92 shadow-[0_12px_28px_-14px_rgba(17,17,19,0.2)]",
        compactMobile ? "w-[220px] shrink-0 px-3.5 py-2.5" : SIZE_STYLES[card.size],
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-tight",
              compactMobile ? "h-6 w-6 text-[9.5px]" : "h-7 w-7 text-[10.5px]",
              tone.avatar,
            )}
          >
            {card.initials}
          </span>
          <span className={cn("truncate font-semibold text-ink/90", compactMobile ? "text-[11px]" : "text-[12px]")}>
            {card.author}
          </span>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
            compactMobile ? "text-[10px]" : "text-[10.5px]",
            tone.badge,
          )}
        >
          <Star className={cn("h-2.5 w-2.5", tone.star)} />
          {card.rating}
        </span>
      </div>
      <p
        className={cn(
          "font-medium text-ink-secondary/90",
          compactMobile ? "line-clamp-2 text-[11.5px] leading-[1.38]" : "text-[12.5px] leading-[1.44]",
        )}
      >
        “{card.quote}”
      </p>
    </div>
  );
}

export const HeroReviewBackdrop = memo(function HeroReviewBackdrop() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], [0, 48]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Phone-first dense drifting review bands (always populated & unmistakably visible on mobile) */}
      <div className="absolute inset-0 flex flex-col justify-between pt-3 pb-6 opacity-[0.68] md:hidden">
        <div className="marquee-mask -rotate-2 overflow-hidden py-1">
          <div className="hero-mobile-track-left flex gap-3 pr-3">
            {MOBILE_ROW_TOP.map((card, idx) => (
              <ReviewCard key={`mt-${card.id}-${idx}`} card={card} compactMobile />
            ))}
          </div>
        </div>

        <div className="marquee-mask mt-4 rotate-[1.5deg] overflow-hidden py-1">
          <div className="hero-mobile-track-right flex gap-3 pr-3">
            {MOBILE_ROW_MID.map((card, idx) => (
              <ReviewCard key={`mm-${card.id}-${idx}`} card={card} compactMobile />
            ))}
          </div>
        </div>

        <div className="marquee-mask -rotate-[1.5deg] overflow-hidden py-1">
          <div className="hero-mobile-track-left flex gap-3 pr-3">
            {MOBILE_ROW_BOTTOM.map((card, idx) => (
              <ReviewCard key={`mb-${card.id}-${idx}`} card={card} compactMobile />
            ))}
          </div>
        </div>

        <div className="marquee-mask rotate-2 overflow-hidden py-1">
          <div className="hero-mobile-track-right flex gap-3 pr-3">
            {MOBILE_ROW_TOP.map((card, idx) => (
              <ReviewCard key={`mb2-${card.id}-${idx}`} card={card} compactMobile />
            ))}
          </div>
        </div>
      </div>

      {/* Desktop arched offset-path streams */}
      <motion.div
        style={{ y: parallaxY }}
        className="absolute inset-y-0 left-1/2 hidden h-full w-[1680px] -translate-x-1/2 items-center md:flex"
      >
        <div className="relative h-[740px] w-[1680px] shrink-0">
          {ARC_ROWS.map((row, rowIdx) => {
            const animName =
              row.direction === "forward" ? "heroArcForward" : "heroArcReverse";

            return (
              <div
                key={row.id}
                className="hero-arc-row absolute inset-0"
                style={{ animationDelay: `${rowIdx * 90}ms` }}
              >
                {row.cards.map((card, cardIdx) => {
                  const negativeDelay = -(row.durationSec / row.cards.length) * cardIdx;

                  return (
                    <div
                      key={card.id}
                      className="hero-arc-item"
                      style={{
                        offsetPath: `path("${row.path}")`,
                        animationName: animName,
                        animationDuration: `${row.durationSec}s`,
                        animationDelay: `${negativeDelay}s`,
                      }}
                    >
                      <ReviewCard card={card} />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Targeted readability scrim right behind hero copy — keeps cards clearly visible around it */}
      <div
        className="absolute inset-0 md:hidden"
        style={{
          background:
            "radial-gradient(ellipse 96% 24% at 50% 13%, rgba(244,245,248,0.95) 0%, rgba(244,245,248,0.82) 55%, rgba(244,245,248,0) 100%)",
        }}
      />
      <div
        className="absolute inset-0 hidden md:block lg:hidden"
        style={{
          background:
            "radial-gradient(ellipse 72% 40% at 50% 26%, rgba(244,245,248,0.88) 0%, rgba(244,245,248,0.58) 55%, rgba(244,245,248,0) 100%)",
        }}
      />
      <div
        className="hidden lg:block absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 42% 52% at 28% 48%, rgba(244,245,248,0.96) 0%, rgba(244,245,248,0.78) 54%, rgba(244,245,248,0) 100%)",
        }}
      />

      {/* Soft top & bottom edge fades */}
      <div
        className="absolute inset-x-0 top-0 h-16"
        style={{
          background: "linear-gradient(to bottom, rgba(244,245,248,0.8) 0%, transparent 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-24"
        style={{
          background:
            "linear-gradient(to top, #f4f5f8 0%, rgba(244,245,248,0.6) 52%, transparent 100%)",
        }}
      />
    </div>
  );
});
