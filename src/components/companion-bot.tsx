import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import type { AvatarHandle } from "@bible-strong/avatar-react";
import type { GestureName } from "@bible-strong/avatar-core";
import { OneeAvatar } from "@/lib/onee-character";
import { cn } from "@/lib/utils";

type BubbleSide = "left" | "right" | "bottom";

export interface CompanionStop {
  id: string;
  sectionId: string;
  message: string;
  state: string;
  gesture: GestureName;
  xRatio: number;
  yPx: number;
  bubbleSide: BubbleSide;
  ctaLabel?: string;
}

/**
 * Intentionally minimal: only shows messages at the top and end so the middle stays distraction-free.
 */
export const COMPANION_STOPS: CompanionStop[] = [
  {
    id: "welcome",
    sectionId: "top",
    message: "Scroll to see how it works.",
    state: "happy",
    gesture: "bounce",
    xRatio: 0.258,
    yPx: 236,
    bubbleSide: "right",
  },
  {
    id: "find-shop",
    sectionId: "find-shop",
    message: "Search your shop to try it.",
    state: "excited",
    gesture: "bounce",
    xRatio: 0.5,
    yPx: 118,
    bubbleSide: "bottom",
    ctaLabel: "top ↑",
  },
];

const AVATAR_DESKTOP = 60;
const AVATAR_MOBILE = 46;
const DRAG_THRESHOLD_PX = 5;
const VELOCITY_WINDOW_MS = 100;
const MIN_THROW_SPEED = 110;
const MAX_THROW_SPEED = 2400;
const FRICTION_RATE = 3.2;
const BOUNCE_RESTITUTION = 0.62;
const STOP_SPEED = 20;

const GLIDE_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 28,
  mass: 0.62,
};

function readViewport() {
  if (typeof window === "undefined") return { w: 1280, h: 800, isDesktop: true };
  return {
    w: window.innerWidth,
    h: window.innerHeight,
    isDesktop: window.innerWidth >= 768,
  };
}

function clampCenter(
  rawX: number,
  rawY: number,
  avatarSize: number,
  viewport: { w: number; h: number },
) {
  const half = avatarSize / 2;
  const edgeX = half + 12;
  const minY = half + 78; // Clear sticky navbar
  const maxY = Math.max(minY, viewport.h - half - 14);
  return {
    x: Math.round(Math.max(edgeX, Math.min(viewport.w - edgeX, rawX))),
    y: Math.round(Math.max(minY, Math.min(maxY, rawY))),
  };
}

function computeStopCenter(
  stop: CompanionStop,
  avatarSize: number,
  viewport: { w: number; h: number; isDesktop: boolean },
) {
  if (!viewport.isDesktop) {
    return clampCenter(40, 102, avatarSize, viewport);
  }
  if (stop.id === "welcome" && typeof document !== "undefined") {
    const h1 = document.querySelector("main h1");
    const anchor = h1?.parentElement ?? h1;
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      // Anchor relative to the headline's un-animated wrapper so it stays above "Know" across all screen sizes.
      const docTop = rect.top + window.scrollY;
      const targetX = rect.left + Math.min(132, rect.width * 0.26);
      const targetY = docTop - 72;
      return clampCenter(targetX, targetY, avatarSize, viewport);
    }
  }
  return clampCenter(viewport.w * stop.xRatio, stop.yPx, avatarSize, viewport);
}

function resolveScrollState(): { stopIndex: number; inQuietMiddle: boolean } {
  const vh = window.innerHeight || 800;

  // Show at the top hero area.
  if (window.scrollY < Math.min(vh * 0.55, 480)) {
    return { stopIndex: 0, inQuietMiddle: false };
  }

  // Show at the final CTA section near the bottom.
  const endEl = document.getElementById("find-shop");
  if (endEl) {
    const rect = endEl.getBoundingClientRect();
    const nearBottom =
      window.scrollY + vh >= document.documentElement.scrollHeight - 140;
    if (rect.top <= vh * 0.6 || nearBottom) {
      return { stopIndex: 1, inQuietMiddle: false };
    }
  }

  // Stay quiet throughout the middle of the page.
  return { stopIndex: 0, inQuietMiddle: true };
}

interface CompanionBotProps {
  hidden?: boolean;
}

export const CompanionBot = memo(function CompanionBot({ hidden = false }: CompanionBotProps) {
  const prefersReducedMotion = useReducedMotion();
  const avatarRef = useRef<AvatarHandle | null>(null);
  const [viewport, setViewport] = useState(readViewport);
  const avatarSize = viewport.isDesktop ? AVATAR_DESKTOP : AVATAR_MOBILE;

  const [mountedReady, setMountedReady] = useState(
    () => typeof window === "undefined" || !readViewport().isDesktop || Boolean(prefersReducedMotion),
  );
  const [scrollState, setScrollState] = useState({ stopIndex: 0, inQuietMiddle: false });
  const [manualPos, setManualPos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isThrown, setIsThrown] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [forcedOpen, setForcedOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(
    () => typeof document === "undefined" || !document.hidden,
  );

  useEffect(() => {
    const onVisibility = () => setIsTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const initialPos = computeStopCenter(COMPANION_STOPS[0]!, avatarSize, viewport);
  const x = useMotionValue(initialPos.x - avatarSize / 2);
  const y = useMotionValue(initialPos.y - avatarSize / 2);
  const rotate = useMotionValue(0);

  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startCenterX: number;
    startCenterY: number;
    moved: boolean;
    samples: Array<{ x: number; y: number; t: number }>;
  } | null>(null);
  const inertiaRafRef = useRef<number | null>(null);

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current !== null) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    setIsThrown(false);
    const nearestUpright = Math.round(rotate.get() / 360) * 360;
    if (rotate.get() !== nearestUpright) {
      animate(rotate, nearestUpright, { type: "spring", stiffness: 240, damping: 24 });
    }
  }, [rotate]);

  useEffect(() => stopInertia, [stopInertia]);

  const prevStopIdRef = useRef<string>(COMPANION_STOPS[0]!.id);
  const stop = COMPANION_STOPS[scrollState.stopIndex] ?? COMPANION_STOPS[0]!;
  const isLast = scrollState.stopIndex === COMPANION_STOPS.length - 1;
  // Keep bubble visible while holding/dragging; hide it only while rolling from a throw.
  const bubbleOpen = !isThrown && !dismissed && (!scrollState.inQuietMiddle || forcedOpen);

  // Sync entrance with the desktop hero splash.
  useEffect(() => {
    if (mountedReady || !viewport.isDesktop) return undefined;
    const t = window.setTimeout(() => setMountedReady(true), 1200);
    return () => window.clearTimeout(t);
  }, [mountedReady, viewport.isDesktop]);

  // Track scroll and resize cleanly on rAF.
  useEffect(() => {
    if (!viewport.isDesktop) {
      const onResizeOnly = () => setViewport(readViewport());
      window.addEventListener("resize", onResizeOnly, { passive: true });
      return () => window.removeEventListener("resize", onResizeOnly);
    }

    let rafId: number | null = null;
    const updateScroll = () => {
      rafId = null;
      const next = resolveScrollState();
      setScrollState((prev) =>
        prev.stopIndex === next.stopIndex && prev.inQuietMiddle === next.inQuietMiddle
          ? prev
          : next,
      );
    };
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScroll);
    };
    const onResize = () => {
      const nextVp = readViewport();
      setViewport(nextVp);
      const nextSize = nextVp.isDesktop ? AVATAR_DESKTOP : AVATAR_MOBILE;
      setManualPos((prev) => (prev ? clampCenter(prev.x, prev.y, nextSize, nextVp) : null));
      onScroll();
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [viewport.isDesktop]);

  // Glide to target stop (or bottom-right corner while scrolling through the middle) unless manually placed.
  useEffect(() => {
    if (dragRef.current || inertiaRafRef.current !== null) return;
    const target = manualPos
      ? clampCenter(manualPos.x, manualPos.y, avatarSize, viewport)
      : scrollState.inQuietMiddle
        ? clampCenter(
            viewport.w - avatarSize / 2 - 22,
            viewport.h - avatarSize / 2 - 22,
            avatarSize,
            viewport,
          )
        : computeStopCenter(stop, avatarSize, viewport);
    const tx = target.x - avatarSize / 2;
    const ty = target.y - avatarSize / 2;

    if (prefersReducedMotion) {
      x.set(tx);
      y.set(ty);
      return;
    }

    const animX = animate(x, tx, GLIDE_SPRING);
    const animY = animate(y, ty, GLIDE_SPRING);
    return () => {
      animX.stop();
      animY.stop();
    };
  }, [stop, scrollState.inQuietMiddle, manualPos, avatarSize, viewport, prefersReducedMotion, x, y]);

  // Subtle gesture poke when switching between top and end.
  useEffect(() => {
    if (prevStopIdRef.current === stop.id) return undefined;
    prevStopIdRef.current = stop.id;
    setForcedOpen(false);
    if (prefersReducedMotion || !avatarRef.current) return undefined;
    const id = window.setTimeout(() => {
      avatarRef.current?.poke(stop.gesture, 1);
    }, 100);
    return () => window.clearTimeout(id);
  }, [stop.id, stop.gesture, prefersReducedMotion]);

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      stopInertia();
      e.currentTarget.setPointerCapture(e.pointerId);
      const startCenterX = x.get() + avatarSize / 2;
      const startCenterY = y.get() + avatarSize / 2;
      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startCenterX,
        startCenterY,
        moved: false,
        samples: [{ x: startCenterX, y: startCenterY, t: performance.now() }],
      };
    },
    [avatarSize, stopInertia, x, y],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      if (!drag.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        drag.moved = true;
        setIsDragging(true);
      }
      if (!drag.moved) return;

      const clamped = clampCenter(drag.startCenterX + dx, drag.startCenterY + dy, avatarSize, viewport);
      const now = performance.now();
      drag.samples.push({ x: clamped.x, y: clamped.y, t: now });
      while (drag.samples.length > 2 && now - drag.samples[0]!.t > VELOCITY_WINDOW_MS) {
        drag.samples.shift();
      }
      x.set(clamped.x - avatarSize / 2);
      y.set(clamped.y - avatarSize / 2);
    },
    [avatarSize, viewport, x, y],
  );

  const finishPointer = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragRef.current = null;

      if (drag.moved) {
        setIsDragging(false);
        const now = performance.now();
        let cx = x.get() + avatarSize / 2;
        let cy = y.get() + avatarSize / 2;

        // Compute smoothed throw velocity (px/s) from recent pointer samples.
        let vx = 0;
        let vy = 0;
        const first = drag.samples[0];
        const last = drag.samples[drag.samples.length - 1];
        if (!cancelled && !prefersReducedMotion && first && last && now - last.t < 80) {
          const dt = (last.t - first.t) / 1000;
          if (dt > 0.008) {
            vx = (last.x - first.x) / dt;
            vy = (last.y - first.y) / dt;
            const speed = Math.hypot(vx, vy);
            if (speed > MAX_THROW_SPEED) {
              const scale = MAX_THROW_SPEED / speed;
              vx *= scale;
              vy *= scale;
            }
          }
        }

        const speed = Math.hypot(vx, vy);
        if (speed < MIN_THROW_SPEED) {
          setManualPos(clampCenter(cx, cy, avatarSize, viewport));
          if (!prefersReducedMotion) avatarRef.current?.poke("bounce", 1);
          return;
        }

        // Launch inertia glide with rolling rotation and soft elastic wall bounces.
        setIsThrown(true);
        const half = avatarSize / 2;
        const minX = half + 12;
        const maxX = Math.max(minX, viewport.w - half - 12);
        const minY = half + 78;
        const maxY = Math.max(minY, viewport.h - half - 14);
        let prevTime = now;
        let lastBounceAt = 0;

        const step = (frameTime: number) => {
          const dt = Math.min(0.05, Math.max(0.001, (frameTime - prevTime) / 1000));
          prevTime = frameTime;

          cx += vx * dt;
          cy += vy * dt;

          // Roll smoothly proportional to horizontal travel distance.
          rotate.set(rotate.get() + ((vx * dt) / half) * (180 / Math.PI) * 0.75);

          let bounced = false;
          if (cx < minX) {
            cx = minX;
            vx = Math.abs(vx) * BOUNCE_RESTITUTION;
            bounced = true;
          } else if (cx > maxX) {
            cx = maxX;
            vx = -Math.abs(vx) * BOUNCE_RESTITUTION;
            bounced = true;
          }

          if (cy < minY) {
            cy = minY;
            vy = Math.abs(vy) * BOUNCE_RESTITUTION;
            bounced = true;
          } else if (cy > maxY) {
            cy = maxY;
            vy = -Math.abs(vy) * BOUNCE_RESTITUTION;
            bounced = true;
          }

          if (bounced && frameTime - lastBounceAt > 180) {
            lastBounceAt = frameTime;
            avatarRef.current?.poke("bounce", 1);
          }

          const decay = Math.exp(-FRICTION_RATE * dt);
          vx *= decay;
          vy *= decay;

          x.set(cx - half);
          y.set(cy - half);

          if (Math.hypot(vx, vy) > STOP_SPEED) {
            inertiaRafRef.current = window.requestAnimationFrame(step);
          } else {
            inertiaRafRef.current = null;
            setIsThrown(false);
            setManualPos(clampCenter(cx, cy, avatarSize, viewport));
            // Settle cleanly back upright to the nearest full turn.
            const nearestUpright = Math.round(rotate.get() / 360) * 360;
            animate(rotate, nearestUpright, {
              type: "spring",
              stiffness: 200,
              damping: 22,
            });
          }
        };

        inertiaRafRef.current = window.requestAnimationFrame(step);
        return;
      }

      if (cancelled) return;
      // Clicking the bot never hides the message; it brings it back if skipped/quiet and bounces.
      setDismissed(false);
      setForcedOpen(true);
      if (!prefersReducedMotion) avatarRef.current?.poke("bounce", 1);
    },
    [avatarSize, prefersReducedMotion, rotate, viewport, x, y],
  );

  const scrollToStop = useCallback((target: CompanionStop) => {
    if (target.sectionId === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(target.sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleNext = useCallback(() => {
    setDismissed(false);
    setForcedOpen(false);
    if (isLast) {
      scrollToStop(COMPANION_STOPS[0]!);
      return;
    }
    const next = COMPANION_STOPS[scrollState.stopIndex + 1];
    if (next) scrollToStop(next);
  }, [isLast, scrollState.stopIndex, scrollToStop]);

  const handleSkip = useCallback(() => {
    setDismissed(true);
    setForcedOpen(false);
  }, []);

  // Hide the floating overlay bot on phones; ShopLookupCta renders a compact inline one at the bottom instead.
  if (hidden || !viewport.isDesktop || !mountedReady) return null;

  // Smart bubble side so it always stays inside the viewport (left when parked bottom-right or dragged right).
  const currentCenterX = manualPos
    ? manualPos.x
    : scrollState.inQuietMiddle
      ? viewport.w - avatarSize / 2 - 22
      : computeStopCenter(stop, avatarSize, viewport).x;
  const effectiveSide: BubbleSide =
    manualPos || scrollState.inQuietMiddle
      ? currentCenterX > viewport.w * 0.56
        ? "left"
        : "right"
      : viewport.isDesktop
        ? stop.bubbleSide
        : "right";

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[60] overflow-visible"
    >
      <motion.div
        style={{ x, y, willChange: "transform" }}
        className="pointer-events-none fixed top-0 left-0"
      >
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
          animate={{
            opacity: 1,
            scale: isDragging ? 1.08 : 1,
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : {
                  opacity: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
                  scale: { type: "spring", stiffness: 320, damping: 24 },
                }
          }
          className="pointer-events-none relative"
        >
          {/* Floating draggable character — rolls independently when thrown */}
          <motion.button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishPointer(e, false)}
            onPointerCancel={(e) => finishPointer(e, true)}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            aria-expanded={bubbleOpen}
            aria-label="Drag to move or click to show tip"
            className="pointer-events-auto relative flex cursor-grab touch-none items-center justify-center rounded-full bg-transparent p-0 select-none active:cursor-grabbing focus-visible:outline-offset-4"
            style={{
              width: avatarSize,
              height: avatarSize,
              rotate,
            }}
          >
            {/* Pure radial shadow halo (zero per-frame SVG drop-shadow filter cost) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-1 -bottom-1 h-4 rounded-full"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(17,17,19,0.22) 0%, rgba(17,17,19,0.06) 55%, transparent 78%)",
              }}
            />
            <OneeAvatar
              ref={avatarRef}
              state={isThrown ? "playful" : isDragging ? "surprised" : isHovered ? "excited" : stop.state}
              paused={hidden || !isTabVisible}
              followPointer={viewport.isDesktop && !isDragging && !isThrown && isTabVisible}
              size={avatarSize}
              ariaLabel="SaySo guide"
            />
          </motion.button>

          {/* Compact minimal speech bubble */}
          <AnimatePresence mode="wait">
            {bubbleOpen && (
              <motion.div
                key={stop.id}
                role="status"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        scale: 0.94,
                        x: effectiveSide === "left" ? 6 : effectiveSide === "right" ? -6 : 0,
                        y: effectiveSide === "bottom" ? -5 : 0,
                      }
                }
                animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "pointer-events-auto absolute z-10 w-max max-w-[192px] rounded-[16px] border border-black/[0.06] bg-white px-3 pt-2.5 pb-2 text-left shadow-[0_12px_28px_-10px_rgba(17,17,19,0.2),0_2px_6px_-2px_rgba(17,17,19,0.06)]",
                  effectiveSide === "right" &&
                    "top-1/2 left-[calc(100%+10px)] -translate-y-1/2",
                  effectiveSide === "left" &&
                    "top-1/2 right-[calc(100%+10px)] -translate-y-1/2",
                  effectiveSide === "bottom" &&
                    "top-[calc(100%+10px)] left-1/2 -translate-x-1/2",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute h-2 w-2 rotate-45 bg-white",
                    effectiveSide === "right" &&
                      "top-1/2 -left-[4px] -translate-y-1/2 border-b border-l border-black/[0.06]",
                    effectiveSide === "left" &&
                      "top-1/2 -right-[4px] -translate-y-1/2 border-t border-r border-black/[0.06]",
                    effectiveSide === "bottom" &&
                      "-top-[4px] left-1/2 -translate-x-1/2 border-t border-l border-black/[0.06]",
                  )}
                />

                <p className="relative text-[12px] leading-[1.35] font-medium tracking-[-0.01em] text-ink">
                  {stop.message}
                </p>

                <div className="relative mt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="cursor-pointer rounded-full px-1 py-0.5 text-[11px] font-medium text-ink-muted transition-colors hover:text-ink"
                  >
                    skip
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-bevel-primary inline-flex min-h-[22px] cursor-pointer items-center justify-center rounded-full px-2.5 text-[11px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-transform duration-150 hover:-translate-y-px active:scale-[0.96]"
                  >
                    {stop.ctaLabel ?? "next"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
});
