import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import type { User } from "@supabase/supabase-js";
import type { SaySoAppContextValue } from "@/app/context-types";
import {
  createLocalLowVolumeToggleBusiness,
  deleteBusiness,
  listBusinesses,
  loadBusinessBundle,
  refreshBusinessWebSummary,
  syncBusinessReviews,
  updateBusiness,
  uploadLogo,
  upsertBusinessFromOnboarding,
} from "@/lib/api";
import { formatDisplayAuthor, sanitizeQuoteForExport } from "@/lib/privacy";
import { useLocationPath } from "@/lib/router";
import { getBackendMode, supabase } from "@/lib/supabase";
import type {
  AccentKey,
  AppTab,
  Business,
  BusinessPulse,
  OnboardingDraft,
  ReviewRecord,
  StoryDraft,
  SyncResult,
  WebSummary,
} from "@/types/sayso";

const PENDING_ONBOARDING_KEY = "sayso_pending_onboarding_v1";
const ACTIVE_BUSINESS_KEY = "sayso_active_business_id_v1";

const SaySoAppContext = createContext<SaySoAppContextValue | null>(null);

function tabFromPathname(pathname: string): AppTab {
  if (pathname.startsWith("/app/reviews")) return "reviews";
  if (pathname.startsWith("/app/create")) return "create";
  if (pathname.startsWith("/app/profile")) return "profile";
  return "home";
}

function readPendingOnboarding(): OnboardingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_ONBOARDING_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingDraft;
  } catch {
    return null;
  }
}

export function savePendingOnboarding(draft: OnboardingDraft | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!draft) {
      window.sessionStorage.removeItem(PENDING_ONBOARDING_KEY);
    } else {
      window.sessionStorage.setItem(PENDING_ONBOARDING_KEY, JSON.stringify(draft));
    }
  } catch {
    // Ignore storage errors.
  }
}

function readSavedBusinessId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_BUSINESS_KEY);
  } catch {
    return null;
  }
}

function writeSavedBusinessId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!id) window.localStorage.removeItem(ACTIVE_BUSINESS_KEY);
    else window.localStorage.setItem(ACTIVE_BUSINESS_KEY, id);
  } catch {
    // Ignore storage errors.
  }
}

export function SaySoAppProvider({ children }: { children: ReactNode }) {
  const backend = useMemo(() => getBackendMode(), []);
  const { pathname, navigateTo } = useLocationPath();

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(backend.supabaseConfigured);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [business, setBusiness] = useState<Business | null>(null);
  const [pulse, setPulse] = useState<BusinessPulse | null>(null);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [webSummary, setWebSummary] = useState<WebSummary | null>(null);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [analyzingWeb, setAnalyzingWeb] = useState<boolean>(false);
  const [onboardingDraft, setOnboardingDraftState] = useState<OnboardingDraft | null>(() =>
    readPendingOnboarding(),
  );
  const [storyDraft, setStoryDraft] = useState<StoryDraft | null>(null);
  const [activeTab, setActiveTabState] = useState<AppTab>(() => tabFromPathname(pathname));
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const handlingPendingRef = useRef<boolean>(false);
  const isAppRoute = pathname.startsWith("/app");

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync URL -> activeTab when pathname changes within /app/*
  useEffect(() => {
    if (pathname.startsWith("/app")) {
      const next = tabFromPathname(pathname);
      setActiveTabState((prev) => (prev === next ? prev : next));
    }
  }, [pathname]);

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      setActiveTabState(tab);
      navigateTo(`/app/${tab}`);
    },
    [navigateTo],
  );

  const setOnboardingDraft = useCallback((draft: OnboardingDraft | null) => {
    setOnboardingDraftState(draft);
    savePendingOnboarding(draft);
  }, []);

  // Listen to Supabase auth state changes when configured
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setUser(data.session?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setUser(null);
        setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const loadBundleFor = useCallback(async (targetId: string) => {
    setLoadingData(true);
    try {
      const bundle = await loadBusinessBundle(targetId);
      setPulse(bundle.pulse);
      setReviews(bundle.reviews);
      setWebSummary(bundle.webSummary);
    } catch {
      showToast("Could not load shop reviews");
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  const refreshBusinessData = useCallback(
    async (businessId?: string) => {
      const targetId = businessId ?? business?.id;
      if (!targetId) {
        const list = await listBusinesses(user?.id ?? null);
        setBusinesses(list);
        const first = list[0] ?? null;
        setBusiness(first);
        if (first) {
          writeSavedBusinessId(first.id);
          await loadBundleFor(first.id);
        } else {
          setPulse(null);
          setReviews([]);
          setWebSummary(null);
          setLoadingData(false);
        }
        return;
      }

      const list = await listBusinesses(user?.id ?? null);
      setBusinesses(list);
      const refreshed = list.find((b) => b.id === targetId) ?? null;
      if (refreshed) {
        setBusiness(refreshed);
        writeSavedBusinessId(refreshed.id);
      }
      await loadBundleFor(targetId);
    },
    [business?.id, loadBundleFor, user?.id],
  );

  const completeOnboarding = useCallback(
    async (draft: OnboardingDraft): Promise<Business> => {
      setSyncing(true);
      try {
        let saved = await upsertBusinessFromOnboarding(draft, user?.id ?? null);

        // If user uploaded a logo as data URL and we have a real Supabase business, try uploading it.
        if (
          draft.logo_data_url &&
          draft.logo_data_url.startsWith("data:") &&
          !saved.logo_url &&
          user?.id &&
          !saved.id.startsWith("local-")
        ) {
          try {
            const resp = await fetch(draft.logo_data_url);
            const blob = await resp.blob();
            const file = new File([blob], "logo.png", { type: blob.type || "image/png" });
            const url = await uploadLogo(saved.id, user.id, file);
            saved = await updateBusiness(saved.id, { logo_url: url });
          } catch {
            // Keep onboarding smooth even if logo upload fails.
          }
        }

        await syncBusinessReviews(saved);
        const updatedList = await listBusinesses(user?.id ?? null);
        const finalBusiness = updatedList.find((b) => b.id === saved.id) ?? saved;
        const nextList = updatedList.some((b) => b.id === finalBusiness.id)
          ? updatedList
          : [finalBusiness, ...updatedList];

        setBusinesses(nextList);
        setBusiness(finalBusiness);
        writeSavedBusinessId(finalBusiness.id);
        setOnboardingDraft(null);
        await loadBundleFor(finalBusiness.id);
        setActiveTabState("home");
        navigateTo("/app/home", { replace: true });
        showToast(`${finalBusiness.name} is ready`);
        return finalBusiness;
      } finally {
        setSyncing(false);
      }
    },
    [loadBundleFor, navigateTo, setOnboardingDraft, showToast, user?.id],
  );

  // Initial business load + automatic completion of pending onboarding after OAuth/OTP redirect.
  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    async function hydrate() {
      const pending = readPendingOnboarding();
      if (pending && user && isAppRoute && !handlingPendingRef.current) {
        handlingPendingRef.current = true;
        try {
          await completeOnboarding(pending);
        } catch {
          showToast("Finished sign-in — please confirm your shop");
        } finally {
          handlingPendingRef.current = false;
        }
        return;
      }

      setLoadingData(true);
      try {
        const list = await listBusinesses(user?.id ?? null);
        if (cancelled) return;
        setBusinesses(list);

        const savedId = readSavedBusinessId();
        const chosen =
          (savedId ? list.find((b) => b.id === savedId) : undefined) ?? list[0] ?? null;
        setBusiness(chosen);
        if (chosen) {
          writeSavedBusinessId(chosen.id);
          const bundle = await loadBusinessBundle(chosen.id);
          if (cancelled) return;
          setPulse(bundle.pulse);
          setReviews(bundle.reviews);
          setWebSummary(bundle.webSummary);
        } else {
          setPulse(null);
          setReviews([]);
          setWebSummary(null);
        }
      } catch {
        if (!cancelled) showToast("Could not load workspace");
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [authLoading, completeOnboarding, isAppRoute, showToast, user]);

  const selectBusiness = useCallback(
    async (businessId: string) => {
      const found = businesses.find((b) => b.id === businessId);
      if (!found) return;
      setBusiness(found);
      writeSavedBusinessId(found.id);
      await loadBundleFor(found.id);
      showToast(`Switched to ${found.name}`);
    },
    [businesses, loadBundleFor, showToast],
  );

  const syncNow = useCallback(
    async (options?: { maxReviews?: number }): Promise<SyncResult | null> => {
      if (!business) return null;
      setSyncing(true);
      try {
        const result = await syncBusinessReviews(business, options?.maxReviews);
        await refreshBusinessData(business.id);
        showToast(
          result.inserted_count > 0
            ? `Synced ${result.inserted_count} new reviews`
            : `Synced · ${result.analyzed_count} reviews up to date`,
        );
        return result;
      } catch {
        showToast("Sync failed — try again in a moment");
        return null;
      } finally {
        setSyncing(false);
      }
    },
    [business, refreshBusinessData, showToast],
  );

  const refreshWebSummary = useCallback(async (): Promise<WebSummary | null> => {
    if (!business) return null;
    setAnalyzingWeb(true);
    try {
      const summary = await refreshBusinessWebSummary(business);
      setWebSummary(summary);
      showToast(
        summary.status === "no_mentions"
          ? "No significant web mentions found"
          : "Web summary refreshed",
      );
      return summary;
    } catch {
      showToast("Could not refresh web mentions");
      return null;
    } finally {
      setAnalyzingWeb(false);
    }
  }, [business, showToast]);

  const updateBusinessSettings = useCallback(
    async (patch: {
      accent_color?: AccentKey;
      logo_url?: string | null;
      first_name_initial_only?: boolean;
      auto_scrub_clinic_details?: boolean;
    }) => {
      if (!business) return;
      const optimistic: Business = {
        ...business,
        ...patch,
        updated_at: new Date().toISOString(),
      };
      setBusiness(optimistic);
      setBusinesses((prev) => prev.map((b) => (b.id === optimistic.id ? optimistic : b)));

      try {
        const saved = await updateBusiness(business.id, patch);
        setBusiness(saved);
        setBusinesses((prev) => prev.map((b) => (b.id === saved.id ? saved : b)));
      } catch {
        setBusiness(business);
        setBusinesses((prev) => prev.map((b) => (b.id === business.id ? business : b)));
        showToast("Could not save setting");
      }
    },
    [business, showToast],
  );

  const uploadBrandLogo = useCallback(
    async (file: File): Promise<string | null> => {
      if (!file.type.startsWith("image/")) {
        showToast("Please choose an image file");
        return null;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast("Logo must be under 5 MB");
        return null;
      }
      try {
        const targetId = business?.id ?? "local-onboarding";
        const url = await uploadLogo(targetId, user?.id ?? null, file);
        if (business) {
          await updateBusinessSettings({ logo_url: url });
        }
        showToast("Logo updated");
        return url;
      } catch {
        showToast("Logo upload failed");
        return null;
      }
    },
    [business, showToast, updateBusinessSettings, user?.id],
  );

  const deleteActiveBusiness = useCallback(async () => {
    if (!business) return;
    const removingId = business.id;
    const removingName = business.name;
    try {
      await deleteBusiness(removingId);
      const remaining = businesses.filter((b) => b.id !== removingId);
      setBusinesses(remaining);
      const next = remaining[0] ?? null;
      setBusiness(next);
      writeSavedBusinessId(next?.id ?? null);
      if (next) {
        await loadBundleFor(next.id);
      } else {
        setPulse(null);
        setReviews([]);
        setWebSummary(null);
      }
      showToast(`Deleted ${removingName}`);
      if (!next) navigateTo("/app", { replace: true });
    } catch {
      showToast("Could not delete shop data");
    }
  }, [business, businesses, loadBundleFor, navigateTo, showToast]);

  const toggleDemoLowVolume = useCallback(async () => {
    const { target, businesses: nextList } = createLocalLowVolumeToggleBusiness(business);
    setBusinesses(nextList);
    setBusiness(target);
    writeSavedBusinessId(target.id);
    await loadBundleFor(target.id);
    showToast(
      target.category === "clinic"
        ? `Previewing low-volume: ${target.name}`
        : `Previewing full pulse: ${target.name}`,
    );
  }, [business, loadBundleFor, showToast]);

  const openCreateWithReview = useCallback(
    (review: ReviewRecord) => {
      const abbreviate = business?.first_name_initial_only ?? true;
      const category = business?.category ?? "cafe";
      const autoScrub = business?.auto_scrub_clinic_details ?? true;
      const sanitized = sanitizeQuoteForExport(review.text, category, autoScrub);

      setStoryDraft({
        review_id: review.id,
        template: "day",
        ratio: "9:16",
        accent: business?.accent_color ?? "crimson",
        quote: sanitized.text,
        author: formatDisplayAuthor(review.author_name, abbreviate),
        stars: review.rating,
      });
      setActiveTab("create");
    },
    [business, setActiveTab],
  );

  const signInWithGoogle = useCallback(async (): Promise<{ error?: string | undefined }> => {
    if (!supabase) {
      return { error: "Supabase is not configured — using local preview mode." };
    }
    if (onboardingDraft) {
      savePendingOnboarding(onboardingDraft);
    }
    try {
      const redirectTo = `${window.location.origin}/app/home`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) return { error: error.message };
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Google sign-in failed" };
    }
  }, [onboardingDraft]);

  const signInWithEmailOtp = useCallback(
    async (email: string): Promise<{ error?: string | undefined; sent?: boolean }> => {
      const cleaned = email.trim();
      if (!cleaned || !cleaned.includes("@")) {
        return { error: "Enter a valid email address" };
      }
      if (!supabase) {
        return { error: "Supabase is not configured — using local preview mode." };
      }
      if (onboardingDraft) {
        savePendingOnboarding(onboardingDraft);
      }
      try {
        const emailRedirectTo = `${window.location.origin}/app/home`;
        const { error } = await supabase.auth.signInWithOtp({
          email: cleaned,
          options: { emailRedirectTo },
        });
        if (error) return { error: error.message };
        showToast("Magic link sent — check your inbox");
        return { sent: true };
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Could not send sign-in link" };
      }
    },
    [onboardingDraft, showToast],
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Clear local user state even if signOut request fails.
      }
    }
    setUser(null);
    showToast("Signed out");
  }, [showToast]);

  const value = useMemo<SaySoAppContextValue>(
    () => ({
      backend,
      user,
      authLoading,
      business,
      businesses,
      pulse,
      reviews,
      webSummary,
      loadingData,
      syncing,
      analyzingWeb,
      activeTab,
      setActiveTab,
      onboardingDraft,
      setOnboardingDraft,
      storyDraft,
      setStoryDraft,
      openCreateWithReview,
      showToast,
      refreshBusinessData,
      selectBusiness,
      syncNow,
      refreshWebSummary,
      updateBusinessSettings,
      uploadBrandLogo,
      deleteActiveBusiness,
      toggleDemoLowVolume,
      completeOnboarding,
      signInWithGoogle,
      signInWithEmailOtp,
      signOut,
    }),
    [
      activeTab,
      analyzingWeb,
      authLoading,
      backend,
      business,
      businesses,
      completeOnboarding,
      deleteActiveBusiness,
      loadingData,
      onboardingDraft,
      openCreateWithReview,
      pulse,
      refreshBusinessData,
      refreshWebSummary,
      reviews,
      selectBusiness,
      setActiveTab,
      setOnboardingDraft,
      showToast,
      signInWithEmailOtp,
      signInWithGoogle,
      signOut,
      storyDraft,
      syncNow,
      syncing,
      toggleDemoLowVolume,
      updateBusinessSettings,
      uploadBrandLogo,
      user,
      webSummary,
    ],
  );

  return (
    <SaySoAppContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none fixed bottom-[92px] left-1/2 z-[90] max-w-[min(92vw,420px)] -translate-x-1/2 rounded-full bg-ink/92 px-4 py-2.5 text-center text-[13.5px] font-semibold text-white shadow-[0_18px_40px_-12px_rgba(17,17,19,0.45)] backdrop-blur-md"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </SaySoAppContext.Provider>
  );
}

export function useSaySoApp(): SaySoAppContextValue {
  const ctx = useContext(SaySoAppContext);
  if (!ctx) {
    throw new Error("useSaySoApp must be used inside SaySoAppProvider");
  }
  return ctx;
}
