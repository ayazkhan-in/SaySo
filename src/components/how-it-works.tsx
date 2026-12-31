import { memo, useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Sparkles, Check, AlertCircle } from "lucide-react";
import { AnimatedNumber } from "@/components/animated-number";
import { SectionHeading, SITE_EASE as EASE, useMediaQuery } from "@/components/scroll-primitives";

const BAR_ROWS = [
  {
    id: "loved",
    icon: "check" as const,
    iconClass: "bg-positive-bg text-positive-ink",
    barClass: "bg-positive",
    width: "83%",
    pct: 83,
    offsetClass: "",
    rowClass: "bg-white/84",
  },
  {
    id: "mixed",
    icon: "sparkles" as const,
    iconClass: "bg-mixed-bg text-mixed-ink",
    barClass: "bg-mixed",
    width: "28%",
    pct: 11,
    offsetClass: "ml-3 min-[900px]:ml-4",
    rowClass: "bg-white/80",
  },
  {
    id: "fix",
    icon: "alert" as const,
    iconClass: "bg-negative-bg text-negative-ink",
    barClass: "bg-brand",
    width: "14%",
    pct: 6,
    offsetClass: "mr-3 min-[900px]:mr-4",
    rowClass: "bg-white/76",
  },
] as const;

export const HowItWorksSection = memo(function HowItWorksSection() {
  const gridRef = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery("(min-width: 900px)", false);
  const { scrollYProgress } = useScroll({
    target: gridRef,
    offset: ["start end", "end start"],
  });
  const lineScale = useTransform(scrollYProgress, [0.18, 0.6], [0, 1]);
  const cardMidY = useTransform(scrollYProgress, [0, 1], [18, -16]);

  return (
    <section id="how-it-works" className="overflow-x-clip py-[clamp(48px,7vw,108px)]">
      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <SectionHeading
          title="Live in under a minute."
          description="Built for busy shop owners—not marketing teams or analytics specialists."
        />

        <div ref={gridRef} className="relative mt-[clamp(24px,4.5vw,48px)]">
          {/* Subtle scroll-drawn horizontal flow line linking step 1 → 2 → 3 on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[116px] right-[16%] left-[16%] hidden h-[2px] overflow-hidden rounded-full bg-black/[0.05] min-[900px]:block"
          >
            <motion.div
              style={{ scaleX: lineScale }}
              className="h-full origin-left bg-gradient-to-r from-brand/55 via-positive/55 to-brand/55"
            />
          </div>

          <div className="relative z-10 mx-auto grid max-w-[296px] grid-cols-1 gap-3.5 sm:max-w-[340px] min-[900px]:max-w-none min-[900px]:grid-cols-3 min-[900px]:gap-5">
          {/* Card 1 — Generated Apple-style 3D frosted location pin */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.45, delay: 0, ease: EASE }}
            className="glass group flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] p-2 transition-[box-shadow,background-color] duration-300 hover:shadow-[inset_0_1px_0_#fff,0_26px_54px_-22px_rgba(17,17,19,0.16)] min-[900px]:rounded-[28px] min-[900px]:p-3 min-[900px]:hover:-translate-y-1"
          >
            <div className="relative h-[132px] w-full overflow-hidden rounded-[15px] bg-[#eceef2] sm:h-[146px] min-[900px]:h-auto min-[900px]:aspect-[16/10] min-[900px]:rounded-[18px]">
              <motion.img
                src="/step-lookup.webp"
                alt="Frosted glass location pin hovering above a minimal map grid"
                width={720}
                height={405}
                loading="lazy"
                decoding="async"
                initial={{ scale: 1.07 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.75, ease: EASE }}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
              />
            </div>

            <div className="flex flex-1 flex-col gap-1 px-2 pt-2.5 pb-2 min-[900px]:gap-2 min-[900px]:px-3 min-[900px]:pt-5 min-[900px]:pb-4">
              <h3 className="text-[16.5px] leading-tight font-bold tracking-[-0.025em] text-ink min-[900px]:text-[22px]">
                Find your shop
              </h3>
              <p className="text-[13px] leading-[1.44] text-ink-secondary min-[900px]:text-[15.5px] min-[900px]:leading-[1.52]">
                Search your Google listing once to lock the exact branch—no OAuth hoops or
                spreadsheets.
              </p>
            </div>
          </motion.article>

          {/* Card 2 — Animated Frosted Sentiment Bars & Counting Numbers */}
          <motion.div style={isDesktop ? { y: cardMidY } : {}} className="h-full">
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.45, delay: 0.06, ease: EASE }}
            className="glass group flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] p-2 transition-[box-shadow,background-color] duration-300 hover:shadow-[inset_0_1px_0_#fff,0_26px_54px_-22px_rgba(17,17,19,0.16)] min-[900px]:rounded-[28px] min-[900px]:p-3 min-[900px]:hover:-translate-y-1"
          >
            <div
              aria-hidden="true"
              className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-[15px] border border-black/[0.04] bg-[#eef0f5] sm:h-[146px] min-[900px]:h-auto min-[900px]:aspect-[16/10] min-[900px]:rounded-[18px]"
              style={{
                background:
                  "radial-gradient(circle at 24% 25%, rgba(22,163,74,0.14) 0%, transparent 48%), radial-gradient(circle at 82% 76%, rgba(217,38,50,0.14) 0%, transparent 48%), linear-gradient(145deg, #f7f8fb 0%, #eaedf3 100%)",
              }}
            >
              <div className="flex w-[86%] scale-[0.86] flex-col gap-1.5 transition-transform duration-500 ease-out group-hover:-translate-y-0.5 sm:scale-[0.94] min-[900px]:w-[80%] min-[900px]:scale-100 min-[900px]:gap-2.5">
                {BAR_ROWS.map((row, idx) => (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ duration: 0.45, delay: 0.14 + idx * 0.1, ease: EASE }}
                    className={`flex items-center gap-2 rounded-2xl border border-white/95 px-2.5 py-1.5 shadow-[0_10px_24px_-12px_rgba(17,17,19,0.14)] min-[900px]:gap-2.5 min-[900px]:px-3 min-[900px]:py-2 ${row.offsetClass} ${row.rowClass}`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full min-[900px]:h-6 min-[900px]:w-6 ${row.iconClass}`}
                    >
                      {row.icon === "check" ? (
                        <Check className="h-3 w-3 min-[900px]:h-3.5 min-[900px]:w-3.5" strokeWidth={2.6} />
                      ) : row.icon === "sparkles" ? (
                        <Sparkles className="h-3 w-3 min-[900px]:h-3.5 min-[900px]:w-3.5" />
                      ) : (
                        <AlertCircle className="h-3 w-3 min-[900px]:h-3.5 min-[900px]:w-3.5" />
                      )}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/[0.05] min-[900px]:h-2.5">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.35 }}
                        transition={{ duration: 0.85, delay: 0.22 + idx * 0.1, ease: EASE }}
                        style={{ width: row.width }}
                        className={`h-full origin-left rounded-full ${row.barClass}`}
                      />
                    </div>
                    <AnimatedNumber
                      value={row.pct}
                      suffix="%"
                      duration={0.85}
                      delay={0.22 + idx * 0.1}
                      className="tabular min-w-[28px] text-right text-[11.5px] font-bold text-ink min-[900px]:text-[12px]"
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-1 px-2 pt-2.5 pb-2 min-[900px]:gap-2 min-[900px]:px-3 min-[900px]:pt-5 min-[900px]:pb-4">
              <h3 className="text-[16.5px] leading-tight font-bold tracking-[-0.025em] text-ink min-[900px]:text-[22px]">
                Read what matters
              </h3>
              <p className="text-[13px] leading-[1.44] text-ink-secondary min-[900px]:text-[15.5px] min-[900px]:leading-[1.52]">
                Every review is grouped into plain-English praise and fix themes backed by real
                counts.
              </p>
            </div>
          </motion.article>
          </motion.div>

          {/* Card 3 — Sculptural Overlapping Story Cards Visual */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.45, delay: 0.12, ease: EASE }}
            className="glass group flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] p-2 transition-[box-shadow,background-color] duration-300 hover:shadow-[inset_0_1px_0_#fff,0_26px_54px_-22px_rgba(17,17,19,0.16)] min-[900px]:rounded-[28px] min-[900px]:p-3 min-[900px]:hover:-translate-y-1"
          >
            <div
              aria-hidden="true"
              className="relative flex h-[132px] w-full items-center justify-center overflow-hidden rounded-[15px] border border-black/[0.04] bg-[#eef0f5] sm:h-[146px] min-[900px]:h-auto min-[900px]:aspect-[16/10] min-[900px]:rounded-[18px]"
              style={{
                background:
                  "radial-gradient(circle at 70% 24%, rgba(217,38,50,0.15) 0%, transparent 50%), radial-gradient(circle at 28% 82%, rgba(17,17,19,0.08) 0%, transparent 48%), linear-gradient(145deg, #f7f8fb 0%, #eaedf3 100%)",
              }}
            >
              <div className="relative flex scale-[0.72] items-center justify-center sm:scale-[0.82] min-[900px]:scale-100">
                {/* Back dark Story card */}
                <motion.div
                  initial={{ opacity: 0, x: -16, y: 12, rotate: -4 }}
                  whileInView={{ opacity: 1, x: -40, y: 8, rotate: -12 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.72, delay: 0.18, ease: EASE }}
                  className="absolute rounded-[18px] border border-white/15 bg-ink p-3.5 text-white shadow-[0_24px_40px_-16px_rgba(17,17,19,0.45)]"
                >
                  <div className="flex h-[126px] w-[78px] flex-col justify-between transition-transform duration-500 ease-out group-hover:-translate-x-1.5 group-hover:-rotate-3">
                    <span className="h-5 w-5 rounded-[6px] bg-brand" />
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-bold tracking-tight text-white">4.8 ★</span>
                      <span className="h-1.5 w-full rounded-full bg-white/30" />
                      <span className="h-1.5 w-3/4 rounded-full bg-white/20" />
                    </div>
                  </div>
                </motion.div>

                {/* Front pearl glass Story card */}
                <motion.div
                  initial={{ opacity: 0, x: 14, y: 10, rotate: 0 }}
                  whileInView={{ opacity: 1, x: 36, y: -4, rotate: 6 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.72, delay: 0.24, ease: EASE }}
                  className="relative z-10 rounded-[18px] border border-white bg-white/96 p-3.5 text-ink shadow-[0_24px_44px_-16px_rgba(17,17,19,0.22)]"
                >
                  <div className="flex h-[132px] w-[82px] flex-col justify-between transition-transform duration-500 ease-out group-hover:translate-x-1.5 group-hover:rotate-3">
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
                </motion.div>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-1 px-2 pt-2.5 pb-2 min-[900px]:gap-2 min-[900px]:px-3 min-[900px]:pt-5 min-[900px]:pb-4">
              <h3 className="text-[16.5px] leading-tight font-bold tracking-[-0.025em] text-ink min-[900px]:text-[22px]">
                Share when worth it
              </h3>
              <p className="text-[13px] leading-[1.44] text-ink-secondary min-[900px]:text-[15.5px] min-[900px]:leading-[1.52]">
                Turn standout 5-star reviews into clean Instagram Stories or crisp PNGs in one tap.
              </p>
            </div>
          </motion.article>
          </div>
        </div>
      </div>
    </section>
  );
});
