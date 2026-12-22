import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  BadgeCheck,
  Check,
  Coffee,
  Dumbbell,
  Globe,
  LogOut,
  Plus,
  RefreshCw,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
import { formatRelativeTime } from "@/lib/privacy";
import { navigate } from "@/lib/router";
import { ACCENT_LIST, ACCENT_THEMES } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";
import type { BusinessCategory } from "@/types/sayso";

const CATEGORY_ICONS: Record<BusinessCategory, ReactNode> = {
  cafe: <Coffee className="h-6 w-6" />,
  salon: <Scissors className="h-6 w-6" />,
  clinic: <ShieldCheck className="h-6 w-6" />,
  gym: <Dumbbell className="h-6 w-6" />,
  retail: <ShoppingBag className="h-6 w-6" />,
};

export function ProfileScreen() {
  const {
    backend,
    user,
    business,
    businesses,
    pulse,
    webSummary,
    syncing,
    analyzingWeb,
    syncNow,
    refreshWebSummary,
    updateBusinessSettings,
    uploadBrandLogo,
    selectBusiness,
    deleteActiveBusiness,
    signOut,
  } = useSaySoApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [business?.logo_url]);

  if (!business) {
    return (
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4 px-4 pt-4 pb-8">
        <div className="glass rounded-[28px] p-6 text-center">
          <p className="text-[16px] font-bold text-ink">No shop connected</p>
          <button
            type="button"
            onClick={() => navigate("/app/onboarding")}
            className="btn-bevel-primary mt-3 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-5 text-[14px] font-semibold"
          >
            Connect Google listing
          </button>
        </div>
      </div>
    );
  }

  const accent = ACCENT_THEMES[business.accent_color];
  const totalReviews = pulse?.total_reviews ?? business.google_review_count;
  const providerLabel =
    business.sync_provider ?? (backend.mode === "local_demo" ? "demo" : "google");

  const webStatusText = analyzingWeb
    ? "Scanning web mentions…"
    : webSummary && webSummary.snippets.length > 0
      ? `${webSummary.snippets.length} ${webSummary.snippets.length === 1 ? "snippet" : "snippets"}`
      : webSummary?.status === "no_mentions"
        ? "No mentions"
        : "Not scanned yet";

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingLogo(true);
    try {
      await uploadBrandLogo(file);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSwitchListingClick = () => {
    if (businesses.length > 1) {
      setSwitchOpen(true);
    } else {
      navigate("/app/onboarding");
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteActiveBusiness();
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="mx-auto flex w-full flex-col gap-3.5 px-4 pt-3 pb-6 md:gap-5 md:px-6 md:pt-5 lg:px-8 lg:pt-6 xl:px-10">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 py-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-brand-tint text-brand md:h-11 md:w-11">
              <Store className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-[22px] leading-[1.15] font-bold tracking-[-0.03em] text-ink md:text-[26px]">
                My Shop
              </h1>
              <p className="hidden truncate text-[13px] font-medium text-ink-muted md:block">
                Manage your Google listing, brand kit, sync, and privacy
              </p>
            </div>
          </div>

          {backend.mode === "local_demo" && (
            <span className="shrink-0 rounded-full bg-black/[0.06] px-3 py-1 text-[12px] font-semibold text-ink-muted">
              Demo
            </span>
          )}
        </header>

        {/* Responsive 2-column Settings Layout */}
        <div className="grid grid-cols-1 gap-3.5 md:gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Listing + Brand Kit + Privacy */}
          <div className="flex flex-col gap-3.5 md:gap-5 lg:col-span-7">
            {/* Shop Listing Card */}
            <section className="glass flex flex-col gap-4 rounded-[28px] p-5 md:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  {business.logo_url && !logoFailed ? (
                    <img
                      src={business.logo_url}
                      alt={`${business.name} logo`}
                      onError={() => setLogoFailed(true)}
                      className="h-14 w-14 shrink-0 rounded-[16px] object-cover ring-1 ring-black/10"
                    />
                  ) : (
                    <span
                      style={{
                        background: `linear-gradient(180deg, ${accent.main} 0%, ${accent.depth} 100%)`,
                      }}
                      className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                    >
                      {CATEGORY_ICONS[business.category]}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate text-[17px] leading-[1.2] font-bold tracking-[-0.02em] text-ink md:text-[18.5px]">
                      {business.name}
                    </h2>
                    <p className="mt-0.5 truncate text-[12.5px] font-medium text-ink-muted md:text-[13.5px]">
                      {business.address}
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-positive-bg px-2.5 py-1 text-[11.5px] font-semibold text-positive-ink">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Verified
                </span>
              </div>

              <button
                type="button"
                onClick={handleSwitchListingClick}
                className="btn-bevel-glass inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <ArrowLeftRight className="h-4 w-4 text-ink-secondary" />
                <span>Switch Google listing</span>
              </button>
            </section>

            {/* Brand Kit Card */}
            <section className="glass flex flex-col gap-3.5 rounded-[28px] p-5 md:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {business.logo_url && !logoFailed ? (
                    <img
                      src={business.logo_url}
                      alt="Brand logo preview"
                      onError={() => setLogoFailed(true)}
                      className="h-10 w-10 shrink-0 rounded-[12px] object-cover ring-1 ring-black/10"
                    />
                  ) : (
                    <span
                      style={{ backgroundColor: accent.tint, color: accent.ink }}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[15px] font-bold"
                    >
                      {(business.name.trim().charAt(0) || "S").toUpperCase()}
                    </span>
                  )}
                  <div>
                    <h2 className="text-[15.5px] font-bold tracking-[-0.02em] text-ink md:text-[16.5px]">
                      Brand Kit
                    </h2>
                    <p className="text-[12px] font-medium text-ink-muted md:text-[13px]">
                      Logo & Story accent
                    </p>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-bevel-glass inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold disabled:opacity-65"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingLogo ? "Uploading…" : "Upload logo"}</span>
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-black/[0.06] pt-3.5">
                <span className="text-[13.5px] font-medium text-ink-secondary">
                  Story accent color
                </span>
                <div
                  role="group"
                  aria-label="Default Story accent color"
                  className="flex items-center gap-2.5"
                >
                  {ACCENT_LIST.map((sw) => {
                    const active = business.accent_color === sw.key;
                    return (
                      <button
                        key={sw.key}
                        type="button"
                        aria-label={sw.label}
                        aria-pressed={active}
                        onClick={() => void updateBusinessSettings({ accent_color: sw.key })}
                        style={{
                          backgroundColor: sw.main,
                          boxShadow: active
                            ? `0 0 0 2px ${sw.main}, 0 0 0 4px rgba(255,255,255,0.95)`
                            : "0 0 0 1px rgba(17,17,19,0.12)",
                        }}
                        className="h-7 w-7 cursor-pointer rounded-full border-2 border-white transition-transform duration-150 hover:scale-105 md:h-8 md:w-8"
                      />
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Privacy Card */}
            <section className="glass flex flex-col rounded-[28px] p-5 md:p-6">
              <div className="flex items-center gap-2 pb-3">
                <ShieldCheck className="h-5 w-5 fill-positive text-white" />
                <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink md:text-[17px]">
                  Privacy
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] py-3.5">
                <span className="text-[14px] font-medium text-ink">First-name + initial only</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={business.first_name_initial_only}
                  onClick={() =>
                    void updateBusinessSettings({
                      first_name_initial_only: !business.first_name_initial_only,
                    })
                  }
                  className={cn(
                    "min-w-[48px] cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors",
                    business.first_name_initial_only
                      ? "bg-positive-bg text-positive-ink"
                      : "bg-black/[0.06] text-ink-muted",
                  )}
                >
                  {business.first_name_initial_only ? "On" : "Off"}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5">
                <span className="text-[14px] font-medium text-ink">Auto-scrub clinic details</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={business.auto_scrub_clinic_details}
                  onClick={() =>
                    void updateBusinessSettings({
                      auto_scrub_clinic_details: !business.auto_scrub_clinic_details,
                    })
                  }
                  className={cn(
                    "min-w-[48px] cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors",
                    business.auto_scrub_clinic_details
                      ? "bg-positive-bg text-positive-ink"
                      : "bg-black/[0.06] text-ink-muted",
                  )}
                >
                  {business.auto_scrub_clinic_details ? "On" : "Off"}
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Sync + Web Summary + Roadmap + Account + Danger Zone */}
          <div className="flex flex-col gap-3.5 md:gap-5 lg:col-span-5">
            {/* Google Sync Card */}
            <section className="glass flex items-center justify-between gap-3 rounded-[28px] p-4 md:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-brand-tint text-brand">
                  <RefreshCw className={cn("h-5 w-5", syncing && "animate-spin")} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15.5px] font-bold tracking-[-0.02em] text-ink">
                    Google Sync
                  </h2>
                  <p className="truncate text-[12.5px] font-medium text-ink-muted">
                    {totalReviews} reviews · {formatRelativeTime(business.last_synced_at)} ·{" "}
                    {providerLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={syncing}
                onClick={() => void syncNow()}
                className="btn-bevel-primary inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.96] disabled:opacity-65"
              >
                {syncing && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>{syncing ? "Syncing" : "Sync now"}</span>
              </button>
            </section>

            {/* What the Web Says Card */}
            <section className="glass flex items-center justify-between gap-3 rounded-[28px] p-4 md:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-black/[0.045] text-ink-muted">
                  <Globe className={cn("h-5 w-5", analyzingWeb && "animate-pulse text-brand")} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-[15px] font-bold tracking-[-0.02em] text-ink">
                      What the Web Says
                    </h2>
                    <span className="shrink-0 rounded-full bg-black/[0.055] px-2 py-0.5 text-[10.5px] font-semibold text-ink-muted">
                      Separate
                    </span>
                  </div>
                  <p className="truncate text-[12.5px] font-medium text-ink-muted">
                    {webStatusText}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={analyzingWeb}
                onClick={() => void refreshWebSummary()}
                className="btn-bevel-glass inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold disabled:opacity-65"
              >
                {analyzingWeb && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>{analyzingWeb ? "Scanning" : "Refresh"}</span>
              </button>
            </section>

            {/* Google Business Profile (Phase 2) */}
            <section className="rounded-[26px] border border-black/[0.06] bg-white/55 p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-bold text-ink-secondary">
                  Official GBP OAuth & Replies
                </h2>
                <span className="shrink-0 rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                  Coming soon
                </span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-[1.45] text-ink-muted">
                Phase 2 brings free official Google Business Profile API access and one-tap replies.
              </p>
            </section>

            {/* Account Row (Supabase Auth) */}
            {user && (
              <section className="glass flex items-center justify-between gap-3 rounded-[24px] px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-ink-muted">Signed in</p>
                  <p className="truncate text-[13.5px] font-semibold text-ink">
                    {user.email ?? "Google account"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="btn-bevel-glass inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-ink-secondary"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </section>
            )}

            {/* Destructive Delete CTA */}
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-negative/20 bg-negative-bg/85 text-[14.5px] font-semibold text-negative-ink transition-transform duration-150 hover:bg-negative-bg active:scale-[0.98]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete shop & data</span>
            </button>
          </div>
        </div>
      </div>

      {/* Switch Saved Shop Sheet */}
      <AnimatePresence>
        {switchOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.button
              type="button"
              aria-label="Close listing switcher"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setSwitchOpen(false)}
              className="absolute inset-0 cursor-pointer bg-black/35 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Switch Google listing"
              initial={{ y: "100%", opacity: 0.92 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.92 }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="glass-strong relative z-10 flex max-h-[80vh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[32px] p-5 pb-7 sm:rounded-[32px]"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/[0.12] sm:hidden" />

              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
                  Your shops
                </h2>
                <button
                  type="button"
                  onClick={() => setSwitchOpen(false)}
                  aria-label="Close"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/[0.055] text-ink-secondary hover:bg-black/[0.1]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3.5 flex flex-col gap-2 overflow-y-auto">
                {businesses.map((b) => {
                  const active = b.id === business.id;
                  const bAccent = ACCENT_THEMES[b.accent_color];
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSwitchOpen(false);
                        if (!active) void selectBusiness(b.id);
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[20px] border p-3.5 text-left transition-colors",
                        active
                          ? "border-brand/35 bg-brand-tint/40"
                          : "border-black/[0.07] bg-white/85 hover:bg-white",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          style={{ backgroundColor: bAccent.main }}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-[13px] font-bold text-white"
                        >
                          {(b.name.trim().charAt(0) || "S").toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-bold text-ink">{b.name}</p>
                          <p className="truncate text-[12px] text-ink-muted">{b.address}</p>
                        </div>
                      </div>
                      {active && (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSwitchOpen(false);
                  navigate("/app/onboarding");
                }}
                className="btn-bevel-primary mt-4 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span>Connect new Google listing</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Sheet */}
      <AnimatePresence>
        {deleteOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.button
              type="button"
              aria-label="Cancel deletion"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDeleteOpen(false)}
              className="absolute inset-0 cursor-pointer bg-black/35 backdrop-blur-[2px]"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Delete shop and data"
              initial={{ y: "100%", opacity: 0.92 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.92 }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="glass-strong relative z-10 flex w-full max-w-[440px] flex-col gap-3 rounded-t-[32px] p-5 pb-7 sm:rounded-[32px]"
            >
              <div className="mx-auto mb-1 h-1.5 w-10 rounded-full bg-black/[0.12] sm:hidden" />
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-negative-bg text-negative-ink">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
                    Delete {business.name}?
                  </h2>
                  <p className="mt-1 text-[13.5px] leading-[1.45] text-ink-muted">
                    This removes synced Google reviews, themes, web summaries, and settings for this
                    shop. This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteOpen(false)}
                  className="btn-bevel-glass inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-full text-[14px] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border border-negative/25 bg-negative text-[14px] font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                  {deleting ? "Deleting…" : "Delete data"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
