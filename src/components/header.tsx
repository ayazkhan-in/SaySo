import { memo, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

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
      <nav
        aria-label="Main navigation"
        className={cn(
          "pointer-events-auto mx-auto flex min-h-[58px] max-w-[1160px] items-center justify-between gap-4 rounded-full border border-white/95 py-[7px] pr-[9px] pl-3.5 transition-all duration-200",
          scrolled ? "glass-strong" : "glass",
        )}
      >
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-[18px] font-bold tracking-[-0.03em] text-ink"
        >
          <img src="/sayso-logo.svg" alt="" width={34} height={30} className="h-[30px] w-[34px]" />
          <span>SaySo</span>
        </a>

        <div className="hidden items-center gap-1.5 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[14px] font-medium text-ink-secondary transition-colors hover:bg-black/[0.05] hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </div>

        <a
          href="#find-shop"
          className="btn-bevel-primary inline-flex min-h-[40px] items-center justify-center rounded-full px-[18px] text-[14px] font-semibold tracking-[-0.012em] whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965]"
        >
          Find your shop
        </a>
      </nav>
    </header>
  );
});
