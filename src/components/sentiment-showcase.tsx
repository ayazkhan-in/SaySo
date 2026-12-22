import { memo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";

type MoodKey = "loved" | "mixed" | "fix";

interface MoodData {
  key: MoodKey;
  label: string;
  pct: string;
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
  const mood = MOODS[moodKey];

  const handleMoodChange = (key: MoodKey) => {
    setMoodKey(key);
    setActiveCardIdx(1);
  };

  return (
    <section
      id="sentiment"
      className="relative overflow-x-clip py-[clamp(76px,10vw,140px)]"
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
        {/* Top Row: Giant Minimal Heading + Live Morphing Percentage */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end"
        >
          <div className="flex max-w-[600px] flex-col gap-3">
            <h2 className="text-[clamp(2.25rem,5.2vw,4.1rem)] leading-[0.98] font-bold tracking-[-0.045em] text-balance text-ink">
              Read between the stars.
            </h2>
            <p className="max-w-[42ch] text-[clamp(1.06rem,1.5vw,1.25rem)] leading-[1.5] text-pretty text-ink-secondary">
              {mood.takeaway}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end">
            <AnimatePresence mode="wait">
              <motion.span
                key={mood.key}
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.94 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                style={{ color: mood.accent }}
                className="tabular text-[clamp(3.6rem,7vw,5.6rem)] leading-[0.9] font-bold tracking-[-0.05em]"
              >
                {mood.pct}
              </motion.span>
            </AnimatePresence>
            <span className="tabular mt-2 text-[14px] font-semibold text-ink-muted">
              {mood.count} · {mood.label}
            </span>
          </div>
        </motion.div>

        {/* Minimal Puffy Glass Mood Switcher — dead center */}
        <div className="mt-8 flex justify-center">
          <div
            role="tablist"
            aria-label="Filter sentiment lens"
            className="glass-pill inline-flex flex-wrap justify-center gap-1.5 rounded-full p-1.5"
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
                    "relative inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors duration-200",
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
                  <span className="relative z-10 inline-flex items-center gap-2">
                    {!selected && (
                      <span
                        style={{ backgroundColor: m.accent }}
                        className="h-2 w-2 rounded-full"
                      />
                    )}
                    <span>{m.label}</span>
                    <span className={cn("tabular text-[12.5px]", selected ? "text-white/85" : "text-ink-muted")}>
                      {m.pct}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Floating Frosted Glass Review Deck — Tactile & Spacious */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:mt-12 md:grid-cols-3 md:items-stretch md:gap-6">
          <AnimatePresence mode="popLayout">
            {mood.cards.map((card, idx) => {
              const focused = activeCardIdx === idx;
              return (
                <motion.button
                  key={`${mood.key}-${card.id}`}
                  type="button"
                  onClick={() => setActiveCardIdx(idx)}
                  initial={{ opacity: 0, y: 26, scale: 0.94, rotate: card.rotate }}
                  animate={{
                    opacity: focused ? 1 : 0.88,
                    y: focused ? -6 : card.yOffset,
                    scale: focused ? 1.03 : 0.985,
                    rotate: focused ? 0 : card.rotate,
                  }}
                  exit={{ opacity: 0, y: -16, scale: 0.94 }}
                  whileHover={{ y: -8, scale: 1.02, rotate: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 24,
                    delay: idx * 0.04,
                  }}
                  className={cn(
                    "group flex min-h-[248px] cursor-pointer flex-col justify-between rounded-[32px] p-7 text-left transition-shadow duration-300",
                    focused ? "glass-strong z-10" : "glass",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      style={{ backgroundColor: mood.tint, color: mood.ink }}
                      className="rounded-full px-3 py-1 text-[12px] font-semibold"
                    >
                      {card.theme}
                    </span>
                    <span className="tabular text-[13px] font-bold text-ink-muted">
                      {card.rating}
                    </span>
                  </div>

                  <div className="my-5 flex flex-col gap-2.5">
                    <p className="text-[clamp(1.22rem,2vw,1.45rem)] leading-[1.24] font-bold tracking-[-0.025em] text-pretty text-ink">
                      {card.phrase}
                    </p>
                    <p className="text-[14.5px] leading-[1.48] text-ink-secondary">{card.rest}</p>
                  </div>

                  <div className="flex items-center justify-between text-[13px] font-medium text-ink-muted">
                    <span>{card.author}</span>
                    <span>Google Review</span>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Single Tactile Sentiment Spectrum Bar */}
        <div className="mt-12 flex flex-col gap-3 md:mt-14">
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/75 p-0.5 shadow-[inset_0_1px_2px_rgba(17,17,19,0.08)] backdrop-blur-xl">
            {SEGMENTS.map((seg) => {
              const active = seg.key === moodKey;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => handleMoodChange(seg.key)}
                  aria-label={`Show ${seg.label}`}
                  style={{
                    width: `${seg.pct}%`,
                    backgroundColor: seg.color,
                    opacity: active ? 1 : 0.35,
                  }}
                  className="h-full cursor-pointer transition-all duration-300 first:rounded-l-full last:rounded-r-full hover:opacity-100"
                />
              );
            })}
          </div>
          <div className="tabular flex flex-wrap justify-between gap-2 text-[13px] font-medium text-ink-muted">
            <span>Hearth &amp; Crumb · 142 verified Google reviews</span>
            <span>Tap any mood or segment to explore</span>
          </div>
        </div>
      </div>
    </section>
  );
});
