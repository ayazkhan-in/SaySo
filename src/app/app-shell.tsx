import type { ReactNode } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Home,
  LogOut,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  Star,
  Store,
} from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
import { ACCENT_THEMES } from "@/lib/sayso-data";
import { cn } from "@/lib/utils";
import type { AppTab } from "@/types/sayso";

const NAV_ITEMS: Array<{ key: AppTab; label: string; icon: typeof Home }> = [
  { key: "home", label: "Home", icon: Home },
  { key: "reviews", label: "Reviews", icon: MessageSquareText },
  { key: "create", label: "Create", icon: Sparkles },
  { key: "profile", label: "Profile", icon: Store },
];

export interface AppShellProps {
  children: ReactNode;
  hideNav?: boolean;
  className?: string;
}

export function AppShell({ children, hideNav = false, className }: AppShellProps) {
  const { activeTab, setActiveTab, backend, business, pulse, user, syncing, syncNow, signOut } =
    useSaySoApp();

  const totalReviews = pulse?.total_reviews ?? business?.google_review_count ?? 0;
  const avgRating = pulse?.average_rating ?? business?.google_rating ?? 0;
  const accent = business ? ACCENT_THEMES[business.accent_color] : ACCENT_THEMES.crimson;

  return (
    <div className="relative min-h-dvh w-full bg-surface text-ink">
      {/* Soft ambient backdrop matching SaySo's glass aesthetic */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-surface"
      >
        <div
          className="absolute -top-[18vw] -right-[12vw] h-[min(70vw,740px)] w-[min(70vw,740px)] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(217,38,50,0.065) 0%, rgba(253,236,236,0.08) 44%, transparent 72%)",
          }}
        />
        <div
          className="absolute top-[24vh] -left-[16vw] h-[min(64vw,680px)] w-[min(64vw,680px)] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(168,190,230,0.17) 0%, rgba(226,232,244,0.09) 45%, transparent 72%)",
          }}
        />
        <div
          className="absolute right-[12vw] -bottom-[14vw] hidden h-[min(46vw,520px)] w-[min(46vw,520px)] rounded-full lg:block"
          style={{
            background:
              "radial-gradient(circle, rgba(22,163,74,0.055) 0%, rgba(220,252,231,0.06) 46%, transparent 72%)",
          }}
        />
      </div>

      {!hideNav ? (
        <div className="flex min-h-dvh w-full">
          {/* Desktop Glass Sidebar Navigation (lg+) */}
          <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[252px] lg:shrink-0 lg:flex-col lg:p-4 xl:w-[272px] xl:p-5">
            <div className="glass-strong flex h-full flex-col rounded-[28px] p-4">
              {/* Brand Mark */}
              <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
                <a
                  href="/"
                  className="inline-flex items-center gap-2.5 text-[18px] font-extrabold tracking-[-0.03em] text-ink transition-opacity hover:opacity-80"
                >
                  <img
                    src="/sayso-logo.svg"
                    alt="SaySo"
                    width={30}
                    height={26}
                    className="h-[26px] w-[30px]"
                  />
                  <span>SaySo</span>
                </a>
                {backend.mode === "local_demo" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-bold text-brand-ink">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                    Demo
                  </span>
                )}
              </div>

              {/* Active Shop Preview Pill */}
              {business && (
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className="mt-5 flex w-full cursor-pointer items-center gap-2.5 rounded-[18px] border border-black/[0.06] bg-white/80 p-2.5 text-left transition-all hover:bg-white"
                >
                  {business.logo_url ? (
                    <img
                      src={business.logo_url}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded-[11px] object-cover ring-1 ring-black/10"
                    />
                  ) : (
                    <span
                      style={{
                        background: `linear-gradient(180deg, ${accent.main} 0%, ${accent.depth} 100%)`,
                      }}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] text-[13px] font-bold text-white"
                    >
                      {(business.name.trim().charAt(0) || "S").toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] leading-[1.2] font-bold tracking-[-0.015em] text-ink">
                      {business.name}
                    </p>
                    <p className="tabular mt-0.5 flex items-center gap-1 truncate text-[11.5px] font-medium text-ink-muted">
                      {avgRating > 0 && (
                        <>
                          <Star className="h-3 w-3 shrink-0 fill-brand text-brand" />
                          <span>{avgRating.toFixed(1)}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{totalReviews} reviews</span>
                    </p>
                  </div>
                </button>
              )}

              {/* Primary Navigation */}
              <nav aria-label="Primary navigation" className="mt-5 flex flex-1 flex-col gap-1">
                {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
                  const active = activeTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTab(key)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[16px] px-3 py-2.5 text-[14px] font-semibold tracking-[-0.01em] transition-colors",
                        active ? "text-brand-ink" : "text-ink-secondary hover:bg-black/[0.035] hover:text-ink",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="desktop-sidebar-active-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          className="absolute inset-0 rounded-[16px] bg-brand-tint"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2.5">
                        <Icon
                          className={cn("h-[18px] w-[18px]", active ? "text-brand" : "text-ink-muted")}
                          strokeWidth={active ? 2.25 : 1.9}
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </span>
                      {key === "reviews" && totalReviews > 0 && (
                        <span
                          className={cn(
                            "tabular relative z-10 rounded-full px-2 py-0.5 text-[11px] font-bold",
                            active
                              ? "bg-white/80 text-brand-ink"
                              : "bg-black/[0.055] text-ink-muted",
                          )}
                        >
                          {totalReviews}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Quick Create Story Action */}
              {activeTab !== "create" && business && (
                <button
                  type="button"
                  onClick={() => setActiveTab("create")}
                  className="btn-bevel-primary mt-3 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>New Story</span>
                </button>
              )}

              {/* Bottom Utility Area */}
              <div className="mt-4 flex flex-col gap-2 border-t border-black/[0.06] pt-3.5">
                {backend.mode !== "local_demo" && business && (
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={() => void syncNow()}
                    className="flex w-full cursor-pointer items-center justify-between rounded-[12px] px-2.5 py-1.5 text-[12.5px] font-semibold text-ink-secondary transition-colors hover:bg-black/[0.035] hover:text-ink disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2">
                      <RefreshCw className={cn("h-3.5 w-3.5 text-brand", syncing && "animate-spin")} />
                      <span>{syncing ? "Syncing…" : "Sync Google"}</span>
                    </span>
                  </button>
                )}

                {user && (
                  <div className="flex items-center justify-between gap-2 rounded-[12px] bg-black/[0.03] px-2.5 py-2">
                    <span className="truncate text-[12px] font-medium text-ink-muted">
                      {user.email ?? "Signed in"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      title="Sign out"
                      aria-label="Sign out"
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-black/[0.06] hover:text-ink"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <a
                  href="/"
                  className="flex items-center justify-between rounded-[12px] px-2.5 py-1.5 text-[12px] font-medium text-ink-muted transition-colors hover:bg-black/[0.03] hover:text-ink"
                >
                  <span>Back to website</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </aside>

          {/* Main App Stage */}
          <div
            className={cn(
              "relative flex min-h-dvh w-full min-w-0 flex-1 flex-col",
              "pb-[96px] lg:pb-8",
              className,
            )}
          >
            {/* Subtle unobtrusive demo mode badge on tablet only (desktop shows it in sidebar) */}
            {backend.mode === "local_demo" && (
              <div className="hidden justify-center pt-2 sm:flex lg:hidden">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-0.5 text-[10.5px] font-medium text-ink-muted ring-1 ring-black/[0.06]">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand/75" aria-hidden="true" />
                  Local preview
                </span>
              </div>
            )}

            <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col md:max-w-[860px] lg:max-w-[1220px] xl:max-w-[1320px]">
              {children}
            </main>
          </div>
        </div>
      ) : (
        /* Nav-less stage (Onboarding & Loading) */
        <div className={cn("relative flex min-h-dvh w-full flex-col", className)}>
          <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col md:max-w-[640px] lg:max-w-[1120px]">
            {children}
          </main>
        </div>
      )}

      {/* Floating glass pill 4-tab bottom navigation (Mobile & Tablet only; hidden on lg+) */}
      {!hideNav && (
        <nav
          aria-label="App navigation"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden"
        >
          <div className="glass-strong pointer-events-auto grid w-full max-w-[440px] grid-cols-4 gap-1 rounded-[28px] p-1.5 backdrop-blur-md md:max-w-[520px]">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 rounded-[22px] px-2 py-2 text-[11px] font-semibold tracking-[-0.01em] transition-all duration-150 active:scale-[0.96]",
                    active
                      ? "bg-brand-tint text-brand-ink"
                      : "text-ink-muted hover:bg-black/[0.03] hover:text-ink",
                  )}
                >
                  <Icon
                    className={cn("h-[19px] w-[19px]", active ? "text-brand" : "text-ink-muted")}
                    strokeWidth={active ? 2.25 : 1.85}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
