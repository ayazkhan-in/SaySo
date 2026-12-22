import type { ReactNode } from "react";
import { Home, MessageSquareText, Sparkles, Store } from "lucide-react";
import { useSaySoApp } from "@/app/app-context";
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
  const { activeTab, setActiveTab, backend } = useSaySoApp();

  return (
    <div className="relative min-h-dvh w-full bg-surface text-ink">
      {/* Soft ambient backdrop matching SaySo's glass aesthetic on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-surface"
      >
        <div
          className="absolute -top-[18vw] -right-[14vw] h-[min(70vw,680px)] w-[min(70vw,680px)] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(217,38,50,0.06) 0%, rgba(253,236,236,0.08) 44%, transparent 72%)",
          }}
        />
        <div
          className="absolute top-[24vh] -left-[18vw] h-[min(64vw,620px)] w-[min(64vw,620px)] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(168,190,230,0.16) 0%, rgba(226,232,244,0.08) 45%, transparent 72%)",
          }}
        />
      </div>

      {/* Centered mobile-first app stage */}
      <div
        className={cn(
          "relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col",
          "sm:border-x sm:border-black/[0.04] sm:bg-surface/65 sm:shadow-[0_0_80px_-24px_rgba(17,17,19,0.08)]",
          hideNav ? "pb-6" : "pb-[96px]",
          className,
        )}
      >
        {/* Subtle unobtrusive demo mode badge on larger viewports */}
        {backend.mode === "local_demo" && !hideNav && (
          <div className="hidden justify-center pt-2 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-0.5 text-[10.5px] font-medium text-ink-muted ring-1 ring-black/[0.06]">
              <span className="h-1.5 w-1.5 rounded-full bg-brand/75" aria-hidden="true" />
              Local preview
            </span>
          </div>
        )}

        <main className="flex flex-1 flex-col">{children}</main>
      </div>

      {/* Floating glass pill 4-tab bottom navigation */}
      {!hideNav && (
        <nav
          aria-label="App navigation"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]"
        >
          <div className="glass-strong pointer-events-auto grid w-full max-w-[440px] grid-cols-4 gap-1 rounded-[28px] p-1.5 backdrop-blur-md">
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
