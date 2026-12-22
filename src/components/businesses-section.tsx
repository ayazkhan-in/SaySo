import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Coffee,
  Dumbbell,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Utensils,
} from "lucide-react";
import type { VerticalKey } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";

interface BusinessCardItem {
  id: string;
  title: string;
  description: string;
  chip: string;
  tone: "brand" | "positive" | "mixed" | "neutral";
  image: string;
  vertical: VerticalKey;
  icon: ReactNode;
}

const BUSINESS_CARDS: BusinessCardItem[] = [
  {
    id: "cafes",
    title: "Cafes",
    description: "Spot signature drinks, rush-hour waits, and warm hospitality.",
    chip: "4.8 ★ · Pastries & waits",
    tone: "brand",
    image:
      "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=480&q=72&fm=webp",
    vertical: "cafe",
    icon: <Coffee className="h-[16px] w-[16px]" />,
  },
  {
    id: "salons",
    title: "Salons",
    description: "Celebrate stylist shoutouts and catch booking delays early.",
    chip: "4.9 ★ · Color accuracy",
    tone: "positive",
    image:
      "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=480&q=72&fm=webp",
    vertical: "salon",
    icon: <Scissors className="h-[16px] w-[16px]" />,
  },
  {
    id: "clinics",
    title: "Clinics",
    description: "Sensitive health details are scrubbed automatically before sharing.",
    chip: "Privacy scrubbed",
    tone: "positive",
    image:
      "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=480&q=72&fm=webp",
    vertical: "clinic",
    icon: <ShieldCheck className="h-[16px] w-[16px]" />,
  },
  {
    id: "gyms",
    title: "Gyms",
    description: "Track equipment upkeep, class energy, and coach praise.",
    chip: "4.7 ★ · Coaching quality",
    tone: "mixed",
    image:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=480&q=72&fm=webp",
    vertical: "gym",
    icon: <Dumbbell className="h-[16px] w-[16px]" />,
  },
  {
    id: "retail",
    title: "Retail",
    description: "See what brings regulars back and where stock runs thin.",
    chip: "4.9 ★ · Staff picks",
    tone: "neutral",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=480&q=72&fm=webp",
    vertical: "retail",
    icon: <ShoppingBag className="h-[16px] w-[16px]" />,
  },
  {
    id: "restaurants",
    title: "Restaurants",
    description: "Surface standout dishes, pacing notes, and server love.",
    chip: "Live theme detection",
    tone: "brand",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=480&q=72&fm=webp",
    vertical: "cafe",
    icon: <Utensils className="h-[16px] w-[16px]" />,
  },
  {
    id: "wellness",
    title: "Wellness & Spas",
    description: "Highlight calm ambience and care—always privacy safe.",
    chip: "Auto-scrubbed",
    tone: "positive",
    image:
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=480&q=72&fm=webp",
    vertical: "clinic",
    icon: <Sparkles className="h-[16px] w-[16px]" />,
  },
];

const TONE_MAP = {
  brand: "bg-brand-tint/85 text-brand-ink",
  positive: "bg-positive-bg/90 text-positive-ink",
  mixed: "bg-mixed-bg/90 text-mixed-ink",
  neutral: "bg-black/[0.05] text-ink-secondary",
} as const;

interface BusinessesSectionProps {
  onSelectVertical: (key: VerticalKey) => void;
}

const LOOP_ITEMS = [...BUSINESS_CARDS, ...BUSINESS_CARDS];

export const BusinessesSection = memo(function BusinessesSection({ onSelectVertical }: BusinessesSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [marqueeActive, setMarqueeActive] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setMarqueeActive(entry.isIntersecting);
      },
      { rootMargin: "160px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="businesses"
      className={cn(
        "cv-auto overflow-x-clip pt-[clamp(70px,8.5vw,122px)] pb-[clamp(44px,5.5vw,76px)]",
        !marqueeActive && "marquee-paused",
      )}
    >
      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex max-w-[680px] flex-col items-center gap-4 text-center"
        >
          <h2 className="text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.03] font-bold tracking-[-0.04em] text-balance text-ink">
            Made for the shops people walk into.
          </h2>
          <p className="max-w-[46ch] text-[clamp(1.06rem,1.45vw,1.25rem)] leading-[1.52] text-pretty text-ink-secondary">
            Themes adapt automatically to what your customers actually talk about.
          </p>
        </motion.div>
      </div>

      {/* Infinite Smooth Marquee Carousel with framed frosted-glass cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="marquee-viewport marquee-mask mt-[clamp(24px,4vw,40px)] w-full overflow-x-clip pt-6 pb-14"
        aria-label="Local business types supported by SaySo"
      >
        <div className="marquee-track flex gap-5 pr-5">
          {LOOP_ITEMS.map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={() => onSelectVertical(item.vertical)}
              className="glass group flex w-[264px] shrink-0 cursor-pointer flex-col overflow-hidden rounded-[28px] p-2.5 text-left transition-all duration-250 ease-out hover:-translate-y-1.5 hover:bg-white/95 sm:w-[320px]"
            >
              {/* Framed crisp photo — concentric radius (28px - 10px = 18px), zero overlay text */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-black/[0.04]">
                <img
                  src={item.image}
                  alt={`${item.title} local business`}
                  width={320}
                  height={200}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                />
                <span className="absolute top-3 left-3 inline-flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/95 bg-white/95 text-ink shadow-[0_6px_16px_-6px_rgba(17,17,19,0.2)]">
                  {item.icon}
                </span>
              </div>

              {/* Clean frosted card body below photo */}
              <div className="flex flex-1 flex-col justify-between gap-4 px-3 pt-4 pb-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[20px] leading-tight font-bold tracking-[-0.025em] text-ink">
                      {item.title}
                    </h3>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/[0.06] bg-white/80 text-ink-muted transition-all duration-200 group-hover:border-brand/20 group-hover:bg-brand-tint group-hover:text-brand-ink">
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                  <p className="text-[14px] leading-[1.46] text-ink-secondary">
                    {item.description}
                  </p>
                </div>

                <div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-1 text-[11.5px] font-semibold",
                      TONE_MAP[item.tone],
                    )}
                  >
                    {item.chip}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </motion.div>
    </section>
  );
});
