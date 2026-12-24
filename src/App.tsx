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

  const handleSelectVerticalFromGrid = useCallback(
    (key: VerticalKey) => {
      setActiveVertical(key);
      window.scrollTo({ top: 0, behavior: "smooth" });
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

      <Suspense fallback={null}>
        <CompanionBot hidden={modalListing !== null} />
      </Suspense>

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
