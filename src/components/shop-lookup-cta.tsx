import { Suspense, lazy, memo, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "motion/react";
import { ChevronRight, Search } from "lucide-react";
import { SAMPLE_LISTINGS, type ShopListing } from "@/lib/sayso-data";

const MobileShopGuide = lazy(() =>
  import("@/components/mobile-shop-guide").then((m) => ({ default: m.MobileShopGuide })),
);

interface ShopLookupCtaProps {
  onSelectListing: (listing: ShopListing) => void;
}

export const ShopLookupCta = memo(function ShopLookupCta({ onSelectListing }: ShopLookupCtaProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768,
  );
  const [guideNearViewport, setGuideNearViewport] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const normalized = query.trim().toLowerCase();
  const matches = normalized
    ? SAMPLE_LISTINGS.filter((s) =>
        `${s.name} ${s.address} ${s.vertical}`.toLowerCase().includes(normalized),
      )
    : SAMPLE_LISTINGS.slice(0, 3);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const handlePreviewClick = () => {
    const target = matches[0] ?? SAMPLE_LISTINGS[0];
    if (!target) return;
    setOpen(false);
    onSelectListing(target);
  };

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "center center"],
  });
  const cardScale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const cardY = useTransform(scrollYProgress, [0, 1], [28, 0]);

  // Only load the 260 KB mobile guide avatar chunk when the user scrolls near #find-shop.
  useEffect(() => {
    if (!isMobile || guideNearViewport) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setGuideNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setGuideNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isMobile, guideNearViewport]);

  return (
    <section
      ref={sectionRef}
      id="find-shop"
      className="scroll-mt-20 overflow-x-clip pt-[clamp(44px,6vw,84px)] pb-[clamp(56px,7vw,96px)]"
    >
      <div className="mx-auto max-w-[1160px] px-[clamp(16px,4vw,32px)]">
        <motion.div
          style={isMobile ? {} : { scale: cardScale, y: cardY }}
          className="glass-strong relative flex flex-col items-center gap-[18px] overflow-hidden rounded-[26px] px-5 py-9 text-center sm:gap-[22px] sm:rounded-[32px] sm:px-[clamp(24px,5vw,56px)] sm:py-[clamp(40px,6vw,76px)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-[280px] left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full"
            style={{
              background: "radial-gradient(circle, rgba(217,38,50,0.14) 0%, transparent 70%)",
            }}
          />

          {isMobile && guideNearViewport && (
            <Suspense fallback={null}>
              <MobileShopGuide />
            </Suspense>
          )}

          <h2 className="relative z-10 text-[clamp(2.15rem,4.6vw,3.65rem)] leading-[1.02] font-bold tracking-[-0.042em] text-balance text-ink">
            See what your customers say.
          </h2>
          <p className="relative z-10 max-w-[46ch] text-[clamp(1.02rem,1.35vw,1.18rem)] leading-[1.52] text-pretty text-ink-secondary">
            Try searching a sample local shop below to preview SaySo’s instant review pulse and
            Story card flow.
          </p>

          <div ref={wrapRef} className="relative z-10 mt-1.5 flex w-full max-w-[520px] flex-col gap-2.5">
            <div className="flex items-center gap-2.5 rounded-full border border-black/10 bg-white/94 py-[7px] pr-[7px] pl-[18px] shadow-[inset_0_1px_0_#fff,0_12px_32px_-14px_rgba(17,17,19,0.16)] transition-shadow focus-within:border-brand/45 focus-within:shadow-[0_0_0_4px_rgba(217,38,50,0.1),0_14px_36px_-14px_rgba(17,17,19,0.18)]">
              <Search className="h-[19px] w-[19px] shrink-0 text-brand" />
              <label htmlFor="shop-search" className="sr-only">
                Search for a local business
              </label>
              <input
                id="shop-search"
                type="search"
                autoComplete="off"
                value={query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                placeholder="Search a shop..."
                className="min-w-0 flex-1 bg-transparent py-2 text-[15.5px] font-medium text-ink outline-none placeholder:text-ink-muted"
              />
              <button
                type="button"
                onClick={handlePreviewClick}
                className="btn-bevel-primary inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full px-[18px] text-[14px] font-semibold whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.965]"
              >
                Preview
              </button>
            </div>

            <AnimatePresence>
              {open && (
                <motion.div
                  role="listbox"
                  aria-label="Sample Google listings"
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden rounded-[24px] border border-black/[0.08] bg-white/98 text-left shadow-[0_24px_60px_-18px_rgba(17,17,19,0.18)]"
                >
                  {matches.length === 0 ? (
                    <div className="px-4 py-3.5 text-[13.5px] text-ink-muted">
                      Try “Hearth”, “Velvet”, “Juniper”, “Ironwood”, or “Cedar”.
                    </div>
                  ) : (
                    matches.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        role="option"
                        onClick={() => {
                          setOpen(false);
                          onSelectListing(item);
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 border-b border-black/[0.06] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-brand/[0.045]"
                      >
                        <span>
                          <strong className="block text-[14.5px] font-semibold text-ink">
                            {item.name}
                          </strong>
                          <span className="tabular text-[12.5px] text-ink-muted">
                            {item.address} · {item.rating} ({item.count})
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
                      </button>
                    ))
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="relative z-10 text-[13.5px] text-ink-muted">
            Works right in your mobile browser. No credit card or App Store download needed.
          </p>
        </motion.div>
      </div>
    </section>
  );
});
