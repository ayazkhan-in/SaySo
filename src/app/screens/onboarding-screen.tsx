import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Croissant,
  Dumbbell,
  Mail,
  MapPin,
  MessageSquareText,
  Palette,
  Scissors,
  Search,
  Sparkles,
  Star,
  Stethoscope,
  Upload,
  X,
} from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
import { createManualPlaceSuggestion, searchPlacesLive } from "@/lib/api";
import { DEMO_PLACE_SUGGESTIONS } from "@/lib/demo-seed";
import { getAuthorInitials } from "@/lib/privacy";
import { ACCENT_LIST, ACCENT_THEMES } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";
import type { AccentKey, BusinessCategory, OnboardingDraft, PlaceSuggestion } from "@/types/sayso";

type OnboardingStep = 1 | 2 | 3;

const CATEGORY_OPTIONS: Array<{ key: BusinessCategory; label: string }> = [
  { key: "cafe", label: "Cafe / Bakery" },
  { key: "salon", label: "Salon / Spa" },
  { key: "clinic", label: "Clinic / Dental" },
  { key: "gym", label: "Gym / Studio" },
  { key: "retail", label: "Retail / Shop" },
];

function CategoryIcon({ category, className }: { category: BusinessCategory; className?: string }) {
  if (category === "salon") return <Scissors className={className} aria-hidden="true" />;
  if (category === "clinic") return <Stethoscope className={className} aria-hidden="true" />;
  if (category === "gym") return <Dumbbell className={className} aria-hidden="true" />;
  if (category === "retail") return <BookOpen className={className} aria-hidden="true" />;
  return <Croissant className={className} aria-hidden="true" />;
}

function getLogoInitials(name: string): string {
  const cleaned = name
    .replace(/&/g, " ")
    .replace(/\b(bakery|studio|roasters|books|fitness|dental|hair|shop|cafe)\b/gi, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]!.charAt(0)}&${parts[1]!.charAt(0)}`.toUpperCase();
  }
  return getAuthorInitials(name);
}

function getShortShopName(name: string): string {
  return name.replace(/\s+(Bakery|Roasters|Studio|Books|Fitness)$/i, "").trim() || name;
}

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
      />
    </svg>
  );
}

function getSuggestionAvatarTone(index: number, category: BusinessCategory): string {
  if (index === 0) return "bg-brand text-white";
  if (category === "clinic" || index === 2) return "bg-brand-tint text-brand-ink";
  return "bg-[#ECEEF2] text-ink";
}

function formatShortAddress(address: string): string {
  const firstPart = address.split("·")[0]?.trim();
  return firstPart || address;
}

const STEP_TRANSITION = { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

export function OnboardingScreen() {
  const {
    backend,
    user,
    onboardingDraft,
    setOnboardingDraft,
    completeOnboarding,
    signInWithGoogle,
    signInWithEmailOtp,
    uploadBrandLogo,
    showToast,
  } = useSaySoApp();

  const [step, setStep] = useState<OnboardingStep>(() => (onboardingDraft ? 2 : 1));
  const [query, setQuery] = useState<string>("");
  const [results, setResults] = useState<PlaceSuggestion[]>(() =>
    DEMO_PLACE_SUGGESTIONS.slice(0, 3),
  );
  const [searching, setSearching] = useState<boolean>(false);
  const [searchSource, setSearchSource] = useState<PlaceSuggestion["source"]>("demo");
  const [hasGoogleSearch, setHasGoogleSearch] = useState<boolean>(false);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(
    () => onboardingDraft?.place ?? null,
  );
  const [accent, setAccent] = useState<AccentKey>(
    () => onboardingDraft?.accent_color ?? "crimson",
  );
  const [logoPreview, setLogoPreview] = useState<string | null>(
    () => onboardingDraft?.logo_data_url ?? onboardingDraft?.logo_url ?? null,
  );
  const [logoUploading, setLogoUploading] = useState<boolean>(false);
  const [syncReady, setSyncReady] = useState<boolean>(false);
  const [completing, setCompleting] = useState<boolean>(false);

  // Sign-in sheet & inline email OTP state
  const [signInSheetOpen, setSignInSheetOpen] = useState<boolean>(false);
  const [showEmailForm, setShowEmailForm] = useState<boolean>(false);
  const [emailInput, setEmailInput] = useState<string>("");
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Manual listing fallback
  const [showManualForm, setShowManualForm] = useState<boolean>(false);
  const [manualName, setManualName] = useState<string>("");
  const [manualAddress, setManualAddress] = useState<string>("");
  const [manualCategory, setManualCategory] = useState<BusinessCategory>("cafe");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Debounced live autocomplete as you type (uses Photon/OSM at $0 or Google Places if configured)
  useEffect(() => {
    let active = true;
    const handle = window.setTimeout(() => {
      setSearching(true);
      searchPlacesLive(query, "autocomplete")
        .then((res) => {
          if (!active) return;
          setResults(res.suggestions);
          setSearchSource(res.source);
          setHasGoogleSearch(res.hasGoogleSearch);
        })
        .catch(() => {
          if (!active) return;
          setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [query]);

  const handleExplicitSearch = async (e?: FormEvent) => {
    e?.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await searchPlacesLive(query, "search");
      setResults(res.suggestions);
      setSearchSource(res.source);
      setHasGoogleSearch(res.hasGoogleSearch);
    } finally {
      setSearching(false);
    }
  };

  // Brief realistic sync animation on Step 3
  useEffect(() => {
    if (step !== 3) {
      setSyncReady(false);
      return;
    }
    const timer = window.setTimeout(() => setSyncReady(true), 420);
    return () => window.clearTimeout(timer);
  }, [step]);

  const activeDraft = useMemo<OnboardingDraft | null>(() => {
    if (!selectedPlace) return null;
    const isDataUrl = logoPreview?.startsWith("data:") ?? false;
    const draft: OnboardingDraft = {
      place: selectedPlace,
      accent_color: accent,
      logo_url: !isDataUrl ? logoPreview : null,
    };
    if (isDataUrl && logoPreview) {
      draft.logo_data_url = logoPreview;
    }
    return draft;
  }, [accent, logoPreview, selectedPlace]);

  const handleSelectPlace = (place: PlaceSuggestion) => {
    setSelectedPlace(place);
    setShowManualForm(false);
    const draft: OnboardingDraft = {
      place,
      accent_color: accent,
      logo_url: logoPreview && !logoPreview.startsWith("data:") ? logoPreview : null,
    };
    if (logoPreview && logoPreview.startsWith("data:")) {
      draft.logo_data_url = logoPreview;
    }
    setOnboardingDraft(draft);
    setStep(2);
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) {
      showToast("Enter your shop name");
      return;
    }
    const customPlace = createManualPlaceSuggestion({
      name: manualName,
      address: manualAddress,
      category: manualCategory,
    });
    handleSelectPlace(customPlace);
  };

  const handleLogoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const uploaded = await uploadBrandLogo(file);
      if (uploaded) {
        setLogoPreview(uploaded);
        if (selectedPlace) {
          const isDataUrl = uploaded.startsWith("data:");
          const nextDraft: OnboardingDraft = {
            place: selectedPlace,
            accent_color: accent,
            logo_url: isDataUrl ? null : uploaded,
          };
          if (isDataUrl) nextDraft.logo_data_url = uploaded;
          setOnboardingDraft(nextDraft);
        }
      }
    } finally {
      setLogoUploading(false);
      e.target.value = "";
    }
  };

  const goToStep3 = (skipBrandKit = false) => {
    if (!selectedPlace) return;
    const nextAccent: AccentKey = skipBrandKit ? "crimson" : accent;
    const nextLogo = skipBrandKit ? null : logoPreview;
    if (skipBrandKit) {
      setAccent("crimson");
      setLogoPreview(null);
    }
    const isDataUrl = nextLogo?.startsWith("data:") ?? false;
    const draft: OnboardingDraft = {
      place: selectedPlace,
      accent_color: nextAccent,
      logo_url: isDataUrl ? null : nextLogo,
    };
    if (isDataUrl && nextLogo) draft.logo_data_url = nextLogo;
    setOnboardingDraft(draft);
    setStep(3);
  };

  const handleCompleteAndOpen = async () => {
    if (!activeDraft || completing) return;
    setCompleting(true);
    try {
      await completeOnboarding(activeDraft);
    } catch {
      showToast("Could not finish setup — please try again");
    } finally {
      setCompleting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    if (activeDraft) setOnboardingDraft(activeDraft);
    const res = await signInWithGoogle();
    setAuthBusy(false);
    if (res.error) setAuthError(res.error);
  };

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    if (activeDraft) setOnboardingDraft(activeDraft);
    const res = await signInWithEmailOtp(emailInput);
    setAuthBusy(false);
    if (res.error) {
      setAuthError(res.error);
    } else if (res.sent) {
      setAuthMessage("Magic link sent! Open it on this device to continue.");
    }
  };

  const activeAccentTheme = ACCENT_THEMES[accent];
  const isClinic = selectedPlace?.category === "clinic";
  const displayReviewCount = selectedPlace?.review_count ?? (isClinic ? 6 : 142);
  const displayRating = (selectedPlace?.rating ?? (isClinic ? 5.0 : 4.8)).toFixed(1);
  const isLowVol = isClinic || displayReviewCount < 10;
  const needsAuthGate = backend.supabaseConfigured && !user;

  return (
    <div className="relative flex flex-1 flex-col px-4 pt-4 pb-6 md:px-6 md:pt-6 lg:justify-center lg:px-8 lg:py-10">
      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-12 lg:items-center lg:gap-10 xl:gap-14">
        {/* Desktop Editorial Brand Column (lg+) */}
        <aside className="hidden lg:col-span-5 lg:flex lg:flex-col lg:gap-7">
          <div className="flex items-center justify-between gap-3">
            <a
              href="/"
              className="inline-flex items-center gap-2.5 text-[20px] font-extrabold tracking-[-0.03em] text-ink"
            >
              <img src="/sayso-logo.svg" alt="" width={36} height={32} className="h-[32px] w-[36px]" />
              <span>SaySo</span>
            </a>
          </div>

          <div>
            <h1 className="text-[clamp(36px,3.6vw,46px)] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink">
              Customer reviews,
              <br />
              made shareable.
            </h1>
            <p className="mt-4 max-w-[380px] text-[16px] leading-[1.52] font-normal text-ink-muted">
              Connect your Google listing to turn everyday praise into plain-English insights and
              ready-to-post Instagram Stories.
            </p>
          </div>

          {/* Review-to-Story Showcase Card */}
          <div className="glass-strong flex items-center gap-3.5 rounded-[24px] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-tint">
              <Star className="h-5 w-5 fill-brand text-brand" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold tracking-[-0.015em] text-ink">
                “Best cardamom bun in town!”
              </p>
              <p className="mt-0.5 text-[12.5px] font-medium text-ink-muted">
                Google Review → Instant IG Story
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_18px_-8px_rgba(217,38,50,0.65)]">
              <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
          </div>

          {/* Step Indicator */}
          <div className="flex items-center gap-2 pt-1">
            {([1, 2, 3] as const).map((s) => {
              const done = s < step;
              const current = s === step;
              return (
                <div key={s} className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold transition-colors",
                      current
                        ? "bg-brand text-white"
                        : done
                          ? "bg-positive-bg text-positive-ink"
                          : "bg-black/[0.05] text-ink-muted",
                    )}
                  >
                    <span>{s}</span>
                    <span>{s === 1 ? "Find" : s === 2 ? "Brand" : "Ready"}</span>
                  </span>
                  {s < 3 && <span className="h-px w-4 bg-black/[0.1]" aria-hidden="true" />}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Task Stage (Full-screen on mobile, elevated glass card on desktop) */}
        <div className="flex flex-1 flex-col lg:col-span-7 lg:glass-strong lg:min-h-[540px] lg:flex-none lg:rounded-[32px] lg:p-7 xl:p-8">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.section
                key="onboarding-step-1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={STEP_TRANSITION}
                className="flex flex-1 flex-col"
              >
                {/* Header */}
                <header className="flex items-center justify-between gap-3">
                  <a
                    href="/"
                    className="inline-flex items-center gap-2.5 text-[18px] font-bold tracking-[-0.03em] text-ink lg:hidden"
                  >
                    <img src="/sayso-logo.svg" alt="" width={34} height={30} className="h-[30px] w-[34px]" />
                    <span>SaySo</span>
                  </a>
                  <div className="hidden lg:block">
                    <h2 className="text-[20px] font-bold tracking-[-0.025em] text-ink">
                      Find your Google listing
                    </h2>
                    <p className="mt-0.5 text-[13px] font-medium text-ink-muted">
                      Search by name & city, or paste a Google Maps URL
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthMessage(null);
                      setSignInSheetOpen(true);
                    }}
                    className="btn-bevel-glass inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full px-5 text-[14px] font-semibold tracking-[-0.01em] transition-transform duration-150 active:scale-[0.96]"
                  >
                    {user ? "Signed in" : "Sign in"}
                  </button>
                </header>

                {/* Mobile/Tablet Hero Copy */}
                <div className="mt-7 lg:hidden">
                  <h1 className="text-[clamp(30px,8.4vw,38px)] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink">
                    Customer reviews,
                    <br />
                    made shareable.
                  </h1>
                  <p className="mt-3 max-w-[340px] text-[15px] leading-[1.45] font-normal text-ink-muted">
                    Find your Google listing to see plain-English insights and ready-to-post Stories.
                  </p>
                </div>

                {/* Mobile/Tablet Instant Review-to-Story Preview Strip */}
                <div className="glass mt-6 flex items-center gap-3.5 rounded-[24px] p-3.5 lg:hidden">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-tint">
                    <Star className="h-5 w-5 fill-brand text-brand" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-bold tracking-[-0.015em] text-ink">
                      “Best cardamom bun in town!”
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-medium text-ink-muted">
                      Google Review → Instant IG Story
                    </p>
                  </div>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_18px_-8px_rgba(217,38,50,0.65)]">
                    <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
                  </div>
                </div>

                {/* Search Input */}
                <form onSubmit={handleExplicitSearch} className="mt-4 lg:mt-5">
              <label htmlFor="sayso-shop-search" className="sr-only">
                Search business listing
              </label>
              <div className="glass flex min-h-[54px] items-center gap-2.5 rounded-full pr-2 pl-4 transition-shadow focus-within:ring-2 focus-within:ring-brand/25">
                <Search className="h-[19px] w-[19px] shrink-0 text-brand" strokeWidth={2.25} aria-hidden="true" />
                <input
                  id="sayso-shop-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Business name & city, or Maps URL…"
                  autoComplete="off"
                  className="w-full bg-transparent text-[15px] font-semibold tracking-[-0.01em] text-ink placeholder:font-medium placeholder:text-ink-muted/70 focus:outline-none"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-black/[0.06] hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                {query.trim().length >= 2 && (
                  <button
                    type="submit"
                    className="btn-bevel-primary inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-full px-3.5 text-[12.5px] font-semibold whitespace-nowrap"
                  >
                    Find
                  </button>
                )}
              </div>
            </form>

            {/* Live Business Listings Card */}
            <div className="glass mt-4 overflow-hidden rounded-[24px]">
              <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-tint">
                    <MapPin className="h-4 w-4 text-brand" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <span className="text-[14.5px] font-bold tracking-[-0.01em] text-ink">
                    {query.trim().length < 2
                      ? "Sample Listings"
                      : searchSource === "google_places" ||
                          searchSource === "brightdata" ||
                          searchSource === "serpapi" ||
                          searchSource === "gemini_search"
                        ? "Google Listings"
                        : searchSource === "maps_url"
                          ? "Google Maps Link"
                          : "Live Listings"}
                  </span>
                </div>
                <span className="tabular text-[12px] font-medium text-ink-muted">
                  {searching
                    ? "Searching…"
                    : query.trim().length < 2
                      ? "Type to search live"
                      : `${results.length} ${results.length === 1 ? "result" : "results"}`}
                </span>
              </div>

              {results.length > 0 ? (
                <ul className="divide-y divide-black/[0.06]">
                  {results.map((item, idx) => (
                    <li key={item.place_id}>
                      <button
                        type="button"
                        onClick={() => handleSelectPlace(item)}
                        className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-black/[0.025] active:bg-black/[0.04]"
                      >
                        <span
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold",
                            getSuggestionAvatarTone(idx, item.category),
                          )}
                          aria-hidden="true"
                        >
                          {item.name.trim().charAt(0).toUpperCase() || "S"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-bold tracking-[-0.015em] text-ink">
                            {item.name}
                          </span>
                          <span className="tabular mt-0.5 block truncate text-[13px] text-ink-muted">
                            {formatShortAddress(item.address)}
                            {item.rating !== null ? ` · ${item.rating.toFixed(1)} ★` : ""}
                            {item.review_count !== null ? ` (${item.review_count})` : ""}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted/70" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-6 text-center">
                  <p className="text-[14px] font-semibold text-ink">No matching listings found</p>
                  <p className="mt-1 text-[13px] text-ink-muted">
                    {hasGoogleSearch
                      ? "Tap Find to search Google Maps directly, or paste a Google Maps link."
                      : "Include your city name, paste a Google Maps link, or add your listing manually."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    {hasGoogleSearch && (
                      <button
                        type="button"
                        onClick={() => void handleExplicitSearch()}
                        className="btn-bevel-primary inline-flex min-h-[38px] items-center rounded-full px-4 text-[13px] font-semibold"
                      >
                        Search Google Maps
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setManualName(query.trim());
                        setShowManualForm(true);
                      }}
                      className="inline-flex min-h-[38px] items-center rounded-full bg-brand-tint px-4 text-[13px] font-semibold text-brand-ink"
                    >
                      Add listing manually
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Subtle helper links below results */}
            {results.length > 0 && (
              <div className="mt-3 flex items-center justify-center gap-3 text-[12.5px] font-medium text-ink-muted">
                <button
                  type="button"
                  onClick={() => handleSelectPlace(DEMO_PLACE_SUGGESTIONS[0]!)}
                  className="underline decoration-black/20 underline-offset-2 transition-colors hover:text-ink"
                >
                  Use sample demo shop
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setShowManualForm((prev) => !prev)}
                  className="underline decoration-black/20 underline-offset-2 transition-colors hover:text-ink"
                >
                  Add listing manually
                </button>
              </div>
            )}

            {/* Inline manual listing form */}
            <AnimatePresence>
              {showManualForm && (
                <motion.form
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={STEP_TRANSITION}
                  onSubmit={handleManualSubmit}
                  className="glass mt-4 space-y-3 rounded-[22px] p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[14px] font-bold text-ink">Add your shop manually</p>
                    <button
                      type="button"
                      onClick={() => setShowManualForm(false)}
                      className="rounded-full p-1 text-ink-muted hover:bg-black/[0.05]"
                      aria-label="Close manual form"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Business name"
                    className="w-full rounded-[14px] border border-black/[0.08] bg-white/80 px-3.5 py-2.5 text-[14px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
                  />
                  <input
                    type="text"
                    value={manualAddress}
                    onChange={(e) => setManualAddress(e.target.value)}
                    placeholder="Street & city (optional)"
                    className="w-full rounded-[14px] border border-black/[0.08] bg-white/80 px-3.5 py-2.5 text-[14px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORY_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setManualCategory(opt.key)}
                        className={cn(
                          "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                          manualCategory === opt.key
                            ? "bg-brand text-white"
                            : "bg-black/[0.05] text-ink-secondary hover:bg-black/[0.08]",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="btn-bevel-primary inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold"
                  >
                    Continue with listing
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.section>
        )}

        {step === 2 && selectedPlace && (
          <motion.section
            key="onboarding-step-2"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={STEP_TRANSITION}
            className="flex flex-1 flex-col"
          >
            {/* Top Navigation Bar */}
            <header className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                aria-label="Back to search"
                className="btn-bevel-glass flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-[0.95]"
              >
                <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
              <span className="text-[14px] font-semibold text-ink-muted">Step 2 of 3</span>
              <button
                type="button"
                onClick={() => goToStep3(true)}
                className="min-h-[40px] px-2 text-[14.5px] font-semibold text-ink-secondary transition-colors hover:text-ink"
              >
                Skip
              </button>
            </header>

            <h1 className="mt-6 text-[clamp(26px,7vw,31px)] leading-[1.12] font-extrabold tracking-[-0.03em] text-ink">
              Confirm your listing
            </h1>

            {/* Verified Listing Card */}
            <div className="glass mt-5 rounded-[26px] p-4">
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] text-white shadow-[0_10px_22px_-12px_rgba(17,17,19,0.45)]"
                  style={{ backgroundColor: activeAccentTheme.main }}
                >
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt=""
                      className="h-full w-full rounded-[18px] object-cover"
                    />
                  ) : (
                    <CategoryIcon category={selectedPlace.category} className="h-6 w-6" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[17px] leading-[1.2] font-bold tracking-[-0.02em] text-ink">
                      {selectedPlace.name}
                    </h2>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-positive-bg px-2.5 py-1 text-[11.5px] font-bold text-positive-ink">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-[1.35] text-ink-muted">
                    {selectedPlace.address.replace("·", ",")}
                  </p>
                </div>
              </div>

              <div className="my-4 h-px bg-black/[0.06]" />

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[18px] bg-[#F1F2F6]/85 px-3.5 py-3">
                  <p className="text-[12.5px] font-medium text-ink-muted">Rating</p>
                  <p className="tabular mt-1 flex items-center gap-1.5 text-[22px] font-extrabold tracking-[-0.03em] text-ink">
                    {displayRating}
                    <Star className="h-[18px] w-[18px] fill-ink text-ink" aria-hidden="true" />
                  </p>
                </div>
                <div className="rounded-[18px] bg-[#F1F2F6]/85 px-3.5 py-3">
                  <p className="text-[12.5px] font-medium text-ink-muted">Reviews</p>
                  <p className="tabular mt-1 text-[22px] font-extrabold tracking-[-0.03em] text-ink">
                    {displayReviewCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Brand Kit Card */}
            <div className="glass mt-4 rounded-[26px] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Palette className="h-[18px] w-[18px] text-brand" aria-hidden="true" />
                  <h2 className="text-[15.5px] font-bold tracking-[-0.015em] text-ink">
                    Brand Kit
                  </h2>
                </div>
                <span className="text-[12.5px] font-medium text-ink-muted">Optional</span>
              </div>

              <div className="my-3.5 h-px bg-black/[0.06]" />

              {/* Shop Logo Row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-[13px] font-extrabold"
                    style={{
                      backgroundColor: activeAccentTheme.tint,
                      color: activeAccentTheme.ink,
                    }}
                  >
                    {logoPreview ? (
                      <img src={logoPreview} alt="Shop logo" className="h-full w-full object-cover" />
                    ) : (
                      getLogoInitials(selectedPlace.name)
                    )}
                  </div>
                  <span className="text-[15px] font-medium text-ink">Shop logo</span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={logoUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-bevel-glass inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition-transform active:scale-[0.96] disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {logoUploading ? "Uploading…" : logoPreview ? "Change" : "Upload"}
                </button>
              </div>

              {/* Story Accent Row */}
              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="text-[15px] font-medium text-ink">Story accent</span>
                <div className="flex items-center gap-2.5" role="radiogroup" aria-label="Story accent color">
                  {ACCENT_LIST.map((swatch) => {
                    const active = accent === swatch.key;
                    return (
                      <button
                        key={swatch.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={swatch.label}
                        onClick={() => setAccent(swatch.key)}
                        className={cn(
                          "h-9 w-9 rounded-full transition-transform active:scale-[0.92]",
                          active ? "ring-2 ring-offset-2 ring-offset-white" : "hover:scale-105",
                        )}
                        style={{
                          backgroundColor: swatch.main,
                          ...(active ? { ["--tw-ring-color" as string]: swatch.main } : {}),
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Sticky CTAs */}
            <div className="mt-auto space-y-2.5 pt-8">
              <button
                type="button"
                onClick={() => goToStep3(false)}
                className="btn-bevel-primary flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full text-[15.5px] font-bold tracking-[-0.015em] transition-transform active:scale-[0.98]"
              >
                Confirm & preview
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => goToStep3(true)}
                className="btn-bevel-glass flex min-h-[52px] w-full items-center justify-center rounded-full text-[15px] font-bold tracking-[-0.015em] transition-transform active:scale-[0.98]"
              >
                Skip Brand Kit
              </button>
            </div>
          </motion.section>
        )}

        {step === 3 && selectedPlace && (
          <motion.section
            key="onboarding-step-3"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={STEP_TRANSITION}
            className="flex flex-1 flex-col"
          >
            {/* Top Navigation Bar */}
            <header className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                aria-label="Back to confirm listing"
                className="btn-bevel-glass flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-[0.95]"
              >
                <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
              <span className="text-[14px] font-semibold text-ink-muted">Step 3 of 3</span>
              <span className="h-11 w-11" aria-hidden="true" />
            </header>

            {/* 2x2 KPI Row */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="glass rounded-[22px] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Google Rating</span>
                  <Star className="h-4 w-4 fill-brand text-brand" aria-hidden="true" />
                </div>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className="tabular flex items-center gap-1 text-[28px] leading-none font-extrabold tracking-[-0.04em] text-ink">
                    {displayRating}
                    <Star className="h-5 w-5 fill-ink text-ink" aria-hidden="true" />
                  </span>
                  <span className="text-[12.5px] font-bold text-positive-ink">
                    {isLowVol ? "New" : "↑ 0.2"}
                  </span>
                </div>
              </div>

              <div className="glass rounded-[22px] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">Total Reviews</span>
                  <MessageSquareText className="h-4 w-4 text-brand" aria-hidden="true" />
                </div>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className="tabular text-[28px] leading-none font-extrabold tracking-[-0.04em] text-ink">
                    {displayReviewCount}
                  </span>
                  <span className="text-[12.5px] font-bold text-positive-ink">
                    {isLowVol ? "Early" : "↑ 83%"}
                  </span>
                </div>
              </div>
            </div>

            {/* Ready / Synced Checklist Card */}
            <div className="glass mt-4 overflow-hidden rounded-[24px]">
              <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] px-4 py-3.5">
                <h2 className="truncate text-[16px] font-bold tracking-[-0.02em] text-ink">
                  Ready for {getShortShopName(selectedPlace.name)}
                </h2>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-[12px] font-bold",
                    syncReady
                      ? "bg-positive-bg text-positive-ink"
                      : "bg-mixed-bg text-mixed-ink",
                  )}
                >
                  {syncReady ? "Synced" : "Syncing…"}
                </span>
              </div>

              <ul className="divide-y divide-black/[0.06]">
                <li className="flex items-center gap-3 px-4 py-3.5 text-[14.5px] font-medium text-ink">
                  <CheckCircle2
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      syncReady ? "fill-positive text-white" : "text-ink-muted/40",
                    )}
                    aria-hidden="true"
                  />
                  <span className="tabular">{displayReviewCount} Google reviews synced</span>
                </li>
                <li className="flex items-center gap-3 px-4 py-3.5 text-[14.5px] font-medium text-ink">
                  <CheckCircle2
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      syncReady ? "fill-positive text-white" : "text-ink-muted/40",
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    {isClinic
                      ? "Health-detail scrubber & 5 Story templates ready"
                      : isLowVol
                        ? "Themes unlock at 10 reviews · 5 Stories ready"
                        : "Themes & 5 Story templates ready"}
                  </span>
                </li>
              </ul>
            </div>

            {/* Bottom CTAs */}
            <div className="mt-auto space-y-2.5 pt-8">
              {needsAuthGate ? (
                <>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleGoogleAuth()}
                    className="btn-bevel-primary flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full text-[15.5px] font-bold tracking-[-0.015em] transition-transform active:scale-[0.98] disabled:opacity-65"
                  >
                    <GoogleMark className="h-[18px] w-[18px]" />
                    Continue with Google
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowEmailForm((prev) => !prev);
                      setAuthError(null);
                      setAuthMessage(null);
                    }}
                    className="btn-bevel-glass flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-bold tracking-[-0.015em] transition-transform active:scale-[0.98]"
                  >
                    <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
                    Sign in with email
                  </button>

                  <AnimatePresence>
                    {showEmailForm && (
                      <motion.form
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={handleEmailAuth}
                        className="glass space-y-2.5 overflow-hidden rounded-[20px] p-3.5"
                      >
                        <input
                          type="email"
                          required
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          placeholder="you@yourshop.com"
                          className="w-full rounded-[12px] border border-black/[0.08] bg-white px-3.5 py-2.5 text-[14px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
                        />
                        <button
                          type="submit"
                          disabled={authBusy}
                          className="btn-bevel-primary flex min-h-[42px] w-full items-center justify-center rounded-full text-[14px] font-semibold disabled:opacity-60"
                        >
                          {authBusy ? "Sending…" : "Send magic link"}
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {authMessage && (
                    <p className="text-center text-[12.5px] font-semibold text-positive-ink">
                      {authMessage}
                    </p>
                  )}
                  {authError && (
                    <p className="text-center text-[12.5px] font-semibold text-negative-ink">
                      {authError}
                    </p>
                  )}

                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      disabled={completing}
                      onClick={() => void handleCompleteAndOpen()}
                      className="text-[13px] font-semibold text-ink-muted underline decoration-black/20 underline-offset-2 transition-colors hover:text-ink"
                    >
                      {completing ? "Opening preview…" : "Continue with local preview"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={completing}
                    onClick={() => void handleCompleteAndOpen()}
                    className="btn-bevel-primary flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full text-[15.5px] font-bold tracking-[-0.015em] transition-transform active:scale-[0.98] disabled:opacity-65"
                  >
                    {completing ? "Opening dashboard…" : "Open my dashboard"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {!backend.supabaseConfigured && (
                    <p className="pt-1 text-center text-[12px] font-medium text-ink-muted">
                      Local preview mode · Saved in this browser
                    </p>
                  )}
                </>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
        </div>
      </div>

      {/* Sign-In Inline Modal Sheet (opened from Step 1 header button) */}
      <AnimatePresence>
        {signInSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/30 p-3 backdrop-blur-[2px] sm:items-center"
            onClick={() => setSignInSheetOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Sign in to SaySo"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={STEP_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong w-full max-w-[420px] rounded-[28px] p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img src="/sayso-logo.svg" alt="" width={28} height={24} className="h-6 w-7" />
                  <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">
                    Sign in to SaySo
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSignInSheetOpen(false)}
                  aria-label="Close sign in"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-black/[0.06]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-2 text-[13.5px] leading-[1.45] text-ink-muted">
                {backend.supabaseConfigured
                  ? "Access your saved Google reviews, themes, and Story drafts across devices."
                  : "Cloud sync isn’t connected in this preview build. Pick any shop to explore locally."}
              </p>

              {backend.supabaseConfigured ? (
                <div className="mt-4 space-y-2.5">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleGoogleAuth()}
                    className="btn-bevel-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-[14.5px] font-bold disabled:opacity-65"
                  >
                    <GoogleMark className="h-4 w-4" />
                    Continue with Google
                  </button>

                  <form onSubmit={handleEmailAuth} className="space-y-2 pt-1">
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Email magic link (you@yourshop.com)"
                      className="w-full rounded-full border border-black/[0.09] bg-white px-4 py-2.5 text-[14px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/25"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="btn-bevel-glass flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full text-[14px] font-bold disabled:opacity-65"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      {authBusy ? "Sending…" : "Send magic link"}
                    </button>
                  </form>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSignInSheetOpen(false);
                    handleSelectPlace(DEMO_PLACE_SUGGESTIONS[0]!);
                  }}
                  className="btn-bevel-primary mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-[14.5px] font-bold"
                >
                  Explore sample shop
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              {authMessage && (
                <p className="mt-3 text-center text-[12.5px] font-semibold text-positive-ink">
                  {authMessage}
                </p>
              )}
              {authError && (
                <p className="mt-3 text-center text-[12.5px] font-semibold text-negative-ink">
                  {authError}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
