import { memo, useEffect, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { navigate } from "@/lib/router";

const EASE = [0.22, 1, 0.36, 1] as const;

const NAV_LINKS = [
  { href: "#sentiment", label: "Sentiment" },
  { href: "#walkthrough", label: "App tour" },
  { href: "#studio", label: "Story Studio" },
  { href: "#faq", label: "FAQ" },
] as const;

export const Header = memo(function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="pointer-events-none sticky top-0 z-50 w-full px-[clamp(16px,4vw,32px)] pt-3">
      {/* Animate GPU-only transform/opacity instead of maxWidth to avoid 60fps load layout thrashing */}
      <motion.nav
        aria-label="Main navigation"
        initial={{ opacity: 0, y: -10, scaleX: 0.94 }}
        animate={{ opacity: 1, y: 0, scaleX: 1 }}
        transition={{ duration: 0.55, ease: EASE }}
        className={cn(
          "pointer-events-auto mx-auto flex min-h-[54px] w-full max-w-[1160px] items-center justify-between gap-3 overflow-hidden rounded-full border border-white/95 py-1.5 pr-2 pl-3 transition-[background-color,box-shadow,border-color] duration-200 md:min-h-[58px] md:gap-4 md:py-[7px] md:pr-[9px] md:pl-3.5 md:backdrop-blur-[8px]",
          scrolled ? "glass-strong" : "glass",
        )}
      >
        <motion.a
          href="#top"
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: EASE }}
          className="inline-flex shrink-0 items-center gap-2 text-[17px] font-bold tracking-[-0.03em] text-ink md:gap-2.5 md:text-[18px]"
        >
          <img src="/sayso-logo.svg" alt="" width={34} height={30} className="h-[27px] w-[30px] md:h-[30px] md:w-[34px]" />
          <span>SaySo</span>
        </motion.a>

        <div className="hidden items-center gap-1.5 md:flex">
          {NAV_LINKS.map((link, idx) => (
            <motion.a
              key={link.href}
              href={link.href}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.18 + idx * 0.04, ease: EASE }}
              className="rounded-full px-3.5 py-2 text-[14px] font-medium whitespace-nowrap text-ink-secondary transition-colors hover:bg-black/[0.05] hover:text-ink"
            >
              {link.label}
            </motion.a>
          ))}
        </div>

        <motion.a
          href="/app"
          onClick={(e) => {
            e.preventDefault();
            navigate("/app");
          }}
          initial={{ opacity: 0, x: 6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.14, ease: EASE }}
          className="btn-bevel-primary inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-full px-4 text-[13.5px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965] md:min-h-[40px] md:px-[18px] md:text-[14px]"
        >
          Open app
        </motion.a>
      </motion.nav>
    </header>
  );
});
