import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { SaySoAppProvider, useSaySoApp } from "@/app/app-context";
import { AppShell } from "@/app/app-shell";
import { OnboardingScreen } from "@/app/screens/onboarding-screen";
import { HomeScreen } from "@/app/screens/home-screen";
import { ReviewsScreen } from "@/app/screens/reviews-screen";
import { CreateScreen } from "@/app/screens/create-screen";
import { ProfileScreen } from "@/app/screens/profile-screen";
import { useLocationPath } from "@/lib/router";

function SaySoAppRouter() {
  const { pathname, navigateTo } = useLocationPath();
  const { authLoading, loadingData, business, activeTab } = useSaySoApp();

  const isOnboardingRoute = pathname === "/app/onboarding";

  useEffect(() => {
    if (authLoading || loadingData) return;
    if (pathname === "/app") {
      navigateTo(business ? "/app/home" : "/app/onboarding", { replace: true });
      return;
    }
    if (!business && !isOnboardingRoute) {
      navigateTo("/app/onboarding", { replace: true });
    }
  }, [authLoading, loadingData, business, pathname, isOnboardingRoute, navigateTo]);

  if (authLoading || (loadingData && !business && !isOnboardingRoute)) {
    return (
      <AppShell hideNav>
        <div className="flex min-h-[75svh] flex-col items-center justify-center gap-4 text-center">
          <img
            src="/sayso-logo.svg"
            alt="SaySo"
            width={52}
            height={46}
            className="h-12 w-14 animate-pulse"
          />
          <p className="text-[14px] font-medium text-ink-muted">Loading your shop…</p>
        </div>
      </AppShell>
    );
  }

  if (isOnboardingRoute || !business) {
    return (
      <AppShell hideNav>
        <OnboardingScreen />
      </AppShell>
    );
  }

  return (
    <AppShell>
      {activeTab === "home" && <HomeScreen />}
      {activeTab === "reviews" && <ReviewsScreen />}
      {activeTab === "create" && <CreateScreen />}
      {activeTab === "profile" && <ProfileScreen />}
    </AppShell>
  );
}

export function SaySoApp() {
  return (
    <MotionConfig reducedMotion="user">
      <SaySoAppProvider>
        <SaySoAppRouter />
      </SaySoAppProvider>
    </MotionConfig>
  );
}
