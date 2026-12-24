import { memo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus } from "lucide-react";
import { SITE_EASE as EASE, useMediaQuery } from "@/components/scroll-primitives";
import { cn } from "@/lib/utils";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    id: "oauth",
    question: "Do I need to connect my Google login?",
    answer:
      "No. Just search your shop’s public Google listing once to lock the exact branch and preview your review pulse—zero risky day-one Google permissions or OAuth hurdles.",
  },
  {
    id: "sentiment",
    question: "How does SaySo understand my reviews?",
    answer:
      "SaySo reads your verified Google reviews in batches to group real praise, mixed feedback, and recurring fixes. Every rating, count, and percentage is calculated directly from your review rows—never guessed.",
  },
  {
    id: "privacy",
    question: "How do you protect customer and clinic privacy?",
    answer:
      "Story cards show first name + last initial only by default. For clinics and wellness studios, sensitive medical or personal health details are scrubbed automatically before display or export, and you can delete your shop data anytime.",
  },
  {
    id: "low-volume",
    question: "What if my shop is new and has few reviews?",
    answer:
      "SaySo uses honest low-volume mode: shops wait until 10 verified Google reviews before summarizing theme percentages, so you never get misleading trends from a handful of posts.",
  },
  {
    id: "autopost",
    question: "Does SaySo post to Instagram automatically?",
    answer:
      "Never. Nothing posts or exports without your approval. When you find a review worth sharing, tap Share on your phone or save a crisp PNG for Instagram Stories and WhatsApp.",
  },
  {
    id: "pwa",
    question: "Do I need to download an app?",
    answer:
      "No App Store download needed. SaySo runs right in your phone or desktop browser, so owners can open a link and see insights in under a minute.",
  },
];

export const FaqSection = memo(function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQS[0]?.id ?? null);
  const isDesktop = useMediaQuery("(min-width: 1024px)", false);

  return (
    <section id="faq" className="scroll-mt-20 py-[clamp(48px,7vw,104px)]">
      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <div className="grid grid-cols-1 items-start gap-[clamp(28px,6vw,72px)] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          {/* Left Sticky Minimal Heading (static on mobile to eliminate scroll jitter) */}
          <div className="flex flex-col gap-3 lg:sticky lg:top-28">
            <h2 className="text-[clamp(2.15rem,4.6vw,3.65rem)] leading-[1.02] font-bold tracking-[-0.042em] text-balance text-ink">
              Questions, answered.
            </h2>
            <p className="max-w-[38ch] text-[clamp(1.02rem,1.35vw,1.18rem)] leading-[1.52] text-pretty text-ink-secondary">
              Everything local business owners ask before trying SaySo.
            </p>
          </div>

          {/* Right Frosted Glass Accordion — zero CSS transition-all fighting Motion animations */}
          <div className="flex flex-col gap-2.5 sm:gap-3">
            {FAQS.map((item, idx) => {
              const isOpen = openId === item.id;
              return (
                <motion.div
                  key={item.id}
                  initial={isDesktop ? { opacity: 0, y: 12 } : false}
                  whileInView={isDesktop ? { opacity: 1, y: 0 } : {}}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.38, delay: idx * 0.035, ease: EASE }}
                  className={cn(
                    "overflow-hidden rounded-[20px] transition-[background-color,box-shadow,border-color] duration-200 sm:rounded-[24px]",
                    isOpen ? "glass-strong" : "glass hover:bg-white/95",
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4.5 py-4 text-left sm:gap-4 sm:px-6 sm:py-5"
                  >
                    <span className="text-[15px] leading-[1.35] font-semibold tracking-[-0.018em] text-ink sm:text-[16.5px]">
                      {item.question}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color] duration-200 sm:h-8 sm:w-8",
                        isOpen
                          ? "rotate-45 bg-brand text-white"
                          : "bg-black/[0.05] text-ink-secondary",
                      )}
                    >
                      <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.4} />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-panel-${item.id}`}
                        role="region"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <p className="px-4.5 pb-4 text-[13.5px] leading-[1.54] text-ink-secondary sm:px-6 sm:pb-5 sm:text-[15px] sm:leading-[1.58]">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
});
