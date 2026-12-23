import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { AvatarHandle } from "@bible-strong/avatar-react";
import { OneeAvatar } from "@/lib/onee-character";

/**
 * Compact inline guide for phones (<768px), sitting naturally above the
 * #find-shop heading so it never floats over or obstructs page content.
 */
export const MobileShopGuide = memo(function MobileShopGuide() {
  const avatarRef = useRef<AvatarHandle | null>(null);
  const [isTabVisible, setIsTabVisible] = useState(
    () => typeof document === "undefined" || !document.hidden,
  );

  useEffect(() => {
    const onVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const handleTap = useCallback(() => {
    avatarRef.current?.poke("bounce", 1);
    document.getElementById("shop-search")?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="relative z-10 flex items-center justify-center gap-2.5 md:hidden">
      <button
        type="button"
        onClick={handleTap}
        aria-label="Jump to shop search"
        className="relative flex h-[50px] w-[50px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent p-0 transition-transform duration-150 active:scale-95 focus-visible:outline-offset-4"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 -bottom-0.5 h-3 rounded-full"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(17,17,19,0.2) 0%, rgba(17,17,19,0.05) 58%, transparent 80%)",
          }}
        />
        <OneeAvatar
          ref={avatarRef}
          state="excited"
          paused={!isTabVisible}
          size={50}
          ariaLabel="SaySo guide"
        />
      </button>

      <div className="relative rounded-[16px] border border-black/[0.06] bg-white px-3 py-2 text-left shadow-[0_10px_24px_-10px_rgba(17,17,19,0.18),0_2px_6px_-2px_rgba(17,17,19,0.05)]">
        <span
          aria-hidden="true"
          className="absolute top-1/2 -left-[4px] h-2 w-2 -translate-y-1/2 rotate-45 border-b border-l border-black/[0.06] bg-white"
        />
        <p className="relative text-[12px] leading-[1.35] font-medium tracking-[-0.01em] whitespace-nowrap text-ink">
          Search your shop to try it.
        </p>
      </div>
    </div>
  );
});
