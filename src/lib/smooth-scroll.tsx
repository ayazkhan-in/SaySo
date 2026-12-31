import { useEffect } from "react";
import { cancelFrame, frame } from "motion/react";
import Lenis from "lenis";

let activeLenis: Lenis | null = null;

export interface SmoothScrollToOptions {
  offset?: number;
  immediate?: boolean;
  duration?: number;
}

/** Smoothly scrolls to a pixel offset, element, or CSS selector using Lenis when active. */
export function smoothScrollTo(
  target: number | string | HTMLElement,
  options: SmoothScrollToOptions = {},
) {
  if (typeof window === "undefined") return;

  if (activeLenis) {
    const scrollOpts: { offset: number; immediate: boolean; duration?: number } = {
      offset: options.offset ?? 0,
      immediate: options.immediate ?? false,
    };
    if (options.duration !== undefined) {
      scrollOpts.duration = options.duration;
    }
    activeLenis.scrollTo(target, scrollOpts);
    return;
  }

  const behavior: ScrollBehavior = options.immediate ? "auto" : "smooth";
  if (typeof target === "number") {
    window.scrollTo({ top: target + (options.offset ?? 0), behavior });
    return;
  }
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY + (options.offset ?? 0);
  window.scrollTo({ top: Math.max(0, top), behavior });
}

function getHeaderOffset(target: HTMLElement): number {
  const scrollMargin = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop);
  return Number.isFinite(scrollMargin) && scrollMargin > 0 ? -scrollMargin : 0;
}

interface SmoothScrollProps {
  /** Disable while an overlay/modal is open so wheel events stay trapped. */
  paused?: boolean;
}

/**
 * Responsive, zero-lag Lenis smooth scroll synchronized to Motion's RAF loop.
 * - High `lerp` (0.22) and `wheelMultiplier` (1.15) keep scrolling snappy and immediate.
 * - Driven by Motion's `frame.update` so `useScroll` transforms stay phase-locked (zero 1-frame jitter).
 * - Keeps native touch momentum on phones (`syncTouch: false`) and respects `prefers-reduced-motion`.
 */
export function SmoothScroll({ paused = false }: SmoothScrollProps) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.22,
      wheelMultiplier: 1.15,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
      anchors: false,
      respectReducedMotion: true,
      prevent: (node) =>
        Boolean(node.closest("[data-lenis-prevent], [role='dialog'], [role='listbox']")),
    });

    activeLenis = lenis;

    // Single unified RAF loop: update Lenis right before Motion reads/transforms scroll values.
    const update = ({ timestamp }: { timestamp: number }) => {
      lenis.raf(timestamp);
    };
    frame.update(update, true);

    // Route same-page anchor clicks through Lenis with crisp durations so native CSS never fights it.
    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[href^='#']");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      if (href === "#top") {
        event.preventDefault();
        lenis.scrollTo(0, { duration: 0.65 });
        window.history.replaceState(null, "", href);
        return;
      }
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: getHeaderOffset(target), duration: 0.7 });
      window.history.replaceState(null, "", href);
    };

    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      cancelFrame(update);
      lenis.destroy();
      if (activeLenis === lenis) activeLenis = null;
    };
  }, []);

  useEffect(() => {
    if (!activeLenis) return;
    if (paused) {
      activeLenis.stop();
    } else {
      activeLenis.start();
    }
  }, [paused]);

  return null;
}
