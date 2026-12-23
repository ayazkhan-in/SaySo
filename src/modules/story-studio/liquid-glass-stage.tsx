import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { LiquidGlass as LiquidGlassInstance } from "@ybouane/liquidglass";
import { SAYSO_LOGO_COLORS, SAYSO_LOGO_PATHS } from "@/lib/story-themes";
import { cn } from "@/lib/utils";
import {
  drawLogoMark,
  drawSaySoBrandMark,
  loadStudioImage,
  registerLiquidGlassExporter,
  renderStoryBackdropOnly,
  STUDIO_RATIO_DIMENSIONS,
  truncateToWidth,
  wrapTextLines,
  type StudioLoadedAssets,
  type StudioRenderInput,
} from "./renderer";
import { STUDIO_THEMES } from "./themes";
import { DEFAULT_LIQUID_GLASS_CONTROLS, DEFAULT_STUDIO_CONTROLS, STUDIO_FONT_LIST } from "./types";

interface LiquidGlassStageProps {
  input: StudioRenderInput;
  playing: boolean;
  showSafeZone: boolean;
}

const BG_PREVIEW_SCALE = 0.45;
const ANIM_FRAME_MS = 1000 / 10; // Gentle 10fps backdrop re-upload keeps WebGL refraction responsive everywhere
const SHADOW_PAD = 20; // Matches @ybouane/liquidglass defaults.js SHADOW_PAD

/**
 * Draws a region of sourceCanvas into an exact-size canvas, clamping any
 * out-of-bounds pixels to the edge row/col so WebGL refraction near card
 * borders never samples transparent or white margin pixels.
 */
function createEdgeClampedCrop(
  source: HTMLCanvasElement,
  sourceX: number,
  sourceY: number,
  regionW: number,
  regionH: number,
): HTMLCanvasElement {
  const sw = source.width;
  const sh = source.height;
  const crop = document.createElement("canvas");
  crop.width = regionW;
  crop.height = regionH;
  const cctx = crop.getContext("2d");
  if (!cctx) return crop;

  const dx = -sourceX;
  const dy = -sourceY;
  // Center image
  cctx.drawImage(source, dx, dy);

  // Stretch edge strips into out-of-bounds margins when card sits close to frame border
  if (dx > 0) {
    cctx.drawImage(source, 0, 0, 1, sh, 0, dy, dx, sh);
  }
  const rightGap = regionW - (dx + sw);
  if (rightGap > 0) {
    cctx.drawImage(source, sw - 1, 0, 1, sh, dx + sw, dy, rightGap, sh);
  }
  if (dy > 0) {
    cctx.drawImage(crop, 0, dy, regionW, 1, 0, 0, regionW, dy);
  }
  const bottomGap = regionH - (dy + sh);
  if (bottomGap > 0) {
    cctx.drawImage(crop, 0, dy + sh - 1, regionW, 1, 0, dy + sh, regionW, bottomGap);
  }
  return crop;
}

/**
 * Isolated real WebGL Liquid Glass preview powered by @ybouane/liquidglass.
 *
 * Performance guarantees:
 *  - Dynamically imports @ybouane/liquidglass ONLY when this mode is enabled.
 *  - Uses a direct-child <canvas> for the backdrop (fast ctx.drawImage path, zero html-to-image on bg).
 *  - Calls instance.markChanged(bgCanvas) only when backdrop/animation updates (0% idle GPU cost).
 *  - Calls instance.destroy() immediately on unmount to free the WebGL context.
 */
export const LiquidGlassStage = memo(function LiquidGlassStage({
  input,
  playing,
  showSafeZone,
}: LiquidGlassStageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<LiquidGlassInstance | null>(null);
  const assetsRef = useRef<StudioLoadedAssets>({ logoImage: null, bgImage: null });

  const [assetsTick, setAssetsTick] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");

  const controls = useMemo(
    () => ({ ...DEFAULT_STUDIO_CONTROLS, ...input.controls }),
    [input.controls],
  );
  const lg = controls.liquidGlass ?? DEFAULT_LIQUID_GLASS_CONTROLS;
  const theme = STUDIO_THEMES[input.themeKey] ?? STUDIO_THEMES.aurora;
  const bgUrl = controls.customBgImage ?? theme.bgImage ?? null;
  const logoUrl = input.logoUrl ?? null;

  // Text colors adapt smoothly to theme + manual textTone/customTextColor overrides
  const inkColor = useMemo(() => {
    if (controls.customTextColor) return controls.customTextColor;
    if (controls.textTone === "light") return "#FFFFFF";
    if (controls.textTone === "dark") return "#111113";
    return theme.isDarkBackdrop ? "#FFFFFF" : "#111113";
  }, [controls.customTextColor, controls.textTone, theme.isDarkBackdrop]);

  const mutedColor =
    inkColor === "#111113" ? "rgba(17,17,19,0.72)" : "rgba(255,255,255,0.82)";
  const dividerColor =
    inkColor === "#111113" ? "rgba(17,17,19,0.14)" : "rgba(255,255,255,0.22)";
  const starColor = controls.starColorOverride ?? theme.starColor;
  const logoHex =
    controls.logoTone !== "auto"
      ? SAYSO_LOGO_COLORS[controls.logoTone]
      : SAYSO_LOGO_COLORS[inkColor === "#111113" ? "black" : "white"];

  const fontMeta =
    STUDIO_FONT_LIST.find((f) => f.key === controls.fontPreset) ?? STUDIO_FONT_LIST[0]!;
  const tag = (controls.customTag.trim() || input.tag).trim();
  const quote = (controls.customQuote.trim() || input.quote).trim();
  const author = (controls.customAuthor.trim() || input.author).trim();
  const authorLine = controls.showVerifiedLine
    ? author.includes("Google")
      ? author
      : `${author} · Google Review`
    : author;

  // JSON config strings observed by @ybouane/liquidglass MutationObserver
  const effectiveCornerRadius = Math.max(12, Math.round(controls.cardRadius * 0.62));
  // Clamp bevel depth cleanly so it never folds past the corner radius and creates a crease
  const safeBevelDepth = Math.min(lg.zRadius, effectiveCornerRadius + 2);

  const cardConfigJson = useMemo(
    () =>
      JSON.stringify({
        blurAmount: lg.blurAmount,
        refraction: lg.refraction,
        chromAberration: lg.chromAberration,
        edgeHighlight: lg.edgeHighlight,
        specular: lg.specular,
        fresnel: lg.fresnel,
        zRadius: safeBevelDepth,
        cornerRadius: effectiveCornerRadius,
        opacity: Math.max(0.55, controls.cardOpacity),
        tintStrength: lg.tintStrength,
        saturation: 0.1,
        brightness: inkColor === "#111113" ? 0.12 : -0.04,
        shadowOpacity: 0.28,
        shadowSpread: 12,
        shadowOffsetY: 5,
        floating: lg.floating,
        bevelMode: lg.bevelMode,
      }),
    [lg, safeBevelDepth, effectiveCornerRadius, controls.cardOpacity, inkColor],
  );

  const badgeConfigJson = useMemo(
    () =>
      JSON.stringify({
        blurAmount: Math.min(0.35, lg.blurAmount + 0.08),
        refraction: Math.min(1, lg.refraction * 0.85),
        chromAberration: lg.chromAberration * 0.7,
        edgeHighlight: Math.min(1, lg.edgeHighlight + 0.15),
        specular: Math.min(1, lg.specular + 0.1),
        fresnel: lg.fresnel,
        zRadius: 14,
        cornerRadius: 999,
        opacity: 0.96,
        tintStrength: lg.tintStrength,
        brightness: inkColor === "#111113" ? 0.18 : -0.05,
        shadowOpacity: 0.24,
        shadowSpread: 8,
        shadowOffsetY: 3,
        floating: false,
        bevelMode: 0,
      }),
    [lg, inkColor],
  );

  // Load images asynchronously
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

  // Paint backdrop canvas & notify LiquidGlass via markChanged(bgCanvas)
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const [fullW, fullH] = STUDIO_RATIO_DIMENSIONS[input.ratio];
    const w = Math.round(fullW * BG_PREVIEW_SCALE);
    const h = Math.round(fullH * BG_PREVIEW_SCALE);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const drawBg = (progress: number) => {
      ctx.save();
      ctx.scale(BG_PREVIEW_SCALE, BG_PREVIEW_SCALE);
      renderStoryBackdropOnly(ctx, fullW, fullH, input, assetsRef.current, progress);
      ctx.restore();
      instanceRef.current?.markChanged(canvas);
    };

    if (controls.animation === "none" || !playing) {
      drawBg(0.22);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    let lastDraw = 0;
    const cycleMs = Math.max(1400, 3200 / controls.animationSpeed);
    drawBg(0);

    const tick = (now: number) => {
      if (!document.hidden && now - lastDraw >= ANIM_FRAME_MS) {
        lastDraw = now;
        const p = ((now - start) % cycleMs) / cycleMs;
        drawBg(p);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [input, controls.animation, controls.animationSpeed, playing, assetsTick]);

  // Dynamically import & initialize @ybouane/liquidglass ONLY when this mode is active
  useEffect(() => {
    const root = rootRef.current;
    const card = cardRef.current;
    if (!root || !card) return;

    let cancelled = false;
    let localInstance: LiquidGlassInstance | null = null;
    setStatus("loading");

    const init = async () => {
      try {
        const { LiquidGlass } = await import("@ybouane/liquidglass");
        if (cancelled) return;

        // Glass elements MUST be direct children of root per library docs
        const elements: HTMLElement[] = [card];
        if (badgeRef.current && controls.showSaySoBadge) {
          elements.push(badgeRef.current);
        }

        const inst = await LiquidGlass.init({
          root,
          glassElements: elements,
        });

        if (cancelled) {
          inst.destroy();
          return;
        }
        localInstance = inst;
        instanceRef.current = inst;
        if (bgCanvasRef.current) {
          inst.markChanged(bgCanvasRef.current);
        }
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("fallback");
      }
    };

    void init();

    return () => {
      cancelled = true;
      if (localInstance) {
        localInstance.destroy();
      }
      if (instanceRef.current === localInstance) {
        instanceRef.current = null;
      }
    };
  }, [controls.showSaySoBadge, input.ratio]);

  // Register real WebGL Liquid Glass exporter so PNG/JPG/GIF match the live preview 1:1
  useEffect(() => {
    if (status !== "ready") {
      registerLiquidGlassExporter(null);
      return;
    }

    const exportFrame = (
      outCtx: CanvasRenderingContext2D,
      outW: number,
      outH: number,
      exportInput: StudioRenderInput,
      assets: StudioLoadedAssets,
      progress: number,
    ): boolean => {
      const inst = instanceRef.current;
      const root = rootRef.current;
      const card = cardRef.current;
      if (!inst || !root || !card || inst.renderer.contextLost) return false;

      const rootRect = root.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      if (rootRect.width <= 0 || rootRect.height <= 0 || cardRect.width <= 0 || cardRect.height <= 0) {
        return false;
      }

      const scaleX = outW / rootRect.width;
      const scaleY = outH / rootRect.height;
      const scale = (scaleX + scaleY) * 0.5;

      const expControls = { ...DEFAULT_STUDIO_CONTROLS, ...exportInput.controls };
      const expLg = expControls.liquidGlass ?? DEFAULT_LIQUID_GLASS_CONTROLS;
      const expTheme = STUDIO_THEMES[exportInput.themeKey] ?? STUDIO_THEMES.aurora;
      const expInk =
        expControls.customTextColor ??
        (expControls.textTone === "light"
          ? "#FFFFFF"
          : expControls.textTone === "dark"
            ? "#111113"
            : expTheme.isDarkBackdrop
              ? "#FFFFFF"
              : "#111113");
      const expMuted =
        expInk === "#111113" ? "rgba(17,17,19,0.72)" : "rgba(255,255,255,0.82)";
      const expDivider =
        expInk === "#111113" ? "rgba(17,17,19,0.14)" : "rgba(255,255,255,0.22)";
      const expStarColor = expControls.starColorOverride ?? expTheme.starColor;
      const expLogoHex =
        expControls.logoTone !== "auto"
          ? SAYSO_LOGO_COLORS[expControls.logoTone]
          : SAYSO_LOGO_COLORS[expInk === "#111113" ? "black" : "white"];
      const expFontMeta =
        STUDIO_FONT_LIST.find((f) => f.key === expControls.fontPreset) ?? STUDIO_FONT_LIST[0]!;

      const expCornerRadius = Math.max(12, Math.round(expControls.cardRadius * 0.62));
      const expSafeBevel = Math.min(expLg.zRadius, expCornerRadius + 2);

      // 1. Paint full-resolution backdrop (+ animation overlay at progress)
      const bgCanvas = document.createElement("canvas");
      bgCanvas.width = outW;
      bgCanvas.height = outH;
      const bctx = bgCanvas.getContext("2d", { alpha: false });
      if (!bctx) return false;
      renderStoryBackdropOnly(bctx, outW, outH, exportInput, assets, progress);

      outCtx.save();
      outCtx.clearRect(0, 0, outW, outH);
      outCtx.drawImage(bgCanvas, 0, 0);

      const renderPanel = (
        rect: DOMRect,
        cfg: {
          blurAmount: number;
          refraction: number;
          chromAberration: number;
          edgeHighlight: number;
          specular: number;
          fresnel: number;
          zRadius: number;
          cornerRadius: number;
          opacity: number;
          tintStrength: number;
          saturation: number;
          brightness: number;
          shadowOpacity: number;
          shadowSpread: number;
          shadowOffsetY: number;
          bevelMode: number;
        },
      ) => {
        const cssX = rect.left - rootRect.left;
        const cssY = rect.top - rootRect.top;
        const cssW = rect.width;
        const cssH = rect.height;

        const padPx = SHADOW_PAD * scale;
        const regionW = Math.max(1, Math.round(cssW * scale + padPx * 2));
        const regionH = Math.max(1, Math.round(cssH * scale + padPx * 2));
        const sourceX = Math.round(cssX * scale - padPx);
        const sourceY = Math.round(cssY * scale - padPx);

        const inside =
          sourceX >= 0 && sourceY >= 0 && sourceX + regionW <= outW && sourceY + regionH <= outH;
        const cropSource = inside
          ? bgCanvas
          : createEdgeClampedCrop(bgCanvas, sourceX, sourceY, regionW, regionH);

        inst.renderer.uploadAndBlur(
          cropSource,
          inside ? sourceX : 0,
          inside ? sourceY : 0,
          regionW,
          regionH,
          cfg.blurAmount,
        );
        inst.renderer.clear();
        inst.renderer.renderGlassPanel(
          {
            ...cfg,
            distortion: 0,
            floating: false,
            button: false,
          },
          cssW,
          cssH,
          scale,
        );
        outCtx.drawImage(
          inst.renderer.canvas,
          0,
          0,
          regionW,
          regionH,
          sourceX,
          sourceY,
          regionW,
          regionH,
        );
      };

      try {
        // 2. Real WebGL Liquid Glass review card
        renderPanel(cardRect, {
          blurAmount: expLg.blurAmount,
          refraction: expLg.refraction,
          chromAberration: expLg.chromAberration,
          edgeHighlight: expLg.edgeHighlight,
          specular: expLg.specular,
          fresnel: expLg.fresnel,
          zRadius: expSafeBevel,
          cornerRadius: expCornerRadius,
          opacity: Math.max(0.55, expControls.cardOpacity),
          tintStrength: expLg.tintStrength,
          saturation: 0.1,
          brightness: expInk === "#111113" ? 0.12 : -0.04,
          shadowOpacity: 0.28,
          shadowSpread: 12,
          shadowOffsetY: 5,
          bevelMode: expLg.bevelMode,
        });

        // 3. Razor-sharp vector typography on top of the refracted glass card
        const cardX = (cardRect.left - rootRect.left) * scaleX;
        const cardY = (cardRect.top - rootRect.top) * scaleY;
        const cardW = cardRect.width * scaleX;
        const padTop = Math.round(18 * expControls.paddingScale) * scale;
        const padX = Math.round(17 * expControls.paddingScale) * scale;
        const innerX = cardX + padX;
        const innerW = cardW - padX * 2;
        let cy = cardY + padTop;

        const expTag = (expControls.customTag.trim() || exportInput.tag).trim();
        const expQuote = (expControls.customQuote.trim() || exportInput.quote).trim();
        const expAuthor = (expControls.customAuthor.trim() || exportInput.author).trim();
        const expAuthorLine = expControls.showVerifiedLine
          ? expAuthor.includes("Google")
            ? expAuthor
            : `${expAuthor} · Google Review`
          : expAuthor;

        if (expControls.showShopRow || expControls.showTag) {
          const markSize = 24 * scale;
          const rowH = markSize;
          let pillW = 0;

          if (expControls.showTag) {
            const pillFont = 8.5 * scale;
            const pillPadX = 8 * scale;
            const pillH = 16.5 * scale;
            outCtx.font = `600 ${pillFont}px Inter, -apple-system, sans-serif`;
            pillW = Math.min(outCtx.measureText(expTag).width + pillPadX * 2, innerW * 0.45);
            const px = innerX + innerW - pillW;
            const py = cy + (rowH - pillH) / 2;
            outCtx.fillStyle =
              expInk === "#111113" ? "rgba(17,17,19,0.09)" : "rgba(255,255,255,0.2)";
            outCtx.beginPath();
            outCtx.roundRect(px, py, pillW, pillH, pillH / 2);
            outCtx.fill();
            outCtx.fillStyle = expInk;
            outCtx.textAlign = "center";
            outCtx.textBaseline = "middle";
            outCtx.fillText(truncateToWidth(outCtx, expTag, pillW - pillPadX), px + pillW / 2, py + pillH / 2 + 0.5 * scale);
          }

          if (expControls.showShopRow) {
            drawLogoMark(outCtx, assets.logoImage, exportInput.shopName, exportInput.accent, innerX, cy, markSize);
            const nameX = innerX + markSize + 8 * scale;
            const nameMaxW = Math.max(40, innerW - markSize - 8 * scale - (pillW ? pillW + 8 * scale : 0));
            const shopFontSize = 11 * scale;
            outCtx.save();
            outCtx.fillStyle = expInk;
            outCtx.font = `700 ${shopFontSize}px Inter, -apple-system, sans-serif`;
            outCtx.textAlign = "left";
            outCtx.textBaseline = "middle";
            if ("letterSpacing" in outCtx) {
              (outCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-0.01 * shopFontSize}px`;
            }
            outCtx.fillText(
              truncateToWidth(outCtx, exportInput.shopName, nameMaxW),
              nameX,
              cy + rowH / 2 + 0.5 * scale,
            );
            outCtx.restore();
          }

          cy += rowH + 8 * scale;
          outCtx.strokeStyle = expDivider;
          outCtx.lineWidth = Math.max(1, scale);
          outCtx.beginPath();
          outCtx.moveTo(innerX, cy);
          outCtx.lineTo(innerX + innerW, cy);
          outCtx.stroke();
          cy += 10 * scale;
        }

        const isCenter = expControls.textAlign === "center";
        const textAnchorX = isCenter ? innerX + innerW / 2 : innerX;

        if (expControls.showStars) {
          const starSize = 14 * scale;
          outCtx.save();
          outCtx.fillStyle = expStarColor;
          outCtx.font = `700 ${starSize}px Inter, -apple-system, sans-serif`;
          outCtx.textAlign = isCenter ? "center" : "left";
          outCtx.textBaseline = "top";
          if ("letterSpacing" in outCtx) {
            (outCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${2 * scale}px`;
          }
          outCtx.fillText(exportInput.stars, textAnchorX, cy);
          outCtx.restore();
          cy += starSize + 6 * scale;
        }

        const expQuoteSize =
          Math.round((exportInput.ratio === "1:1" ? 14 : 15.5) * expControls.fontScale) * scale;
        const expLineH = expQuoteSize * 1.26;
        const expFontStyle = expFontMeta.quoteStyle ?? "normal";
        outCtx.save();
        outCtx.fillStyle = expInk;
        outCtx.font = `${expFontStyle} 700 ${expQuoteSize}px ${expFontMeta.family}`;
        outCtx.textAlign = isCenter ? "center" : "left";
        outCtx.textBaseline = "top";
        if ("letterSpacing" in outCtx) {
          (outCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-0.025 * expQuoteSize}px`;
        }
        const lines = wrapTextLines(outCtx, expQuote, innerW);
        for (const line of lines) {
          outCtx.fillText(line, textAnchorX, cy);
          cy += expLineH;
        }
        outCtx.restore();

        if (expControls.showAuthor) {
          cy += 10 * scale;
          outCtx.fillStyle = expMuted;
          outCtx.font = `500 ${10 * scale}px Inter, -apple-system, sans-serif`;
          outCtx.textAlign = isCenter ? "center" : "left";
          outCtx.textBaseline = "top";
          outCtx.fillText(truncateToWidth(outCtx, expAuthorLine, innerW), textAnchorX, cy);
        }

        // 4. Real WebGL Liquid Glass SaySo pill footer
        const badgeEl = badgeRef.current;
        if (expControls.showSaySoBadge && badgeEl) {
          const badgeRect = badgeEl.getBoundingClientRect();
          if (badgeRect.width > 0 && badgeRect.height > 0) {
            renderPanel(badgeRect, {
              blurAmount: Math.min(0.35, expLg.blurAmount + 0.08),
              refraction: Math.min(1, expLg.refraction * 0.85),
              chromAberration: expLg.chromAberration * 0.7,
              edgeHighlight: Math.min(1, expLg.edgeHighlight + 0.15),
              specular: Math.min(1, expLg.specular + 0.1),
              fresnel: expLg.fresnel,
              zRadius: 14,
              cornerRadius: 999,
              opacity: 0.96,
              tintStrength: expLg.tintStrength,
              saturation: 0,
              brightness: expInk === "#111113" ? 0.18 : -0.05,
              shadowOpacity: 0.24,
              shadowSpread: 8,
              shadowOffsetY: 3,
              bevelMode: 0,
            });
            const badgeCx = (badgeRect.left - rootRect.left + badgeRect.width / 2) * scaleX;
            const badgeCy = (badgeRect.top - rootRect.top + badgeRect.height / 2) * scaleY;
            drawSaySoBrandMark(outCtx, badgeCx, badgeCy, 13.5 * scale, expLogoHex, "center");
          }
        }
      } finally {
        inst.renderer.clear();
        inst.markChanged(bgCanvasRef.current ?? undefined);
        outCtx.restore();
      }
      return true;
    };

    registerLiquidGlassExporter(exportFrame);
    return () => {
      registerLiquidGlassExporter(null);
    };
  }, [status]);

  // Notify library when text/font/color DOM inside the glass card changes
  useEffect(() => {
    instanceRef.current?.markChanged();
  }, [
    quote,
    authorLine,
    tag,
    input.shopName,
    input.stars,
    controls.fontPreset,
    controls.fontScale,
    controls.textAlign,
    controls.showShopRow,
    controls.showTag,
    controls.showStars,
    controls.showAuthor,
    inkColor,
    starColor,
    logoHex,
  ]);

  const quoteFontSize = Math.round(
    (input.ratio === "1:1" ? 14 : 15.5) * controls.fontScale,
  );

  return (
    <div
      className={cn(
        "relative select-none",
        input.ratio === "9:16" && "aspect-[9/16] w-[min(100%,260px)] sm:w-[min(100%,292px)]",
        input.ratio === "4:5" && "aspect-[4/5] w-[min(100%,296px)] sm:w-[min(100%,332px)]",
        input.ratio === "1:1" && "aspect-square w-[min(100%,300px)] sm:w-[min(100%,336px)]",
      )}
    >
      {/* Root container required by @ybouane/liquidglass (no overflow:hidden so glass halo isn't clipped) */}
      <div
        ref={rootRef}
        className="relative h-full w-full rounded-[26px] shadow-[0_32px_64px_-20px_rgba(17,17,19,0.38),0_10px_24px_-12px_rgba(17,17,19,0.18)]"
      >
        {/* Direct child 1: fast backdrop canvas (rounded to frame) */}
        <canvas
          ref={bgCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full rounded-[26px]"
        />

        {/* Direct child 2: Real WebGL Liquid Glass Review Card */}
        <div
          ref={cardRef}
          data-config={cardConfigJson}
          className={cn(
            "absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 touch-none",
            lg.floating && "cursor-grab active:cursor-grabbing",
            status === "fallback" &&
              "border border-white/45 bg-white/20 shadow-xl backdrop-blur-xl",
          )}
          style={{
            borderRadius: `${effectiveCornerRadius}px`,
            // Extra bottom clearance so the author text stays cleanly off the optical bevel edge
            padding: `${Math.round(18 * controls.paddingScale)}px ${Math.round(17 * controls.paddingScale)}px ${Math.round(Math.max(22, safeBevelDepth + 6) * controls.paddingScale)}px`,
          }}
        >
          {/* Card interior wrapped so injected WebGL <canvas> stays cleanly behind text */}
          <div
            className="pointer-events-none relative z-10 flex flex-col"
            style={{ textAlign: controls.textAlign }}
          >
            {(controls.showShopRow || controls.showTag) && (
              <div
                className="mb-2.5 flex items-center justify-between gap-2 border-b pb-2"
                style={{ borderColor: dividerColor }}
              >
                {controls.showShopRow ? (
                  <div className="flex min-w-0 items-center gap-2">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt=""
                        crossOrigin="anonymous"
                        className="h-6 w-6 shrink-0 rounded-[7px] bg-white object-cover"
                      />
                    ) : (
                      <span
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] text-[10px] font-bold text-white"
                        style={{ backgroundColor: input.accent.main }}
                      >
                        {(input.shopName.trim().charAt(0) || "S").toUpperCase()}
                      </span>
                    )}
                    <span
                      className="truncate text-[11px] font-bold tracking-[-0.01em]"
                      style={{ color: inkColor }}
                    >
                      {input.shopName}
                    </span>
                  </div>
                ) : (
                  <span />
                )}
                {controls.showTag && (
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-semibold"
                    style={{
                      backgroundColor:
                        inkColor === "#111113"
                          ? "rgba(17,17,19,0.09)"
                          : "rgba(255,255,255,0.2)",
                      color: inkColor,
                    }}
                  >
                    {tag}
                  </span>
                )}
              </div>
            )}

            {controls.showStars && (
              <div
                className="mb-1.5 text-[14px] leading-none tracking-[2px]"
                style={{ color: starColor }}
              >
                {input.stars}
              </div>
            )}

            <p
              className="font-bold tracking-[-0.025em] text-pretty"
              style={{
                color: inkColor,
                fontFamily: fontMeta.family,
                fontStyle: fontMeta.quoteStyle ?? "normal",
                fontSize: `${quoteFontSize}px`,
                lineHeight: 1.26,
              }}
            >
              {quote}
            </p>

            {controls.showAuthor && (
              <span
                className="mt-2.5 text-[10px] font-medium"
                style={{ color: mutedColor }}
              >
                {authorLine}
              </span>
            )}
          </div>
        </div>

        {/* Direct child 3: Optional Liquid Glass SaySo pill footer */}
        {controls.showSaySoBadge && (
          <div
            ref={badgeRef}
            data-config={badgeConfigJson}
            className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 px-3 py-1.5"
            style={{ borderRadius: "999px" }}
          >
            <span
              className="pointer-events-none relative z-10 inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[-0.02em]"
              style={{ color: logoHex }}
            >
              <svg viewBox="0 0 208 186" className="h-3.5 w-4" fill="currentColor" aria-hidden="true">
                <path d={SAYSO_LOGO_PATHS.bubble} fillRule="evenodd" />
                <path d={SAYSO_LOGO_PATHS.ray1} />
                <path d={SAYSO_LOGO_PATHS.ray2} />
                <path d={SAYSO_LOGO_PATHS.ray3} />
              </svg>
              <span>sayso</span>
            </span>
          </div>
        )}
      </div>

      {/* Tiny status badge */}
      {status === "loading" && (
        <span className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/60 px-2.5 py-0.5 text-[9.5px] font-semibold text-white">
          Preparing glass…
        </span>
      )}
      {status === "ready" && lg.floating && (
        <span className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/45 px-2.5 py-0.5 text-[9px] font-semibold text-white/95">
          Drag card to move
        </span>
      )}

      {/* Optional IG Safe Zone Guide */}
      {showSafeZone && input.ratio === "9:16" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between overflow-hidden rounded-[26px]"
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
