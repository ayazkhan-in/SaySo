import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig, AnimatePresence, motion } from "motion/react";
import { Header } from "@/components/header";
import { HeroSection } from "@/components/hero-section";
import { HowItWorksSection } from "@/components/how-it-works";
import { SentimentShowcase } from "@/components/sentiment-showcase";
import { AppWalkthrough } from "@/components/app-walkthrough";
import { StoryStudioSection } from "@/components/story-studio";
import { BusinessesSection } from "@/components/businesses-section";
import { FaqSection } from "@/components/faq-section";
import { ShopLookupCta } from "@/components/shop-lookup-cta";
import { Footer } from "@/components/footer";
import { ScrollAtmosphere, ScrollProgressBar } from "@/components/scroll-primitives";
import { VERTICALS, type ShopListing, type VerticalKey } from "@/lib/sayso-data";
import { navigate, useLocationPath } from "@/lib/router";
import { SmoothScroll, smoothScrollTo } from "@/lib/smooth-scroll";

// Lazy-load non-critical chunks (avatar engine + ajv schema validator, modal, and full MVP app) to keep initial TTI fast.
const CompanionBot = lazy(() =>
  import("@/components/companion-bot").then((m) => ({ default: m.CompanionBot })),
);
const PreviewModal = lazy(() =>
  import("@/components/preview-modal").then((m) => ({ default: m.PreviewModal })),
);
const SaySoApp = lazy(() =>
  import("@/app/sayso-app").then((m) => ({ default: m.SaySoApp })),
);

export function App() {
  const { pathname } = useLocationPath();
  const isAppRoute = pathname === "/app" || pathname.startsWith("/app/");
  const [activeVertical, setActiveVertical] = useState<VerticalKey>("cafe");
  const [modalListing, setModalListing] = useState<ShopListing | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCompanion, setShowCompanion] = useState(false);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Defer the 260 KB avatar bundle until idle on desktop so initial load & mobile stay light.
  useEffect(() => {
    if (isAppRoute || typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 768px)");
    if (!mq.matches) return;

    let cancelled = false;
    const activate = () => {
      if (!cancelled) setShowCompanion(true);
    };

    let idleId: number | null = null;
    let timeoutId: number | null = null;

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(activate, { timeout: 2200 });
    } else {
      timeoutId = globalThis.setTimeout(activate, 1800) as unknown as number;
    }

    const onFirstScroll = () => activate();
    window.addEventListener("scroll", onFirstScroll, { passive: true, once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("scroll", onFirstScroll);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) globalThis.clearTimeout(timeoutId);
    };
  }, [isAppRoute]);

  const handleSelectVerticalFromGrid = useCallback(
    (key: VerticalKey) => {
      setActiveVertical(key);
      smoothScrollTo(0, { duration: 0.65 });
      showToast(`Previewing ${VERTICALS[key].name}`);
    },
    [showToast],
  );

  const handleCloseModal = useCallback(() => setModalListing(null), []);

  const handleOpenStudioFromModal = useCallback(
    (listing: ShopListing) => {
      setModalListing(null);
      setActiveVertical(listing.vertical);
      navigate("/app/onboarding");
    },
    [],
  );

  if (isAppRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-[100svh] flex-col items-center justify-center gap-3 bg-surface text-ink-muted">
            <img src="/sayso-logo.svg" alt="SaySo" width={48} height={42} className="h-11 w-12" />
            <span className="text-[14px] font-medium">Opening SaySo…</span>
          </div>
        }
      >
        <SaySoApp />
      </Suspense>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll paused={modalListing !== null} />
      <ScrollAtmosphere />
      <ScrollProgressBar />

      <Header />

      <main id="top">
        <HeroSection activeVertical={activeVertical} onSelectVertical={setActiveVertical} />
        <AppWalkthrough activeVertical={activeVertical} />
        <SentimentShowcase />
        <HowItWorksSection />
        <StoryStudioSection
          activeVertical={activeVertical}
          onSelectVertical={setActiveVertical}
          onToast={showToast}
        />
        <BusinessesSection onSelectVertical={handleSelectVerticalFromGrid} />
        <FaqSection />
        <ShopLookupCta onSelectListing={setModalListing} />
      </main>

      <Footer />

      {showCompanion && (
        <Suspense fallback={null}>
          <CompanionBot hidden={modalListing !== null} />
        </Suspense>
      )}

      {modalListing !== null && (
        <Suspense fallback={null}>
          <PreviewModal
            listing={modalListing}
            onClose={handleCloseModal}
            onOpenStudio={handleOpenStudioFromModal}
          />
        </Suspense>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-ink/92 px-5 py-3 text-[14px] font-semibold whitespace-nowrap text-white shadow-[0_18px_40px_-12px_rgba(17,17,19,0.45)] backdrop-blur-md md:bottom-7"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
