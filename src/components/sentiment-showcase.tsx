import { memo, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "motion/react";
import { AnimatedNumber } from "@/components/animated-number";
import { SectionHeading, SITE_EASE, useMediaQuery } from "@/components/scroll-primitives";
import { cn } from "@/lib/utils";

type MoodKey = "loved" | "mixed" | "fix";

interface MoodData {
  key: MoodKey;
  label: string;
  pct: string;
  pctValue: number;
  countValue: number;
  count: string;
  accent: string;
  tint: string;
  ink: string;
  glow: string;
  takeaway: string;
  cards: {
    id: string;
    theme: string;
    phrase: string;
    rest: string;
    author: string;
    rating: string;
    rotate: number;
    yOffset: number;
  }[];
}

const MOODS: Record<MoodKey, MoodData> = {
  loved: {
    key: "loved",
    label: "Loved",
    pct: "83%",
    pctValue: 83,
    countValue: 118,
    count: "118 of 142 reviews",
    accent: "#16A34A",
    tint: "#DCFCE7",
    ink: "#15803D",
    glow: "rgba(22, 163, 74, 0.20)",
    takeaway: "Warm pastries and friendly baristas drive 4 out of 5 glowing reviews.",
    cards: [
      {
        id: "l1",
        theme: "Signature item",
        phrase: "“Best cardamom bun in the neighborhood.”",
        rest: "Worth the morning walk every single Saturday.",
        author: "Maya K.",
        rating: "5★",
        rotate: -3.5,
        yOffset: 16,
      },
      {
        id: "l2",
        theme: "Hospitality",
        phrase: "“Remembered my order on day two.”",
        rest: "Warmest counter team on Maple Street without trying too hard.",
        author: "Samir P.",
        rating: "5★",
        rotate: 0,
        yOffset: 0,
      },
      {
        id: "l3",
        theme: "Craft",
        phrase: "“Warm croissants straight from the oven.”",
        rest: "Flaky layers every morning—zero attitude, just great baking.",
        author: "Claire D.",
        rating: "5★",
        rotate: 3.5,
        yOffset: 18,
      },
    ],
  },
  mixed: {
    key: "mixed",
    label: "Mixed",
    pct: "11%",
    pctValue: 11,
    countValue: 16,
    count: "16 of 142 reviews",
    accent: "#D97706",
    tint: "#FEF3C7",
    ink: "#92400E",
    glow: "rgba(217, 119, 6, 0.20)",
    takeaway: "Guests love the coffee and vibe—they just miss sold-out loaves late morning.",
    cards: [
      {
        id: "m1",
        theme: "Stock timing",
        phrase: "“Sourdough sold out by 11am.”",
        rest: "Loved the oat latte and friendly barista—just wish more loaves lasted.",
        author: "Elena T.",
        rating: "3★",
        rotate: -3.5,
        yOffset: 16,
      },
      {
        id: "m2",
        theme: "Seating",
        phrase: "“Hard to grab a table after 9am.”",
        rest: "Amazing espresso, though indoor seats fill fast on rainy days.",
        author: "Ben C.",
        rating: "4★",
        rotate: 0,
        yOffset: 0,
      },
      {
        id: "m3",
        theme: "Pricing",
        phrase: "“A little pricey for a daily stop.”",
        rest: "Definitely weekend-treat quality, and the pastry size is generous.",
        author: "Nora K.",
        rating: "4★",
        rotate: 3.5,
        yOffset: 18,
      },
    ],
  },
  fix: {
    key: "fix",
    label: "Needs fix",
    pct: "6%",
    pctValue: 6,
    countValue: 8,
    count: "8 of 142 reviews",
    accent: "#D92632",
    tint: "#FDECEC",
    ink: "#A61B24",
    glow: "rgba(217, 38, 50, 0.20)",
    takeaway: "Every single wait complaint happened between 9:45am and 11:15am on Saturdays.",
    cards: [
      {
        id: "f1",
        theme: "Peak queue",
        phrase: "“The Saturday line took 22 minutes.”",
        rest: "Pastries were great once we got inside, but rush hour felt chaotic.",
        author: "David R.",
        rating: "2★",
        rotate: -3.5,
        yOffset: 16,
      },
      {
        id: "f2",
        theme: "Pickup flow",
        phrase: "“Pre-orders waited behind walk-ins.”",
        rest: "A separate pickup shelf would cut the doorway bottleneck in half.",
        author: "Priya M.",
        rating: "3★",
        rotate: 0,
        yOffset: 0,
      },
      {
        id: "f3",
        theme: "Clarity",
        phrase: "“No sign saying croissants were gone.”",
        rest: "Waited fifteen minutes before realizing the morning tray was empty.",
        author: "Rohan S.",
        rating: "2★",
        rotate: 3.5,
        yOffset: 18,
      },
    ],
  },
};

const MOOD_LIST: MoodData[] = [MOODS.loved, MOODS.mixed, MOODS.fix];

const SEGMENTS: { key: MoodKey; pct: number; color: string; label: string }[] = [
  { key: "loved", pct: 83, color: "#16A34A", label: "83% Loved" },
  { key: "mixed", pct: 11, color: "#D97706", label: "11% Mixed" },
  { key: "fix", pct: 6, color: "#D92632", label: "6% Needs fix" },
];

export const SentimentShowcase = memo(function SentimentShowcase() {
  const [moodKey, setMoodKey] = useState<MoodKey>("loved");
  const [activeCardIdx, setActiveCardIdx] = useState<number>(1);
  const deckRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery("(min-width: 768px)", false);
  const hasCenteredOnceRef = useRef(false);
  const mood = MOODS[moodKey];

  // Subtle multi-plane scroll depth on desktop only (keeps mobile scroll zero-jitter)
  const { scrollYProgress } = useScroll({
    target: deckRef,
    offset: ["start end", "end start"],
  });
  const sideCardY = useTransform(scrollYProgress, [0, 1], [22, -18]);
  const centerCardY = useTransform(scrollYProgress, [0, 1], [-8, -28]);

  const scrollCardIntoCenter = (idx: number, instant = false) => {
    const scroller = deckRef.current;
    if (!scroller || window.innerWidth >= 768) return;
    const cardEl = scroller.children[idx] as HTMLElement | undefined;
    if (!cardEl) return;
    const targetLeft = cardEl.offsetLeft - (scroller.clientWidth - cardEl.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: instant ? "auto" : "smooth" });
  };

  // Start mobile carousel centered on the middle card so both outer cards peek cleanly
  useEffect(() => {
    if (isDesktop) return;
    const id = window.requestAnimationFrame(() => {
      scrollCardIntoCenter(1, !hasCenteredOnceRef.current);
      hasCenteredOnceRef.current = true;
    });
    return () => window.cancelAnimationFrame(id);
  }, [moodKey, isDesktop]);

  const handleMoodChange = (key: MoodKey) => {
    setMoodKey(key);
    setActiveCardIdx(1);
  };

  const handleCardSelect = (idx: number) => {
    setActiveCardIdx(idx);
    scrollCardIntoCenter(idx, false);
  };

  return (
    <section
      id="sentiment"
      className="relative scroll-mt-20 overflow-x-clip py-[clamp(56px,7.5vw,108px)]"
    >
      {/* Dynamic soft mood light behind the floating glass deck (no GPU blur pass) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[min(78vw,680px)] w-[min(92vw,960px)] -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-700"
        style={{
          background: `radial-gradient(ellipse at center, ${mood.glow} 0%, transparent 70%)`,
        }}
      />

      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        {/* Top Row: Shared Editorial Heading + Live Morphing Percentage */}
        <SectionHeading
          title="Read between the stars."
          description={mood.takeaway}
          aside={
            <div className="flex flex-col items-start md:items-end">
              <motion.span
                style={{ color: mood.accent }}
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.55, ease: SITE_EASE }}
                className="tabular text-[clamp(3.4rem,6.6vw,5.2rem)] leading-[0.9] font-bold tracking-[-0.05em] transition-colors duration-300"
              >
                <AnimatedNumber value={mood.pctValue} suffix="%" duration={0.85} />
              </motion.span>
              <span className="tabular mt-2 text-[14px] font-semibold text-ink-muted">
                <AnimatedNumber value={mood.countValue} duration={0.75} /> of 142 reviews · {mood.label}
              </span>
            </div>
          }
        />

        {/* Minimal Puffy Glass Mood Switcher — unbroken single-row pill slider */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.52, delay: 0.08, ease: SITE_EASE }}
          className="mt-8 flex justify-center md:justify-start"
        >
          <div
            role="tablist"
            aria-label="Filter sentiment lens"
            className="glass-pill grid w-full max-w-[420px] grid-cols-3 gap-1 rounded-full p-1 sm:inline-flex sm:w-auto sm:max-w-none sm:gap-1.5 sm:p-1.5"
          >
            {MOOD_LIST.map((m) => {
              const selected = m.key === moodKey;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleMoodChange(m.key)}
                  className={cn(
                    "relative inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-full px-2 text-[12.5px] font-semibold whitespace-nowrap transition-colors duration-200 sm:px-5 sm:text-[14px]",
                    selected ? "text-white" : "text-ink-secondary hover:text-ink",
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId="sentiment-active-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      style={{ backgroundColor: m.accent }}
                      className="absolute inset-0 rounded-full shadow-[inset_0_2px_1px_rgba(255,255,255,0.38),inset_0_-2px_3px_rgba(0,0,0,0.18),0_10px_20px_-8px_rgba(17,17,19,0.38)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1 sm:gap-2">
                    {!selected && (
                      <span
                        style={{ backgroundColor: m.accent }}
                        className="h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2"
                      />
                    )}
                    <span>{m.label}</span>
                    <span className={cn("tabular hidden text-[12px] min-[400px]:inline sm:text-[12.5px]", selected ? "text-white/85" : "text-ink-muted")}>
                      {m.pct}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Floating Frosted Glass Review Deck — centered middle card with both siblings peeking on phone, fanned deck on md+ */}
        <div
          ref={deckRef}
          className="no-scrollbar -mx-[clamp(16px,4vw,32px)] mt-7 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[16vw] pt-2 pb-4 md:mx-0 md:mt-10 md:grid md:grid-cols-3 md:items-stretch md:gap-5 md:overflow-visible md:px-0 md:pt-0 md:pb-0"
        >
          <AnimatePresence mode="popLayout">
            {mood.cards.map((card, idx) => {
              const focused = activeCardIdx === idx;
              return (
                <motion.div
                  key={`${mood.key}-${card.id}`}
                  style={isDesktop ? { y: idx === 1 ? centerCardY : sideCardY } : {}}
                  className="flex w-[68vw] max-w-[260px] shrink-0 snap-center md:w-auto md:max-w-none md:will-change-transform"
                >
                  <motion.button
                    type="button"
                    onClick={() => handleCardSelect(idx)}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 24,
                      delay: idx * 0.04,
                    }}
                    className={cn(
                      "group flex min-h-[188px] w-full cursor-pointer flex-col justify-between rounded-[22px] p-4.5 text-left transition-all duration-300 md:min-h-[248px] md:rounded-[28px] md:p-7 md:hover:-translate-y-2 md:hover:scale-[1.02] md:hover:rotate-0",
                      focused
                        ? "glass-strong z-10 scale-[1.02] md:-translate-y-1.5 md:scale-[1.02]"
                        : "glass opacity-88 md:opacity-92",
                      idx === 0 && !focused && "md:translate-y-3 md:-rotate-[2.4deg]",
                      idx === 2 && !focused && "md:translate-y-3 md:rotate-[2.4deg]",
                      focused && "md:rotate-0",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        style={{ backgroundColor: mood.tint, color: mood.ink }}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold md:px-3 md:py-1 md:text-[12px]"
                      >
                        {card.theme}
                      </span>
                      <span className="tabular text-[12px] font-bold text-ink-muted md:text-[13px]">
                        {card.rating}
                      </span>
                    </div>

                    <div className="my-3.5 flex flex-col gap-1.5 md:my-5 md:gap-2.5">
                      <p className="text-[16px] leading-[1.26] font-bold tracking-[-0.025em] text-pretty text-ink md:text-[clamp(1.18rem,2vw,1.45rem)] md:leading-[1.24]">
                        {card.phrase}
                      </p>
                      <p className="text-[12.5px] leading-[1.42] text-ink-secondary md:text-[14.5px] md:leading-[1.48]">
                        {card.rest}
                      </p>
                    </div>

                    <div className="flex w-full items-center justify-between text-[11.5px] font-medium text-ink-muted md:text-[13px]">
                      <span>{card.author}</span>
                      <span>Google Review</span>
                    </div>
                  </motion.button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Single Tactile Sentiment Spectrum Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 flex flex-col gap-3 md:mt-14"
        >
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/75 p-0.5 shadow-[inset_0_1px_2px_rgba(17,17,19,0.08)] backdrop-blur-xl">
            {SEGMENTS.map((seg, idx) => {
              const active = seg.key === moodKey;
              return (
                <motion.button
                  key={seg.key}
                  type="button"
                  onClick={() => handleMoodChange(seg.key)}
                  aria-label={`Show ${seg.label}`}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.72, delay: 0.12 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    width: `${seg.pct}%`,
                    backgroundColor: seg.color,
                    opacity: active ? 1 : 0.35,
                  }}
                  className="h-full origin-left cursor-pointer transition-opacity duration-300 first:rounded-l-full last:rounded-r-full hover:opacity-100"
                />
              );
            })}
          </div>
          <div className="tabular flex flex-wrap justify-between gap-2 text-[13px] font-medium text-ink-muted">
            <span>Hearth &amp; Crumb · 142 verified Google reviews</span>
            <span>Tap any mood or segment to explore</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
});
