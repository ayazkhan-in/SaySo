import { memo, useEffect, useRef, useState } from "react";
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
  animName: "heroArc1" | "heroArc2" | "heroArc3" | "heroArc4";
  direction: "forward" | "reverse";
  durationSec: number;
  cards: FloatingReview[];
}

const SIZE_STYLES: Record<CardSize, string> = {
  compact: "w-[214px] px-3.5 py-2.5",
  medium: "w-[244px] px-4 py-3",
  tall: "w-[258px] px-4 py-3.5",
};

const ARC_ROWS: ArcRowConfig[] = [
  {
    id: "arc-1",
    animName: "heroArc1",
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
      {
        id: "a1-6",
        initials: "JB",
        author: "Jonas B.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Crispy crust, warm inside.",
      },
      {
        id: "a1-7",
        initials: "SL",
        author: "Sana L.",
        rating: "4.5",
        tone: "brand",
        size: "medium",
        quote: "Front desk called to confirm and got me in ten minutes early.",
      },
    ],
  },
  {
    id: "arc-2",
    animName: "heroArc2",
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
      {
        id: "a2-6",
        initials: "LM",
        author: "Leah M.",
        rating: "5.0",
        tone: "brand",
        size: "medium",
        quote: "Cut looks just as clean six weeks later. Definitely rebooking.",
      },
      {
        id: "a2-7",
        initials: "KR",
        author: "Kabir R.",
        rating: "4.0",
        tone: "mixed",
        size: "compact",
        quote: "Great espresso, cozy booths.",
      },
    ],
  },
  {
    id: "arc-3",
    animName: "heroArc3",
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
      {
        id: "a3-6",
        initials: "DM",
        author: "Dev M.",
        rating: "5.0",
        tone: "brand",
        size: "medium",
        quote: "Never felt rushed once during the whole consult. Super honest team.",
      },
      {
        id: "a3-7",
        initials: "IB",
        author: "Iris B.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Best neighborhood find.",
      },
    ],
  },
  {
    id: "arc-4",
    animName: "heroArc4",
    direction: "reverse",
    durationSec: 58,
    cards: [
      {
        id: "a4-1",
        initials: "AL",
        author: "Anita L.",
        rating: "5.0",
        tone: "brand",
        size: "medium",
        quote: "Booked my trim online in ten seconds and walked right into the chair.",
      },
      {
        id: "a4-2",
        initials: "MC",
        author: "Mateo C.",
        rating: "5.0",
        tone: "positive",
        size: "compact",
        quote: "Cold brew hits every time.",
      },
      {
        id: "a4-3",
        initials: "JR",
        author: "Jules R.",
        rating: "4.5",
        tone: "positive",
        size: "tall",
        quote:
          "The front desk remembered I prefer morning slots and even sent a quick reminder the evening before. Effortless every visit.",
      },
      {
        id: "a4-4",
        initials: "SK",
        author: "Sonia K.",
        rating: "3.5",
        tone: "mixed",
        size: "compact",
        quote: "Love the candles, wish restocks came sooner.",
      },
      {
        id: "a4-5",
        initials: "BH",
        author: "Ben H.",
        rating: "5.0",
        tone: "positive",
        size: "medium",
        quote: "Clean locker rooms, friendly trainers, and great playlists at dawn.",
      },
      {
        id: "a4-6",
        initials: "RT",
        author: "Rina T.",
        rating: "5.0",
        tone: "brand",
        size: "compact",
        quote: "Always worth the detour.",
      },
      {
        id: "a4-7",
        initials: "OW",
        author: "Owen W.",
        rating: "5.0",
        tone: "positive",
        size: "medium",
        quote: "Honest pricing and zero pressure — my whole family comes here now.",
      },
    ],
  },
];

const TONE_STYLES: Record<Tone, { badge: string; avatar: string; star: string }> = {
  positive: {
    badge: "bg-positive-bg text-positive-ink",
    avatar: "bg-positive-bg text-positive-ink",
    star: "fill-positive text-positive",
  },
  brand: {
    badge: "bg-brand-tint text-brand-ink",
    avatar: "bg-brand-tint text-brand-ink",
    star: "fill-brand text-brand",
  },
  mixed: {
    badge: "bg-mixed-bg text-mixed-ink",
    avatar: "bg-mixed-bg text-mixed-ink",
    star: "fill-mixed text-mixed",
  },
  negative: {
    badge: "bg-negative-bg text-negative-ink",
    avatar: "bg-negative-bg text-negative-ink",
    star: "fill-negative text-negative",
  },
};

function ReviewCard({ card }: { card: FloatingReview }) {
  const tone = TONE_STYLES[card.tone];
  return (
    <div
      className={cn(
        "rounded-[20px] border border-black/[0.08] bg-white/95 shadow-[0_10px_22px_-12px_rgba(17,17,19,0.18)]",
        SIZE_STYLES[card.size],
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold tracking-tight",
              tone.avatar,
            )}
          >
            {card.initials}
          </span>
          <span className="truncate text-[12px] font-semibold text-ink/90">{card.author}</span>
        </div>
        <span
          className={cn(
            "tabular inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
            tone.badge,
          )}
        >
          <Star className={cn("h-2.5 w-2.5", tone.star)} />
          {card.rating}
        </span>
      </div>
      <p className="text-[12.5px] leading-[1.44] font-medium text-ink-secondary/95">
        “{card.quote}”
      </p>
    </div>
  );
}

interface HeroReviewBackdropProps {
  /** Plays the full-screen arched review stream as a splash, then clears the center. */
  playSplash: boolean;
}

const ROW_Y_OFFSETS = [76, 46, 16, -14] as const;

export const HeroReviewBackdrop = memo(function HeroReviewBackdrop({
  playSplash,
}: HeroReviewBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], [0, 48]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-0 hidden overflow-hidden select-none md:block",
        !inView && "hero-arc-paused",
      )}
    >
      {/* Curved arched review streams anchored cleanly inside the viewport so all 4 rows read clearly */}
      <motion.div
        style={{ y: parallaxY }}
        className="absolute inset-y-0 left-1/2 flex h-full w-[1680px] -translate-x-1/2 items-start"
      >
        <div className="relative h-[860px] w-[1680px] shrink-0">
          {ARC_ROWS.map((row, rowIdx) => {
            const yOffset = ROW_Y_OFFSETS[rowIdx] ?? 0;
            return (
              <div
                key={row.id}
                className="absolute inset-0"
                style={{ transform: `translate3d(0, ${yOffset}px, 0)` }}
              >
                <div
                  className={playSplash ? "hero-arc-row absolute inset-0" : "absolute inset-0"}
                  style={playSplash ? { animationDelay: `${rowIdx * 80}ms` } : undefined}
                >
                  {row.cards.map((card, cardIdx) => {
                    const negativeDelay = -(row.durationSec / row.cards.length) * cardIdx;

                    return (
                      <div
                        key={`${row.id}-${row.cards.length}-${card.id}`}
                        className="hero-arc-item"
                        style={{
                          animationName: row.animName,
                          animationDirection: row.direction === "reverse" ? "reverse" : "normal",
                          animationDuration: `${row.durationSec}s`,
                          animationDelay: `${negativeDelay}s`,
                        }}
                      >
                        <ReviewCard card={card} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Center white radial spotlight mask: keeps headline, CTAs, and switcher effortlessly legible */}
      <motion.div
        initial={playSplash ? { opacity: 0, scaleX: 0.86 } : { opacity: 1, scaleX: 1 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{
          duration: 0.72,
          delay: playSplash ? 0.92 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute inset-0 origin-center"
      >
        {/* Tablet stacked layout */}
        <div
          className="absolute inset-0 lg:hidden"
          style={{
            background: [
              "radial-gradient(ellipse 68% 60% at 50% 48%, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.94) 44%, rgba(244,245,248,0.82) 66%, rgba(244,245,248,0) 94%)",
              "radial-gradient(ellipse 84% 72% at 50% 48%, rgba(244,245,248,0.52) 48%, rgba(244,245,248,0) 88%)",
            ].join(", "),
          }}
        />
        {/* Desktop centered layout: luminous white radial spotlight framing the centered text cleanly */}
        <div
          className="absolute inset-0 hidden lg:block"
          style={{
            background: [
              "radial-gradient(ellipse 48% 68% at 50% 50%, rgba(255,255,255,1) 0%, rgba(255,255,255,0.98) 46%, rgba(248,249,252,0.9) 64%, rgba(244,245,248,0.48) 80%, rgba(244,245,248,0) 97%)",
              "radial-gradient(ellipse 62% 78% at 50% 50%, rgba(244,245,248,0.88) 42%, rgba(244,245,248,0.52) 64%, rgba(244,245,248,0) 90%)",
            ].join(", "),
          }}
        />
      </motion.div>

      {/* Soft top fade so the top row never fights with the floating nav pill */}
      <div
        className="absolute inset-x-0 top-0 h-16"
        style={{
          background:
            "linear-gradient(to bottom, rgba(244,245,248,0.88) 0%, rgba(244,245,248,0.35) 55%, transparent 100%)",
        }}
      />

      {/* Soft bottom dissolve into page surface */}
      <div
        className="absolute inset-x-0 bottom-0 h-20"
        style={{
          background:
            "linear-gradient(to top, #f4f5f8 0%, rgba(244,245,248,0.65) 48%, transparent 100%)",
        }}
      />
    </div>
  );
});
