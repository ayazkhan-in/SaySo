import { memo, useEffect, useState } from "react";
import { Home, MessageSquareText, Search, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { id: "top", href: "#top", label: "Home", Icon: Home },
  { id: "sentiment", href: "#sentiment", label: "Sentiment", Icon: MessageSquareText },
  { id: "studio", href: "#studio", label: "Create", Icon: Sparkles },
  { id: "find-shop", href: "#find-shop", label: "Lookup", Icon: Search },
] as const;

export const MobileDock = memo(function MobileDock() {
  const [activeId, setActiveId] = useState<string>("top");

  useEffect(() => {
    const sections = ITEMS.map((item) => ({
      id: item.id,
      el: document.getElementById(item.id),
    }));
    let rafId: number | null = null;

    const updateActive = () => {
      rafId = null;
      const threshold = window.innerHeight * 0.42;
      let current = "top";
      for (const { id, el } of sections) {
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = id;
        }
      }
      setActiveId((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed right-3.5 bottom-[max(12px,env(safe-area-inset-bottom))] left-3.5 z-60 grid grid-cols-4 gap-1 rounded-full border border-white/95 bg-white/86 p-1.5 shadow-[inset_0_1px_0_#fff,0_18px_40px_-12px_rgba(17,17,19,0.22),0_2px_8px_-2px_rgba(17,17,19,0.08)] backdrop-blur-2xl md:hidden"
    >
      {ITEMS.map(({ id, href, label, Icon }) => {
        const active = activeId === id;
        return (
          <a
            key={id}
            href={href}
            className={cn(
              "flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors",
              active ? "bg-brand-tint text-brand-ink" : "text-ink-muted",
            )}
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </a>
        );
      })}
    </nav>
  );
});
