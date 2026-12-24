import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "motion/react";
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
import { SectionHeading, useMediaQuery } from "@/components/scroll-primitives";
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
  const isDesktop = useMediaQuery("(min-width: 768px)", false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const trackShiftX = useTransform(scrollYProgress, [0, 1], [36, -54]);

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
        "overflow-x-clip py-[clamp(48px,7vw,104px)]",
        !marqueeActive && "marquee-paused",
      )}
    >
      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <SectionHeading
          align="center"
          title="Made for the shops people walk into."
          description="Themes adapt automatically to what your customers actually talk about."
        />
      </div>

      {/* Infinite Smooth Marquee Carousel (scroll-nudged on desktop only for zero mobile jitter) */}
      <motion.div
        style={isDesktop ? { x: trackShiftX } : {}}
        className="marquee-viewport marquee-mask mt-[clamp(22px,4vw,40px)] w-full overflow-x-clip pt-3 pb-5 md:will-change-transform"
        aria-label="Local business types supported by SaySo"
      >
        <div className="marquee-track flex gap-3.5 pr-3.5 sm:gap-5 sm:pr-5">
          {LOOP_ITEMS.map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={() => onSelectVertical(item.vertical)}
              className="glass group flex w-[224px] shrink-0 cursor-pointer flex-col overflow-hidden rounded-[22px] p-2 text-left transition-all duration-250 ease-out hover:-translate-y-1.5 hover:bg-white/95 sm:w-[300px] sm:rounded-[28px] sm:p-2.5"
            >
              {/* Framed crisp photo — concentric radius, zero overlay text */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[15px] bg-black/[0.04] sm:rounded-[18px]">
                <img
                  src={item.image}
                  alt={`${item.title} local business`}
                  width={320}
                  height={200}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/95 bg-white/95 text-ink shadow-[0_6px_16px_-6px_rgba(17,17,19,0.2)] sm:top-3 sm:left-3 sm:h-9 sm:w-9 sm:rounded-[12px]">
                  {item.icon}
                </span>
              </div>

              {/* Clean frosted card body below photo */}
              <div className="flex flex-1 flex-col justify-between gap-2.5 px-2 pt-3 pb-2 sm:gap-4 sm:px-3 sm:pt-4 sm:pb-3">
                <div className="flex flex-col gap-1 sm:gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[16.5px] leading-tight font-bold tracking-[-0.025em] text-ink sm:text-[20px]">
                      {item.title}
                    </h3>
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/[0.06] bg-white/80 text-ink-muted transition-all duration-200 group-hover:border-brand/20 group-hover:bg-brand-tint group-hover:text-brand-ink sm:h-7 sm:w-7">
                      <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-3.5 sm:w-3.5" />
                    </span>
                  </div>
                  <p className="text-[12.5px] leading-[1.42] text-ink-secondary sm:text-[14px] sm:leading-[1.46]">
                    {item.description}
                  </p>
                </div>

                <div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold sm:px-2.5 sm:py-1 sm:text-[11.5px]",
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
