import { memo, useEffect, useRef, useState } from "react";
import {
  loadStudioImage,
  renderStoryFrame,
  STUDIO_RATIO_DIMENSIONS,
  type StudioLoadedAssets,
  type StudioRenderInput,
} from "./renderer";
import { STUDIO_THEMES } from "./themes";
import { cn } from "@/lib/utils";

interface StudioCanvasPreviewProps {
  input: StudioRenderInput;
  playing: boolean;
  showSafeZone: boolean;
}

const PREVIEW_SCALE = 0.42; // ~454px wide — crisp >1.5x Retina density, 30% faster than 0.5x
const TARGET_FRAME_MS = 1000 / 30; // Smooth 30fps loop cuts CPU & battery usage in half

export const StudioCanvasPreview = memo(function StudioCanvasPreview({
  input,
  playing,
  showSafeZone,
}: StudioCanvasPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<StudioLoadedAssets>({ logoImage: null, bgImage: null });
  const [assetsTick, setAssetsTick] = useState(0);

  const theme = STUDIO_THEMES[input.themeKey] ?? STUDIO_THEMES.aurora;
  const bgUrl = input.controls?.customBgImage ?? theme.bgImage ?? null;
  const logoUrl = input.logoUrl ?? null;
  const animation = input.controls?.animation ?? "none";
  const speed = input.controls?.animationSpeed ?? 1;

  // Load logo & background images asynchronously
  useEffect(() => {
    let active = true;
    Promise.all([
      logoUrl ? loadStudioImage(logoUrl) : Promise.resolve(null),
      bgUrl ? loadStudioImage(bgUrl) : Promise.resolve(null),
    ]).then(([logoImage, bgImage]) => {
      if (!active) return;
      assetsRef.current = { logoImage, bgImage };
      setAssetsTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, [logoUrl, bgUrl]);

  // Render static or throttled 30fps animated loop using the exact export renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const [fullW, fullH] = STUDIO_RATIO_DIMENSIONS[input.ratio];
    const w = Math.round(fullW * PREVIEW_SCALE);
    const h = Math.round(fullH * PREVIEW_SCALE);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const drawAt = (progress: number) => {
      ctx.save();
      ctx.scale(PREVIEW_SCALE, PREVIEW_SCALE);
      renderStoryFrame(ctx, fullW, fullH, input, assetsRef.current, progress);
      ctx.restore();
    };

    if (animation === "none" || !playing) {
      drawAt(0.22);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    let lastDraw = 0;
    const cycleMs = Math.max(1400, 3200 / speed);

    // Paint first frame immediately so switching animations feels instant
    drawAt(0);

    const tick = (now: number) => {
      if (!document.hidden && now - lastDraw >= TARGET_FRAME_MS) {
        lastDraw = now;
        const progress = ((now - start) % cycleMs) / cycleMs;
        drawAt(progress);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [input, animation, playing, speed, assetsTick]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[26px] shadow-[0_32px_64px_-20px_rgba(17,17,19,0.38),0_10px_24px_-12px_rgba(17,17,19,0.18)] transition-[width,aspect-ratio] duration-300",
        input.ratio === "9:16" && "aspect-[9/16] w-[min(100%,260px)] sm:w-[min(100%,292px)]",
        input.ratio === "4:5" && "aspect-[4/5] w-[min(100%,296px)] sm:w-[min(100%,332px)]",
        input.ratio === "1:1" && "aspect-square w-[min(100%,300px)] sm:w-[min(100%,336px)]",
      )}
    >
      <canvas
        ref={canvasRef}
        aria-label={`Story preview using ${theme.label} theme`}
        className="block h-full w-full"
      />

      {/* Optional Instagram Stories Safe Zone Guide (preview only, never exported) */}
      {showSafeZone && input.ratio === "9:16" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col justify-between"
        >
          <div className="flex h-[14%] items-end justify-center border-b border-dashed border-white/80 bg-black/35 pb-1.5">
            <span className="rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase">
              IG Top UI Zone
            </span>
          </div>
          <div className="flex h-[14%] items-start justify-center border-t border-dashed border-white/80 bg-black/35 pt-1.5">
            <span className="rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase">
              IG Reply Bar Zone
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
