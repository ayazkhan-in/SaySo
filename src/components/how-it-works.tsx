import { memo } from "react";
import { motion } from "motion/react";
import { Sparkles, Check, AlertCircle } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

export const HowItWorksSection = memo(function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-[clamp(70px,8.5vw,122px)]">
      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: EASE }}
          className="mx-auto flex max-w-[680px] flex-col items-center gap-4 text-center"
        >
          <h2 className="text-[clamp(2.1rem,4.8vw,3.75rem)] leading-[1.03] font-bold tracking-[-0.04em] text-balance text-ink">
            Live in under a minute.
          </h2>
          <p className="max-w-[46ch] text-[clamp(1.06rem,1.45vw,1.25rem)] leading-[1.52] text-pretty text-ink-secondary">
            Built for busy shop owners—not marketing teams or analytics specialists.
          </p>
        </motion.div>

        <div className="mt-[clamp(32px,5vw,52px)] grid grid-cols-1 gap-5 min-[900px]:grid-cols-3">
          {/* Card 1 — Generated Apple-style 3D frosted location pin */}
          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0, ease: EASE }}
            className="glass group flex h-full min-w-0 flex-col overflow-hidden rounded-[32px] p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-[inset_0_1px_0_#fff,0_26px_54px_-22px_rgba(17,17,19,0.16)]"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] bg-[#eceef2]">
              <img
                src="/step-lookup.jpg"
                alt="Frosted glass location pin hovering above a minimal map grid"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
              />
            </div>

            <div className="flex flex-1 flex-col gap-2 px-3 pt-5 pb-4">
              <h3 className="text-[22px] leading-tight font-bold tracking-[-0.025em] text-ink">
                Find your shop
              </h3>
              <p className="text-[15.5px] leading-[1.52] text-ink-secondary">
                Search your Google listing once to lock the exact branch—no OAuth hoops or
                spreadsheets.
              </p>
            </div>
          </motion.article>

          {/* Card 2 — Sculptural Frosted Sentiment Bars & Balance Visual */}
          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
            className="glass group flex h-full min-w-0 flex-col overflow-hidden rounded-[32px] p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-[inset_0_1px_0_#fff,0_26px_54px_-22px_rgba(17,17,19,0.16)]"
          >
            <div
              aria-hidden="true"
              className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-[22px] border border-black/[0.04] bg-[#eef0f5]"
              style={{
                background:
                  "radial-gradient(circle at 24% 25%, rgba(22,163,74,0.14) 0%, transparent 48%), radial-gradient(circle at 82% 76%, rgba(217,38,50,0.14) 0%, transparent 48%), linear-gradient(145deg, #f7f8fb 0%, #eaedf3 100%)",
              }}
            >
              {/* Layered translucent sentiment bars */}
              <div className="flex w-[80%] flex-col gap-2.5 transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
                <div className="flex items-center gap-2.5 rounded-2xl border border-white/95 bg-white/82 px-3 py-2 shadow-[0_10px_24px_-12px_rgba(17,17,19,0.16)] backdrop-blur-xl">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-positive-bg text-positive-ink">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/[0.05]">
                    <div className="h-full w-[83%] rounded-full bg-positive" />
                  </div>
                  <span className="tabular text-[12px] font-bold text-ink">83%</span>
                </div>

                <div className="ml-4 flex items-center gap-2.5 rounded-2xl border border-white/95 bg-white/78 px-3 py-2 shadow-[0_10px_24px_-12px_rgba(17,17,19,0.14)] backdrop-blur-xl">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mixed-bg text-mixed-ink">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/[0.05]">
                    <div className="h-full w-[28%] rounded-full bg-mixed" />
                  </div>
                  <span className="tabular text-[12px] font-bold text-ink">11%</span>
                </div>

                <div className="mr-4 flex items-center gap-2.5 rounded-2xl border border-white/95 bg-white/75 px-3 py-2 shadow-[0_10px_24px_-12px_rgba(17,17,19,0.12)] backdrop-blur-xl">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-negative-bg text-negative-ink">
                    <AlertCircle className="h-3.5 w-3.5" />
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/[0.05]">
                    <div className="h-full w-[14%] rounded-full bg-brand" />
                  </div>
                  <span className="tabular text-[12px] font-bold text-ink">6%</span>
                </div>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-2 px-3 pt-5 pb-4">
              <h3 className="text-[22px] leading-tight font-bold tracking-[-0.025em] text-ink">
                Read what matters
              </h3>
              <p className="text-[15.5px] leading-[1.52] text-ink-secondary">
                Every review is grouped into plain-English praise and fix themes backed by real
                counts.
              </p>
            </div>
          </motion.article>

          {/* Card 3 — Sculptural Overlapping Story Cards Visual */}
          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
            className="glass group flex h-full min-w-0 flex-col overflow-hidden rounded-[32px] p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-[inset_0_1px_0_#fff,0_26px_54px_-22px_rgba(17,17,19,0.16)]"
          >
            <div
              aria-hidden="true"
              className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-[22px] border border-black/[0.04] bg-[#eef0f5]"
              style={{
                background:
                  "radial-gradient(circle at 70% 24%, rgba(217,38,50,0.15) 0%, transparent 50%), radial-gradient(circle at 28% 82%, rgba(17,17,19,0.08) 0%, transparent 48%), linear-gradient(145deg, #f7f8fb 0%, #eaedf3 100%)",
              }}
            >
              {/* Back dark Story card */}
              <div className="absolute -translate-x-10 translate-y-2 -rotate-12 rounded-[18px] border border-white/15 bg-ink p-3.5 text-white shadow-[0_24px_40px_-16px_rgba(17,17,19,0.45)] transition-transform duration-500 ease-out group-hover:-translate-x-12 group-hover:-rotate-[15deg]">
                <div className="flex h-[126px] w-[78px] flex-col justify-between">
                  <span className="h-5 w-5 rounded-[6px] bg-brand" />
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold tracking-tight text-white">4.8 ★</span>
                    <span className="h-1.5 w-full rounded-full bg-white/30" />
                    <span className="h-1.5 w-3/4 rounded-full bg-white/20" />
                  </div>
                </div>
              </div>

              {/* Front pearl glass Story card */}
              <div className="relative z-10 translate-x-9 -translate-y-1 rotate-6 rounded-[18px] border border-white bg-white/94 p-3.5 text-ink shadow-[0_24px_44px_-16px_rgba(17,17,19,0.22)] backdrop-blur-xl transition-transform duration-500 ease-out group-hover:translate-x-11 group-hover:rotate-[9deg]">
                <div className="flex h-[132px] w-[82px] flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="h-5 w-5 rounded-[6px] bg-brand" />
                    <span className="h-2.5 w-8 rounded-full bg-brand-tint" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] font-bold text-brand">★★★★★</span>
                    <span className="h-1.5 w-full rounded-full bg-ink/80" />
                    <span className="h-1.5 w-5/6 rounded-full bg-ink/70" />
                    <span className="h-1.5 w-2/3 rounded-full bg-ink/25" />
                  </div>
                  <span className="h-px w-full bg-black/[0.08]" />
                </div>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-2 px-3 pt-5 pb-4">
              <h3 className="text-[22px] leading-tight font-bold tracking-[-0.025em] text-ink">
                Share when worth it
              </h3>
              <p className="text-[15.5px] leading-[1.52] text-ink-secondary">
                Turn standout 5-star reviews into clean Instagram Stories or crisp PNGs in one tap.
              </p>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
});
