import { memo } from "react";
import { motion } from "motion/react";

export const Footer = memo(function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="pt-[clamp(40px,6vw,72px)] pb-10 md:pb-[clamp(32px,5vw,56px)]"
    >
      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <div className="flex flex-col gap-6 border-t border-black/[0.08] pt-7 md:flex-row md:items-center md:justify-between">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-[18px] font-bold tracking-[-0.03em] text-ink"
          >
            <img src="/sayso-logo.svg" alt="" width={30} height={26} className="h-[26px] w-[30px]" />
            <span>SaySo</span>
          </a>

          <div className="flex flex-wrap gap-5 text-[14px] font-medium text-ink-muted">
            <a href="#sentiment" className="transition-colors hover:text-ink">
              Sentiment
            </a>
            <a href="#walkthrough" className="transition-colors hover:text-ink">
              App tour
            </a>
            <a href="#studio" className="transition-colors hover:text-ink">
              Story Studio
            </a>
            <a href="#faq" className="transition-colors hover:text-ink">
              FAQ
            </a>
          </div>

          <p className="text-[13.5px] text-ink-muted">Made for local businesses.</p>
        </div>
      </div>
    </motion.footer>
  );
});
