import type { AccentTheme, StoryRatio } from "@/lib/sayso-data";
import { SAYSO_LOGO_COLORS, SAYSO_LOGO_PATHS, type SaySoLogoTone } from "@/lib/story-themes";
import { drawAnimationOverlay } from "./animations";
import { STUDIO_THEMES } from "./themes";
import {
  DEFAULT_STUDIO_CONTROLS,
  STUDIO_FONT_LIST,
  type GifQualityPreset,
  type StudioControlsState,
  type StudioLayout,
  type StudioTheme,
  type StudioThemeKey,
} from "./types";

export interface StudioRenderInput {
  shopName: string;
  ratio: StoryRatio;
  tag: string;
  stars: string;
  quote: string;
  author: string;
  accent: AccentTheme;
  themeKey: StudioThemeKey;
  layout?: StudioLayout;
  logoUrl?: string | null;
  controls?: Partial<StudioControlsState>;
  format?: "png" | "jpeg";
}

export interface StudioLoadedAssets {
  logoImage: HTMLImageElement | null;
  bgImage: HTMLImageElement | null;
}

export const STUDIO_RATIO_DIMENSIONS: Record<StoryRatio, [number, number]> = {
  "9:16": [1080, 1920],
  "4:5": [1080, 1350],
  "1:1": [1080, 1080],
};

let cachedGrainCanvas: HTMLCanvasElement | null = null;
const imageCache = new Map<string, HTMLImageElement>();
let cachedLogoPaths: {
  bubble: Path2D;
  ray1: Path2D;
  ray2: Path2D;
  ray3: Path2D;
} | null = null;

function getLogoPaths() {
  if (cachedLogoPaths || typeof Path2D === "undefined") return cachedLogoPaths;
  cachedLogoPaths = {
    bubble: new Path2D(SAYSO_LOGO_PATHS.bubble),
    ray1: new Path2D(SAYSO_LOGO_PATHS.ray1),
    ray2: new Path2D(SAYSO_LOGO_PATHS.ray2),
    ray3: new Path2D(SAYSO_LOGO_PATHS.ray3),
  };
  return cachedLogoPaths;
}

// Reused offscreen backdrop + blurred refraction canvases (massive speedup on animated stories!)
let reusableBackdropCanvas: HTMLCanvasElement | null = null;
let cachedBackdropKey = "";
let reusableBlurCanvas: HTMLCanvasElement | null = null;
let cachedBlurKey = "";

function getReusableBackdropCanvas(w: number, h: number): HTMLCanvasElement {
  if (!reusableBackdropCanvas) {
    reusableBackdropCanvas = document.createElement("canvas");
  }
  if (reusableBackdropCanvas.width !== w || reusableBackdropCanvas.height !== h) {
    reusableBackdropCanvas.width = w;
    reusableBackdropCanvas.height = h;
    cachedBackdropKey = "";
    cachedBlurKey = "";
  }
  return reusableBackdropCanvas;
}

function getReusableBlurCanvas(
  source: HTMLCanvasElement,
  w: number,
  h: number,
  blurPx: number,
  sourceKey: string,
): HTMLCanvasElement | null {
  if (blurPx <= 0) return null;
  if (!reusableBlurCanvas) {
    reusableBlurCanvas = document.createElement("canvas");
  }
  if (reusableBlurCanvas.width !== w || reusableBlurCanvas.height !== h) {
    reusableBlurCanvas.width = w;
    reusableBlurCanvas.height = h;
    cachedBlurKey = "";
  }
  const key = `${sourceKey}|blur:${blurPx}`;
  if (cachedBlurKey === key) return reusableBlurCanvas;
  const ctx = reusableBlurCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  try {
    ctx.filter = `blur(${blurPx}px) saturate(1.22)`;
  } catch {
    // unsupported
  }
  ctx.drawImage(source, 0, 0);
  ctx.restore();
  cachedBlurKey = key;
  return reusableBlurCanvas;
}

export function invalidateStudioBackdropCache(): void {
  cachedBackdropKey = "";
  cachedBlurKey = "";
}

function getGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(rand() * 255);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainCanvas = c;
  return c;
}

export function loadStudioImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === "undefined" || !url.trim()) {
      resolve(null);
      return;
    }
    const cached = imageCache.get(url);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      resolve(cached);
      return;
    }
    const img = new Image();
    const isLocal = url.startsWith("data:") || url.startsWith("blob:") || url.startsWith("/");
    if (!isLocal) img.crossOrigin = "anonymous";

    let settled = false;
    const done = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (value && (url.startsWith("/") || url.startsWith("data:"))) {
        imageCache.set(url, value);
      }
      resolve(value);
    };
    const timer = window.setTimeout(() => done(null), 5000);
    img.onload = () => done(img.naturalWidth > 0 ? img : null);
    img.onerror = () => done(null);
    img.src = url;
  });
}

function resolveFontFamily(controls: StudioControlsState): {
  family: string;
  quoteStyle: "normal" | "italic";
} {
  const found =
    STUDIO_FONT_LIST.find((f) => f.key === controls.fontPreset) ?? STUDIO_FONT_LIST[0]!;
  return { family: found.family, quoteStyle: found.quoteStyle ?? "normal" };
}

function resolveLogoHex(theme: StudioTheme, tone: SaySoLogoTone): string {
  if (tone !== "auto") return SAYSO_LOGO_COLORS[tone];
  return SAYSO_LOGO_COLORS[theme.defaultLogoTone];
}

function applyAlphaToColor(color: string, alphaMult: number): string {
  const clamped = Math.max(0.08, Math.min(1, alphaMult));
  if (clamped >= 0.999) return color;
  const rgbaMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (rgbaMatch) {
    const [, r, g, b, a = "1"] = rgbaMatch;
    return `rgba(${r},${g},${b},${(parseFloat(a) * clamped).toFixed(3)})`;
  }
  if (color.startsWith("#") && (color.length === 7 || color.length === 4)) {
    let hex = color.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${clamped.toFixed(3)})`;
  }
  return color;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  position: StudioControlsState["bgPosition"] = "center",
  zoom = 1,
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else if (imgRatio < targetRatio) {
    sh = img.naturalWidth / targetRatio;
    if (position === "top") sy = 0;
    else if (position === "bottom") sy = img.naturalHeight - sh;
    else sy = (img.naturalHeight - sh) / 2;
  }
  const safeZoom = Math.max(1, Math.min(1.5, zoom));
  if (safeZoom > 1.001) {
    const newSw = sw / safeZoom;
    const newSh = sh / safeZoom;
    sx += (sw - newSw) / 2;
    if (position === "top") sy += 0;
    else if (position === "bottom") sy += sh - newSh;
    else sy += (sh - newSh) / 2;
    sw = newSw;
    sh = newSh;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

const OVERLAY_TINT_RGB: Record<StudioControlsState["overlayTint"], string> = {
  black: "0,0,0",
  white: "255,255,255",
  warm: "58,28,12",
  cool: "12,24,52",
};

function resolveEffectiveTheme(
  base: StudioTheme,
  controls: StudioControlsState,
): StudioTheme {
  let effective: StudioTheme = base;
  if (controls.textTone === "light") {
    effective = {
      ...base,
      isDarkBackdrop: true,
      isDarkCard: true,
      cardFill: "rgba(12,12,16,0.48)",
      cardBorder: "rgba(255,255,255,0.28)",
      cardText: "#FFFFFF",
      cardMuted: "rgba(255,255,255,0.84)",
      openText: "#FFFFFF",
      openMuted: "rgba(255,255,255,0.86)",
      dividerColor: "rgba(255,255,255,0.34)",
      pillFill: "rgba(255,255,255,0.18)",
      pillText: "#FFFFFF",
      defaultLogoTone: "white",
      topScrim: "rgba(0,0,0,0.34)",
      bottomScrim: "rgba(0,0,0,0.42)",
    };
  } else if (controls.textTone === "dark") {
    effective = {
      ...base,
      isDarkBackdrop: false,
      isDarkCard: false,
      cardFill: "rgba(255,255,255,0.68)",
      cardBorder: "rgba(255,255,255,0.88)",
      cardText: "#111113",
      cardMuted: "rgba(17,17,19,0.72)",
      openText: "#111113",
      openMuted: "rgba(17,17,19,0.74)",
      dividerColor: "rgba(17,17,19,0.24)",
      pillFill: "rgba(17,17,19,0.1)",
      pillText: "#111113",
      defaultLogoTone: "black",
      topScrim: "rgba(255,255,255,0.18)",
      bottomScrim: "rgba(255,255,255,0.22)",
    };
  }

  if (controls.customTextColor) {
    const c = controls.customTextColor;
    effective = {
      ...effective,
      cardText: c,
      openText: c,
      cardMuted: applyAlphaToColor(c, 0.8),
      openMuted: applyAlphaToColor(c, 0.82),
      dividerColor: applyAlphaToColor(c, 0.32),
    };
  }
  return effective;
}

export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function truncateToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  let result = text;
  while (result.length > 0 && ctx.measureText(result + ellipsis).width > maxWidth) {
    result = result.slice(0, -1).trimEnd();
  }
  return result ? `${result}${ellipsis}` : ellipsis;
}

function fitQuoteLines(
  ctx: CanvasRenderingContext2D,
  quote: string,
  maxWidth: number,
  maxHeight: number,
  startFontSize: number,
  minFontSize: number,
  fontWeight: number,
  fontFamily: string,
  fontStyle: "normal" | "italic" = "normal",
  lineHeightMult = 1.24,
) {
  let fontSize = startFontSize;
  let lineHeight = Math.round(fontSize * lineHeightMult);
  let lines: string[] = [];

  while (fontSize >= minFontSize) {
    ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
    lineHeight = Math.round(fontSize * lineHeightMult);
    lines = wrapTextLines(ctx, quote, maxWidth);
    if (lines.length * lineHeight <= maxHeight) break;
    fontSize -= 3;
  }

  const finalSize = Math.max(fontSize, minFontSize);
  ctx.font = `${fontStyle} ${fontWeight} ${finalSize}px ${fontFamily}`;
  lineHeight = Math.round(finalSize * lineHeightMult);
  lines = wrapTextLines(ctx, quote, maxWidth);
  const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = truncateToWidth(ctx, `${kept[maxLines - 1] ?? ""}…`, maxWidth);
    lines = kept;
  }
  return { fontSize: finalSize, lineHeight, lines };
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: StudioTheme,
) {
  const pattern = theme.pattern ?? "none";
  if (pattern === "none") return;
  const color = theme.patternColor ?? "rgba(255,255,255,0.1)";

  ctx.save();
  if (pattern === "grid") {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    const step = 64;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (pattern === "dots") {
    ctx.fillStyle = color;
    const step = 52;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === "diagonal") {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const step = 44;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }
  } else if (pattern === "rings") {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (let r = 180; r < Math.max(w, h) * 0.95; r += 130) {
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === "stars") {
    ctx.fillStyle = color;
    let seed = 8842;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 40; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 2.5 + rand() * 5.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: StudioTheme,
  bgImage: HTMLImageElement | null,
  controls: StudioControlsState,
) {
  if (controls.customBgColor && !bgImage) {
    ctx.fillStyle = controls.customBgColor;
    ctx.fillRect(0, 0, w, h);
  } else {
    const baseGrad = ctx.createLinearGradient(0, 0, w * 0.15, h);
    for (const stop of theme.canvasBaseStops) {
      baseGrad.addColorStop(stop.offset, stop.color);
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);
  }

  if (bgImage) {
    ctx.save();
    if (controls.bgBlur > 0.5) {
      try {
        ctx.filter = `blur(${controls.bgBlur}px)`;
      } catch {
        // unsupported
      }
      // Slight overscan so blurred edges never show transparent gaps
      const padBlur = controls.bgBlur * 2.5;
      ctx.translate(-padBlur, -padBlur);
      drawCoverImage(
        ctx,
        bgImage,
        w + padBlur * 2,
        h + padBlur * 2,
        controls.bgPosition,
        controls.bgZoom,
      );
    } else {
      drawCoverImage(ctx, bgImage, w, h, controls.bgPosition, controls.bgZoom);
    }
    ctx.restore();
  } else if (!controls.customBgColor && theme.canvasBlobs) {
    const maxDim = Math.max(w, h);
    for (const blob of theme.canvasBlobs) {
      const g = ctx.createRadialGradient(
        blob.x * w,
        blob.y * h,
        0,
        blob.x * w,
        blob.y * h,
        blob.r * maxDim,
      );
      g.addColorStop(0, blob.color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // Subtle decorative pattern on non-photo backgrounds
  if (!bgImage) {
    drawPattern(ctx, w, h, theme);
  }

  // User-controlled tint overlay (black/white/warm/cool) for bulletproof legibility
  if (controls.overlayDarkness > 0.01) {
    const rgb = OVERLAY_TINT_RGB[controls.overlayTint] ?? "0,0,0";
    ctx.fillStyle = `rgba(${rgb},${Math.min(0.85, controls.overlayDarkness)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Top & bottom scrims
  const topH = Math.round(h * 0.28);
  const topScrim = ctx.createLinearGradient(0, 0, 0, topH);
  topScrim.addColorStop(0, theme.topScrim);
  topScrim.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, topH);

  const botH = Math.round(h * 0.3);
  const botScrim = ctx.createLinearGradient(0, h - botH, 0, h);
  botScrim.addColorStop(0, "rgba(0,0,0,0)");
  botScrim.addColorStop(1, theme.bottomScrim);
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, h - botH, w, botH);

  if (theme.centerScrim) {
    const cg = ctx.createRadialGradient(w / 2, h * 0.5, 40, w / 2, h * 0.5, w * 0.78);
    cg.addColorStop(0, theme.centerScrim);
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, w, h);
  }

  // Analog film grain
  const grain = controls.grainOverride ? controls.grainAmount : theme.grainOpacity;
  if (grain > 0.002) {
    const gc = getGrainCanvas();
    if (gc) {
      ctx.save();
      ctx.globalAlpha = grain;
      const p = ctx.createPattern(gc, "repeat");
      if (p) {
        ctx.fillStyle = p;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
  }
}

function drawMonogramMark(
  ctx: CanvasRenderingContext2D,
  shopName: string,
  accent: AccentTheme,
  x: number,
  y: number,
  size: number,
  surfaceBg?: string,
) {
  ctx.save();
  const sameAsSurface =
    surfaceBg && surfaceBg.toLowerCase() === accent.main.toLowerCase();
  ctx.fillStyle = sameAsSurface ? "rgba(255,255,255,0.22)" : accent.main;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, Math.round(size * 0.28));
  ctx.fill();
  ctx.strokeStyle = sameAsSurface ? "rgba(255,255,255,0.48)" : "rgba(255,255,255,0.24)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 ${Math.round(size * 0.46)}px Inter, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText((shopName.trim().charAt(0) || "S").toUpperCase(), x + size / 2, y + size / 2 + 2);
  ctx.restore();
}

export function drawLogoMark(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  shopName: string,
  accent: AccentTheme,
  x: number,
  y: number,
  size: number,
  surfaceBg?: string,
) {
  if (!img) {
    drawMonogramMark(ctx, shopName, accent, x, y, size, surfaceBg);
    return;
  }
  ctx.save();
  try {
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, Math.round(size * 0.28));
    ctx.clip();
    const imgRatio = img.naturalWidth / img.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgRatio > 1) {
      sw = img.naturalHeight;
      sx = (img.naturalWidth - sw) / 2;
    } else if (imgRatio < 1) {
      sh = img.naturalWidth;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x, y, size, size);
    ctx.drawImage(img, sx, sy, sw, sh, x, y, size, size);
  } catch {
    ctx.restore();
    drawMonogramMark(ctx, shopName, accent, x, y, size);
    return;
  }
  ctx.restore();
}

export function drawSaySoBrandMark(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  centerY: number,
  height: number,
  color: string,
  align: "left" | "center",
) {
  const iconScale = height / 186;
  const iconW = 208 * iconScale;
  const gap = Math.round(height * 0.24);
  const fontSize = Math.round(height * 0.88);
  const wordmark = "sayso";

  ctx.save();
  ctx.font = `800 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
  const textW = ctx.measureText(wordmark).width;
  const totalW = iconW + gap + textW;
  const startX = align === "center" ? anchorX - totalW / 2 : anchorX;
  const iconY = centerY - height / 2;

  ctx.save();
  ctx.translate(startX, iconY);
  ctx.scale(iconScale, iconScale);
  ctx.fillStyle = color;
  try {
    const paths = getLogoPaths();
    if (paths) {
      ctx.fill(paths.bubble, "evenodd");
      ctx.fill(paths.ray1);
      ctx.fill(paths.ray2);
      ctx.fill(paths.ray3);
    }
  } catch {
    ctx.beginPath();
    ctx.roundRect(12, 40, 140, 110, 32);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(wordmark, startX + iconW + gap, centerY + 1);
  ctx.restore();
}

/**
 * Renders just the backdrop (+ optional animation overlay) onto a canvas.
 * Used by LiquidGlassStage so the real WebGL @ybouane/liquidglass shader
 * refracts the exact active theme, custom photo, tint, blur, and animation.
 */
export function renderStoryBackdropOnly(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  input: StudioRenderInput,
  assets: StudioLoadedAssets,
  progress = 0,
): void {
  const controls: StudioControlsState = {
    ...DEFAULT_STUDIO_CONTROLS,
    ...input.controls,
  };
  const baseTheme = STUDIO_THEMES[input.themeKey] ?? STUDIO_THEMES.aurora;
  const theme = resolveEffectiveTheme(baseTheme, controls);
  const starColor = controls.starColorOverride ?? theme.starColor;

  const backdropCanvas = getReusableBackdropCanvas(w, h);
  const bctx = backdropCanvas.getContext("2d");
  const bgKey = [
    "only",
    w,
    h,
    input.themeKey,
    controls.customBgColor ?? "",
    controls.customBgImage ? controls.customBgImage.length : 0,
    assets.bgImage?.src ?? "",
    controls.bgBlur,
    controls.bgZoom,
    controls.bgPosition,
    controls.overlayTint,
    controls.overlayDarkness,
    controls.textTone,
    controls.grainOverride ? controls.grainAmount : theme.grainOpacity,
  ].join("|");

  if (bctx) {
    if (cachedBackdropKey !== bgKey) {
      bctx.clearRect(0, 0, w, h);
      drawBackdrop(bctx, w, h, theme, assets.bgImage, controls);
      cachedBackdropKey = bgKey;
    }
    ctx.drawImage(backdropCanvas, 0, 0);
  } else {
    drawBackdrop(ctx, w, h, theme, assets.bgImage, controls);
  }

  if (controls.animation !== "none") {
    drawAnimationOverlay(
      ctx,
      w,
      h,
      controls.animation,
      progress,
      controls.animationIntensity,
      starColor,
    );
  }
}

/**
 * Renders a complete story frame at normalized animation progress [0, 1).
 * Used identically for the live animated preview canvas and PNG/JPG/GIF exports.
 */
export function renderStoryFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  input: StudioRenderInput,
  assets: StudioLoadedAssets,
  progress = 0,
): void {
  const controls: StudioControlsState = {
    ...DEFAULT_STUDIO_CONTROLS,
    ...input.controls,
  };
  const baseTheme = STUDIO_THEMES[input.themeKey] ?? STUDIO_THEMES.aurora;
  const theme = resolveEffectiveTheme(baseTheme, controls);
  const layout: StudioLayout = input.layout ?? theme.defaultLayout;
  const { family: fontFamily, quoteStyle } = resolveFontFamily(controls);
  const starColor = controls.starColorOverride ?? theme.starColor;
  const logoHex = resolveLogoHex(theme, controls.logoTone);

  const tag = (controls.customTag.trim() || input.tag).trim();
  const rawQuote = (controls.customQuote.trim() || input.quote).trim();
  const author = (controls.customAuthor.trim() || input.author).trim();
  const stars = input.stars;
  const shopName = input.shopName;
  const ratio = input.ratio;
  const isCompact = ratio === "1:1";
  const fontScale = controls.fontScale;
  const isQuoted =
    rawQuote.startsWith("“") || rawQuote.startsWith('"') || rawQuote.startsWith("‘");
  const cleanBody = isQuoted ? rawQuote.replace(/^[“"‘]\s*/, "") : rawQuote;

  // 1. Backdrop (cached offscreen so 30/60fps animations NEVER re-blur or re-paint the backdrop!)
  const backdropCanvas = getReusableBackdropCanvas(w, h);
  const bctx = backdropCanvas.getContext("2d");
  const bgKey = [
    w,
    h,
    input.themeKey,
    controls.customBgColor ?? "",
    controls.customBgImage ? controls.customBgImage.length : 0,
    assets.bgImage?.src ?? "",
    controls.bgBlur,
    controls.bgZoom,
    controls.bgPosition,
    controls.overlayTint,
    controls.overlayDarkness,
    controls.textTone,
    controls.grainOverride ? controls.grainAmount : theme.grainOpacity,
  ].join("|");

  if (bctx) {
    if (cachedBackdropKey !== bgKey) {
      bctx.clearRect(0, 0, w, h);
      drawBackdrop(bctx, w, h, theme, assets.bgImage, controls);
      cachedBackdropKey = bgKey;
    }
    ctx.drawImage(backdropCanvas, 0, 0);
  } else {
    drawBackdrop(ctx, w, h, theme, assets.bgImage, controls);
  }

  // 2. Animation layer behind content:
  // In Liquid Glass (and atmospheric effects), always draw particles BEHIND the card so text stays
  // razor-sharp and the glass card genuinely softens/refracts the snow, petals, or bokeh underneath!
  const backEffects = new Set(["aurora-drift", "diya-glow", "lanterns"]);
  const drawAnimBehindCard =
    controls.animation !== "none" &&
    (layout === "liquid-glass" ||
      layout === "glass" ||
      layout === "split" ||
      backEffects.has(controls.animation));
  if (drawAnimBehindCard) {
    drawAnimationOverlay(
      ctx,
      w,
      h,
      controls.animation,
      progress,
      controls.animationIntensity,
      starColor,
    );
  }

  const basePad = (isCompact ? 72 : 84) * controls.paddingScale;
  const pad = Math.round(Math.max(48, Math.min(120, basePad)));
  const topSafeY = ratio === "9:16" ? 196 : ratio === "4:5" ? 120 : pad;
  const footerCenterY = layout === "frame" ? h - pad - 22 : h - pad - 18;
  const footerTop = footerCenterY - 82;
  const zoneH = Math.max(300, footerTop - topSafeY);

  // Inner hairline border for Frame layout
  if (layout === "frame") {
    ctx.save();
    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(44, 44, w - 88, h - 88, Math.max(12, controls.cardRadius * 0.85));
    ctx.stroke();
    ctx.restore();
  }

  const drawShopHeader = (
    x: number,
    y: number,
    maxW: number,
    ink: string,
    pillFill: string,
    pillText: string,
    centered = false,
  ): number => {
    if (!controls.showShopRow && !controls.showTag) return 0;
    const markSize = isCompact ? 54 : 62;
    const pillH = isCompact ? 44 : 48;
    ctx.save();
    ctx.font = `600 ${isCompact ? 22 : 24}px Inter, -apple-system, sans-serif`;
    const pillW = controls.showTag ? Math.min(ctx.measureText(tag).width + 44, maxW * 0.44) : 0;

    if (centered) {
      let curY = y;
      if (controls.showShopRow) {
        ctx.font = `700 ${isCompact ? 30 : 32}px Inter, -apple-system, sans-serif`;
        const name = truncateToWidth(ctx, shopName, Math.max(120, maxW - markSize - 24));
        const nw = ctx.measureText(name).width;
        const rw = markSize + 16 + nw;
        const rx = x + (maxW - rw) / 2;
        drawLogoMark(ctx, assets.logoImage, shopName, input.accent, rx, curY, markSize);
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = ink;
        ctx.fillText(name, rx + markSize + 16, curY + markSize / 2 + 1);
        curY += markSize + 16;
      }
      if (controls.showTag) {
        const px = x + (maxW - pillW) / 2;
        ctx.fillStyle = pillFill;
        ctx.beginPath();
        ctx.roundRect(px, curY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.font = `600 ${isCompact ? 22 : 24}px Inter, -apple-system, sans-serif`;
        ctx.fillStyle = pillText;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(truncateToWidth(ctx, tag, pillW - 28), px + pillW / 2, curY + pillH / 2 + 1);
        curY += pillH;
      }
      ctx.restore();
      return curY - y;
    }

    if (controls.showShopRow) {
      drawLogoMark(ctx, assets.logoImage, shopName, input.accent, x, y, markSize);
    }
    if (controls.showTag) {
      const px = x + maxW - pillW;
      const py = y + (markSize - pillH) / 2;
      ctx.fillStyle = pillFill;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.font = `600 ${isCompact ? 22 : 24}px Inter, -apple-system, sans-serif`;
      ctx.fillStyle = pillText;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(truncateToWidth(ctx, tag, pillW - 28), px + pillW / 2, py + pillH / 2 + 1);
    }
    if (controls.showShopRow) {
      const nx = x + markSize + 18;
      const nmw = Math.max(100, (controls.showTag ? x + maxW - pillW - 18 : x + maxW) - nx);
      ctx.fillStyle = ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${isCompact ? 30 : 32}px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, shopName, nmw), nx, y + markSize / 2 + 1);
    }
    ctx.restore();
    return markSize;
  };

  const formatAuthor = () => {
    if (!controls.showVerifiedLine) return author;
    return author.includes("Google") ? author : `${author}  ·  Google Review`;
  };

  // ── 3. Layout Renderers ───────────────────────────────────────────────────
  if (layout === "glass" || layout === "liquid-glass") {
    const isLiquid = layout === "liquid-glass";
    const cardPadX = isCompact ? 50 : 60;
    const cardPadY = isCompact ? 48 : 62;
    const cardW = w - pad * 2;
    const innerW = cardW - cardPadX * 2;
    const radius = controls.cardRadius;

    const headerH = controls.showShopRow || controls.showTag ? (isCompact ? 54 : 62) + 32 : 0;
    const starsH = controls.showStars ? (isCompact ? 44 : 50) + 30 : 0;
    const authorH = controls.showAuthor ? (isCompact ? 28 : 32) + 34 : 0;
    const maxQuoteH = Math.max(140, zoneH - cardPadY * 2 - headerH - starsH - authorH);
    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      rawQuote,
      innerW,
      maxQuoteH,
      Math.round((isCompact ? 50 : ratio === "4:5" ? 56 : 64) * fontScale),
      28,
      700,
      fontFamily,
      quoteStyle,
      1.26,
    );

    const contentH = headerH + starsH + lines.length * lineHeight + authorH;
    const cardH = Math.min(zoneH, Math.max(400, contentH + cardPadY * 2));
    const cardX = pad;
    const cardY = topSafeY + (zoneH - cardH) * 0.48;

    // Elevation shadow
    ctx.save();
    ctx.shadowColor = theme.isDarkBackdrop ? "rgba(0,0,0,0.42)" : "rgba(17,17,19,0.18)";
    ctx.shadowBlur = 72;
    ctx.shadowOffsetY = 26;
    ctx.fillStyle = "rgba(0,0,0,0.01)";
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, radius);
    ctx.fill();
    ctx.restore();

    // Frosted glass refraction (uses cached blurred backdrop — zero per-frame blur!)
    const effectiveBlur = isLiquid
      ? Math.round((controls.liquidGlass?.blurAmount ?? 0.04) * 58)
      : controls.cardBlur;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, radius);
    ctx.clip();
    if (bctx && effectiveBlur > 0) {
      const blurred = getReusableBlurCanvas(backdropCanvas, w, h, effectiveBlur, bgKey);
      if (blurred) {
        ctx.drawImage(blurred, 0, 0);
      } else {
        ctx.drawImage(backdropCanvas, 0, 0);
      }
    }
    const effectiveCardFill = isLiquid
      ? applyAlphaToColor(
          theme.isDarkCard ? "rgba(18,18,22,0.34)" : "rgba(255,255,255,0.28)",
          controls.cardOpacity,
        )
      : applyAlphaToColor(theme.cardFill, controls.cardOpacity);
    ctx.fillStyle = effectiveCardFill;
    ctx.fillRect(cardX, cardY, cardW, cardH);

    // Top specular highlight
    const sheen = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH * 0.42);
    sheen.addColorStop(
      0,
      theme.isDarkCard
        ? isLiquid
          ? "rgba(255,255,255,0.18)"
          : "rgba(255,255,255,0.13)"
        : "rgba(255,255,255,0.38)",
    );
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(cardX, cardY, cardW, cardH * 0.42);
    ctx.restore();

    ctx.save();
    if (isLiquid) {
      // Crisp refractive glass bevel matching live WebGL preview (no cheap pink/blue outline!)
      const edgeGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
      edgeGrad.addColorStop(0, "rgba(255,255,255,0.68)");
      edgeGrad.addColorStop(0.5, "rgba(255,255,255,0.24)");
      edgeGrad.addColorStop(1, "rgba(255,255,255,0.42)");
      ctx.strokeStyle = edgeGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, radius);
      ctx.stroke();

      // Subtle inner inset highlight line
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cardX + 3, cardY + 3, cardW - 6, cardH - 6, Math.max(8, radius - 3));
      ctx.stroke();
    } else {
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, radius);
      ctx.stroke();
    }
    ctx.restore();

    let cy = cardY + (cardH - contentH) / 2;
    const isCenter = controls.textAlign === "center";
    const textX = isCenter ? cardX + cardW / 2 : cardX + cardPadX;

    if (controls.showShopRow || controls.showTag) {
      const hUsed = drawShopHeader(
        cardX + cardPadX,
        cy,
        innerW,
        theme.cardText,
        theme.isDarkCard ? "rgba(255,255,255,0.16)" : "rgba(17,17,19,0.08)",
        theme.isDarkCard ? "#FFFFFF" : theme.cardText,
        false,
      );
      cy += hUsed + 16;
      ctx.strokeStyle = theme.isDarkCard ? "rgba(255,255,255,0.18)" : "rgba(17,17,19,0.12)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cardX + cardPadX, cy);
      ctx.lineTo(cardX + cardPadX + innerW, cy);
      ctx.stroke();
      cy += 24;
    }

    ctx.save();
    ctx.textAlign = isCenter ? "center" : "left";
    ctx.textBaseline = "top";
    if (controls.showStars) {
      ctx.fillStyle = starColor;
      ctx.font = `700 ${isCompact ? 44 : 50}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, textX, cy);
      cy += (isCompact ? 44 : 50) + 30;
    }
    ctx.fillStyle = theme.cardText;
    ctx.font = `${quoteStyle} 700 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, textX, cy);
      cy += lineHeight;
    }
    if (controls.showAuthor) {
      ctx.fillStyle = theme.cardMuted;
      ctx.font = `500 ${isCompact ? 28 : 32}px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, formatAuthor(), innerW), textX, cy + 28);
    }
    ctx.restore();
  } else if (layout === "editorial") {
    const innerW = w - pad * 2;
    const isCenter = controls.textAlign === "center";
    const textX = isCenter ? w / 2 : pad;
    const headerH = controls.showShopRow || controls.showTag ? (isCompact ? 54 : 62) + 48 : 0;
    const glyphH = isQuoted ? (isCompact ? 62 : 84) : 0;
    const starsH = controls.showStars ? (isCompact ? 48 : 56) + 36 : 0;
    const authorH = controls.showAuthor ? (isCompact ? 32 : 36) + 36 : 0;

    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      isQuoted ? cleanBody : rawQuote,
      innerW,
      Math.max(160, zoneH - headerH - glyphH - starsH - authorH - 60),
      Math.round((isCompact ? 60 : ratio === "4:5" ? 68 : 78) * fontScale),
      32,
      700,
      fontFamily,
      quoteStyle,
      1.18,
    );

    const blockH = headerH + glyphH + lines.length * lineHeight + starsH + 40 + authorH;
    let cy = topSafeY + Math.max(0, (zoneH - blockH) * 0.48);

    if (controls.showShopRow || controls.showTag) {
      cy +=
        drawShopHeader(
          pad,
          cy,
          innerW,
          theme.openText,
          theme.pillFill,
          theme.pillText,
          isCenter,
        ) + 48;
    }

    ctx.save();
    ctx.textAlign = isCenter ? "center" : "left";
    ctx.textBaseline = "top";
    if (isQuoted) {
      ctx.fillStyle = starColor;
      ctx.globalAlpha = 0.62;
      ctx.font = `800 ${isCompact ? 132 : 164}px Georgia, serif`;
      ctx.fillText("“", isCenter ? textX : pad - 6, cy - 36);
      ctx.globalAlpha = 1;
      cy += glyphH;
    } else if (controls.showStars) {
      ctx.fillStyle = starColor;
      ctx.font = `800 ${isCompact ? 62 : 76}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, textX, cy);
      cy += (isCompact ? 62 : 76) + 28;
    }

    ctx.fillStyle = theme.openText;
    ctx.font = `${quoteStyle} 700 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, textX, cy);
      cy += lineHeight;
    }

    if (isQuoted && controls.showStars) {
      cy += 38;
      ctx.fillStyle = starColor;
      ctx.font = `700 ${isCompact ? 48 : 56}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, textX, cy);
      cy += (isCompact ? 48 : 56) + 24;
    } else {
      cy += 36;
    }

    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pad, cy);
    ctx.lineTo(w - pad, cy);
    ctx.stroke();
    cy += 28;

    if (controls.showAuthor) {
      ctx.fillStyle = theme.openMuted;
      ctx.font = `600 ${isCompact ? 32 : 36}px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, formatAuthor(), innerW), textX, cy);
    }
    ctx.restore();
  } else if (layout === "frame") {
    const innerW = w - pad * 2 - 40;
    const cx = w / 2;
    const headerH = controls.showShopRow || controls.showTag ? 132 : 0;
    const starsH = controls.showStars ? (isCompact ? 48 : 58) + 42 : 0;
    const authorH = controls.showAuthor ? (isCompact ? 32 : 36) + 46 : 0;

    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      rawQuote,
      innerW,
      Math.max(160, zoneH - headerH - starsH - authorH - 60),
      Math.round((isCompact ? 54 : ratio === "4:5" ? 62 : 72) * fontScale),
      30,
      700,
      fontFamily,
      quoteStyle,
      1.24,
    );

    const blockH = headerH + starsH + lines.length * lineHeight + 52 + authorH;
    let cy = topSafeY + Math.max(0, (zoneH - blockH) * 0.48);

    if (controls.showShopRow || controls.showTag) {
      cy +=
        drawShopHeader(
          pad + 20,
          cy,
          innerW,
          theme.openText,
          theme.pillFill,
          theme.pillText,
          true,
        ) + 40;
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    if (controls.showStars) {
      ctx.fillStyle = starColor;
      ctx.font = `700 ${isCompact ? 48 : 58}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, cx, cy);
      cy += (isCompact ? 48 : 58) + 40;
    }
    ctx.fillStyle = theme.openText;
    ctx.font = `${quoteStyle} 700 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, cx, cy);
      cy += lineHeight;
    }
    cy += 42;
    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 72, cy);
    ctx.lineTo(cx + 72, cy);
    ctx.stroke();
    cy += 32;
    if (controls.showAuthor) {
      ctx.fillStyle = theme.openMuted;
      ctx.font = `600 ${isCompact ? 32 : 36}px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, formatAuthor(), innerW), cx, cy);
    }
    ctx.restore();
  } else if (layout === "polaroid") {
    // Tactile instant-film Polaroid print with translucent masking tape & tilt
    const cardW = Math.min(w - pad * 2, isCompact ? 760 : 860);
    const framePad = 42;
    const bottomChin = isCompact ? 132 : 168;
    const innerW = cardW - framePad * 2 - 48;

    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      rawQuote,
      innerW,
      isCompact ? 320 : 540,
      Math.round((isCompact ? 44 : 54) * fontScale),
      26,
      700,
      fontFamily,
      quoteStyle,
      1.26,
    );

    const photoH = Math.max(
      isCompact ? 340 : 480,
      lines.length * lineHeight + (controls.showStars ? 110 : 40) + 120,
    );
    const cardH = Math.min(zoneH - 20, framePad + photoH + bottomChin);
    const cx = w / 2;
    const cyCenter = topSafeY + zoneH * 0.48;

    ctx.save();
    ctx.translate(cx, cyCenter);
    ctx.rotate((controls.polaroidTilt * Math.PI) / 180);

    // Shadow
    ctx.shadowColor = "rgba(0,0,0,0.34)";
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 24;
    ctx.fillStyle = "#FAF8F5";
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Inner photo well
    const wellX = -cardW / 2 + framePad;
    const wellY = -cardH / 2 + framePad;
    const wellW = cardW - framePad * 2;
    const wellH = cardH - framePad - bottomChin;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(wellX, wellY, wellW, wellH, 8);
    ctx.clip();
    if (assets.bgImage) {
      drawCoverImage(ctx, assets.bgImage, w, h);
      ctx.fillStyle = "rgba(12,12,16,0.38)";
      ctx.fillRect(wellX, wellY, wellW, wellH);
    } else {
      const wg = ctx.createLinearGradient(wellX, wellY, wellX + wellW, wellY + wellH);
      for (const s of theme.canvasBaseStops) wg.addColorStop(s.offset, s.color);
      ctx.fillStyle = wg;
      ctx.fillRect(wellX, wellY, wellW, wellH);
    }
    ctx.fillStyle = theme.isDarkBackdrop ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.22)";
    ctx.fillRect(wellX, wellY, wellW, wellH);

    // Stars & quote inside the print
    const printInk = theme.isDarkBackdrop ? "#FFFFFF" : "#111113";
    let ty = wellY + (wellH - ((controls.showStars ? 74 : 0) + lines.length * lineHeight)) / 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    if (controls.showStars) {
      ctx.fillStyle = starColor;
      ctx.font = `700 44px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, 0, ty);
      ty += 74;
    }
    ctx.fillStyle = printInk;
    ctx.font = `${quoteStyle} 700 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, 0, ty);
      ty += lineHeight;
    }
    ctx.restore();

    // Translucent masking tape at top
    ctx.save();
    ctx.rotate(0.035);
    ctx.fillStyle = "rgba(255,248,220,0.68)";
    ctx.fillRect(-100, -cardH / 2 - 26, 200, 52);
    ctx.restore();

    // Bottom Polaroid caption chin
    const chinY = -cardH / 2 + framePad + wellH;
    ctx.fillStyle = "#18181B";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${isCompact ? 28 : 34}px "Playfair Display", Georgia, serif`;
    if (controls.showAuthor) {
      ctx.fillText(
        truncateToWidth(ctx, author.replace(/^—\s*/, ""), wellW * 0.62),
        wellX + 6,
        chinY + bottomChin * 0.44,
      );
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#71717A";
    ctx.font = `600 ${isCompact ? 22 : 24}px "JetBrains Mono", ui-monospace, monospace`;
    if (controls.showTag) {
      ctx.fillText(tag.toUpperCase(), wellX + wellW - 6, chinY + bottomChin * 0.44);
    }
    if (controls.showShopRow) {
      ctx.textAlign = "left";
      ctx.font = `500 ${isCompact ? 22 : 24}px Inter, -apple-system, sans-serif`;
      ctx.fillText(
        truncateToWidth(ctx, shopName, wellW),
        wellX + 6,
        chinY + bottomChin * 0.72,
      );
    }

    ctx.restore();
  } else if (layout === "ticket") {
    // Vintage perforated admission ticket / receipt stub
    const cardW = w - pad * 2;
    const cardPadX = isCompact ? 54 : 66;
    const innerW = cardW - cardPadX * 2;

    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      rawQuote,
      innerW,
      isCompact ? 340 : 540,
      Math.round((isCompact ? 46 : 56) * fontScale),
      26,
      700,
      fontFamily,
      quoteStyle,
      1.26,
    );

    const topSectionH = 148;
    const midSectionH =
      (controls.showStars ? 78 : 0) + lines.length * lineHeight + (controls.showAuthor ? 78 : 30) + 72;
    const botSectionH = 112;
    const cardH = Math.min(zoneH, topSectionH + midSectionH + botSectionH);
    const cardX = pad;
    const cardY = topSafeY + (zoneH - cardH) * 0.48;
    const notchY = cardY + topSectionH;
    const notchR = 28;
    const paperColor = theme.isDarkCard
      ? applyAlphaToColor(theme.cardFill, Math.max(0.75, controls.cardOpacity))
      : applyAlphaToColor("#FFFDF9", Math.max(0.85, controls.cardOpacity));
    const ink = theme.isDarkCard ? theme.cardText : "#18181B";
    const muted = theme.isDarkCard ? theme.cardMuted : "#52525B";

    // Ticket body path with side semicircular notches
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.32)";
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = paperColor;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 24);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = theme.isDarkCard ? theme.cardBorder : "rgba(24,24,27,0.18)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 24);
    ctx.stroke();

    // Notch cutouts
    ctx.fillStyle = theme.canvasBaseStops[0]?.color ?? "#111113";
    ctx.beginPath();
    ctx.arc(cardX, notchY, notchR, 0, Math.PI * 2);
    ctx.arc(cardX + cardW, notchY, notchR, 0, Math.PI * 2);
    ctx.fill();

    // Perforated dashed tear line
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = theme.isDarkCard ? "rgba(255,255,255,0.28)" : "rgba(24,24,27,0.24)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cardX + notchR + 12, notchY);
    ctx.lineTo(cardX + cardW - notchR - 12, notchY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top metadata header
    ctx.fillStyle = ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${isCompact ? 26 : 30}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText(truncateToWidth(ctx, shopName.toUpperCase(), innerW * 0.65), cardX + cardPadX, cardY + 74);
    if (controls.showTag) {
      ctx.textAlign = "right";
      ctx.fillStyle = starColor;
      ctx.font = `700 ${isCompact ? 22 : 24}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(tag.toUpperCase(), cardX + cardW - cardPadX, cardY + 74);
    }

    // Center quote section
    let cy = notchY + 52;
    ctx.textAlign = controls.textAlign === "center" ? "center" : "left";
    ctx.textBaseline = "top";
    const tx = controls.textAlign === "center" ? cardX + cardW / 2 : cardX + cardPadX;
    if (controls.showStars) {
      ctx.fillStyle = starColor;
      ctx.font = `700 ${isCompact ? 42 : 48}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, tx, cy);
      cy += 72;
    }
    ctx.fillStyle = ink;
    ctx.font = `${quoteStyle} 700 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, tx, cy);
      cy += lineHeight;
    }
    if (controls.showAuthor) {
      ctx.fillStyle = muted;
      ctx.font = `600 26px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(truncateToWidth(ctx, formatAuthor(), innerW), tx, cy + 32);
    }

    // Bottom barcode stub
    const barY = cardY + cardH - botSectionH + 22;
    ctx.strokeStyle = theme.isDarkCard ? "rgba(255,255,255,0.18)" : "rgba(24,24,27,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + cardPadX, barY - 14);
    ctx.lineTo(cardX + cardW - cardPadX, barY - 14);
    ctx.stroke();

    ctx.fillStyle = ink;
    let bx = cardX + cardPadX;
    const endBx = cardX + cardW - cardPadX - 180;
    let seed = 77;
    while (bx < endBx) {
      seed = (seed * 16807) % 2147483647;
      const bw = 2 + (seed % 7);
      const gap = 3 + ((seed >> 3) % 6);
      ctx.fillRect(bx, barY + 6, bw, 44);
      bx += bw + gap;
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = muted;
    ctx.font = `700 22px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText("VERIFIED ★", cardX + cardW - cardPadX, barY + 28);
    ctx.restore();
  } else if (layout === "split") {
    // Dramatic two-zone poster: bold colored header band + crisp white/tinted quote body
    const cardW = w - pad * 2;
    const cardPadX = isCompact ? 50 : 62;
    const innerW = cardW - cardPadX * 2;
    const bandColor = theme.splitTopColor ?? input.accent.main;
    const bandInk = theme.splitTopText ?? "#FFFFFF";
    const bodyBg = theme.isDarkCard ? "#141418" : "#FFFFFF";
    const bodyInk = theme.isDarkCard ? "#FFFFFF" : "#111113";
    const bodyMuted = theme.isDarkCard ? "rgba(255,255,255,0.75)" : "#52525B";
    const topBandH = isCompact ? 200 : 250;

    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      rawQuote,
      innerW,
      Math.max(160, zoneH - topBandH - 210),
      Math.round((isCompact ? 48 : 58) * fontScale),
      28,
      700,
      fontFamily,
      quoteStyle,
      1.26,
    );

    const bodyH = lines.length * lineHeight + (controls.showAuthor ? 90 : 30) + 110;
    const cardH = Math.min(zoneH, topBandH + bodyH);
    const cardX = pad;
    const cardY = topSafeY + (zoneH - cardH) * 0.48;
    const radius = controls.cardRadius;

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.32)";
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 22;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, radius);
    ctx.fillStyle = bodyBg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, radius);
    ctx.clip();

    // Top band
    ctx.fillStyle = bandColor;
    ctx.fillRect(cardX, cardY, cardW, topBandH);

    // Big rating / stars in top band
    ctx.fillStyle = bandInk;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if (controls.showShopRow) {
      drawLogoMark(
        ctx,
        assets.logoImage,
        shopName,
        input.accent,
        cardX + cardPadX,
        cardY + 40,
        56,
        bandColor,
      );
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = bandInk;
      ctx.font = `700 30px Inter, -apple-system, sans-serif`;
      ctx.fillText(
        truncateToWidth(ctx, shopName, innerW - 220),
        cardX + cardPadX + 74,
        cardY + 68,
      );
    }
    if (controls.showTag) {
      ctx.textAlign = "right";
      ctx.font = `700 22px Inter, -apple-system, sans-serif`;
      ctx.globalAlpha = 0.88;
      ctx.fillText(tag.toUpperCase(), cardX + cardW - cardPadX, cardY + 68);
      ctx.globalAlpha = 1;
    }
    if (controls.showStars) {
      ctx.textAlign = "left";
      ctx.font = `800 ${isCompact ? 54 : 68}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, cardX + cardPadX, cardY + topBandH - 58);
    }

    // Bottom body
    let cy = cardY + topBandH + (cardH - topBandH - (lines.length * lineHeight + (controls.showAuthor ? 70 : 0))) / 2;
    ctx.fillStyle = bodyInk;
    ctx.textAlign = controls.textAlign === "center" ? "center" : "left";
    ctx.textBaseline = "top";
    const tx = controls.textAlign === "center" ? cardX + cardW / 2 : cardX + cardPadX;
    ctx.font = `${quoteStyle} 700 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, tx, cy);
      cy += lineHeight;
    }
    if (controls.showAuthor) {
      ctx.fillStyle = bodyMuted;
      ctx.font = `600 30px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, formatAuthor(), innerW), tx, cy + 36);
    }
    ctx.restore();
  } else if (layout === "chat") {
    // Modern DM / messaging bubble card with floating reaction pill
    const cardW = w - pad * 2;
    const cardPadX = isCompact ? 52 : 64;
    const innerW = cardW - cardPadX * 2;

    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      rawQuote,
      innerW,
      isCompact ? 340 : 540,
      Math.round((isCompact ? 46 : 56) * fontScale),
      26,
      600,
      fontFamily,
      quoteStyle,
      1.3,
    );

    const bubbleH =
      (controls.showStars ? 68 : 0) + lines.length * lineHeight + 112;
    const totalH = (controls.showShopRow ? 92 : 0) + bubbleH + 80;
    let cy = topSafeY + (zoneH - totalH) * 0.48;

    if (controls.showShopRow) {
      drawShopHeader(
        pad,
        cy,
        cardW,
        theme.openText,
        theme.pillFill,
        theme.pillText,
        false,
      );
      cy += 92;
    }

    const bubbleFill = theme.isDarkCard
      ? applyAlphaToColor("#1C1C22", Math.max(0.8, controls.cardOpacity))
      : applyAlphaToColor("#FFFFFF", Math.max(0.88, controls.cardOpacity));
    const bubbleInk = theme.isDarkCard ? "#FFFFFF" : "#111113";
    const bubbleMuted = theme.isDarkCard ? "rgba(255,255,255,0.68)" : "#71717A";

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = bubbleFill;
    ctx.beginPath();
    ctx.roundRect(pad, cy, cardW, bubbleH, [44, 44, 44, 12]);
    ctx.fill();
    ctx.restore();

    let by = cy + 54;
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    if (controls.showStars) {
      ctx.fillStyle = starColor;
      ctx.font = `700 38px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, pad + cardPadX, by);
      by += 64;
    }
    ctx.fillStyle = bubbleInk;
    ctx.font = `${quoteStyle} 600 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, pad + cardPadX, by);
      by += lineHeight;
    }
    ctx.restore();

    // Floating reaction badge
    const pillW = 148;
    const pillH = 62;
    const rx = pad + cardW - pillW - 36;
    const ry = cy + bubbleH - 26;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = 20;
    ctx.fillStyle = theme.isDarkCard ? "#27272A" : "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(rx, ry, pillW, pillH, 31);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 30px Inter, -apple-system, sans-serif`;
    ctx.fillText("❤️  ★", rx + pillW / 2, ry + pillH / 2 + 2);
    ctx.restore();

    if (controls.showAuthor) {
      ctx.save();
      ctx.fillStyle = theme.openMuted;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = `600 28px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, formatAuthor(), cardW - 220), pad + 12, cy + bubbleH + 34);
      ctx.restore();
    }
    void bubbleMuted;
  } else {
    // Magazine cover layout: giant watermark number, eyebrow, serif/display quote & editorial rule
    const innerW = w - pad * 2;
    const cx = w / 2;

    // Giant decorative watermark quote mark / star in background
    ctx.save();
    ctx.fillStyle = starColor;
    ctx.globalAlpha = 0.14;
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.font = `800 ${isCompact ? 380 : 480}px "Playfair Display", Georgia, serif`;
    ctx.fillText("”", w - pad + 24, topSafeY + 20);
    ctx.restore();

    let cy = topSafeY + (isCompact ? 30 : 60);
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    // Top eyebrow rule
    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pad, cy);
    ctx.lineTo(w - pad, cy);
    ctx.stroke();
    cy += 24;

    if (controls.showTag) {
      ctx.fillStyle = starColor;
      ctx.font = `700 24px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(`ISSUE · ${tag.toUpperCase()}`, pad, cy);
    }
    if (controls.showStars) {
      ctx.textAlign = "right";
      ctx.fillStyle = starColor;
      ctx.font = `700 32px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, w - pad, cy - 4);
    }
    cy += 58;

    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      isQuoted ? cleanBody : rawQuote,
      innerW,
      Math.max(180, footerTop - cy - 180),
      Math.round((isCompact ? 62 : ratio === "4:5" ? 72 : 84) * fontScale),
      32,
      700,
      fontFamily,
      quoteStyle,
      1.15,
    );

    const textX = controls.textAlign === "center" ? cx : pad;
    ctx.textAlign = controls.textAlign === "center" ? "center" : "left";
    ctx.fillStyle = theme.openText;
    const availH = Math.max(200, footerTop - cy - 140);
    let qy = cy + Math.max(0, (availH - lines.length * lineHeight) * 0.42);
    ctx.font = `${quoteStyle} 700 ${fontSize}px ${fontFamily}`;
    for (const line of lines) {
      ctx.fillText(line, textX, qy);
      qy += lineHeight;
    }

    // Bottom author lockup
    const authY = footerTop - 94;
    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pad, authY);
    ctx.lineTo(w - pad, authY);
    ctx.stroke();

    if (controls.showAuthor) {
      ctx.textAlign = "left";
      ctx.fillStyle = theme.openText;
      ctx.font = `700 30px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, author.replace(/^—\s*/, ""), innerW * 0.55), pad, authY + 24);
    }
    if (controls.showShopRow) {
      ctx.textAlign = "right";
      ctx.fillStyle = theme.openMuted;
      ctx.font = `600 26px Inter, -apple-system, sans-serif`;
      ctx.fillText(truncateToWidth(ctx, shopName, innerW * 0.42), w - pad, authY + 26);
    }
    ctx.restore();
  }

  // 4. Foreground animation layer (only for open layouts like editorial/frame/magazine)
  if (controls.animation !== "none" && !drawAnimBehindCard) {
    drawAnimationOverlay(
      ctx,
      w,
      h,
      controls.animation,
      progress,
      controls.animationIntensity,
      starColor,
    );
  }

  // 5. Footer SaySo mark (wrapped in a glassy pill in Liquid Glass mode to match live preview!)
  const logoH = isCompact ? 48 : 60;
  if (controls.showSaySoBadge) {
    if (layout === "liquid-glass") {
      const pillW = isCompact ? 236 : 274;
      const pillH = isCompact ? 82 : 96;
      const px = w / 2 - pillW / 2;
      const py = footerCenterY - pillH / 2;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.28)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = theme.isDarkCard ? "rgba(18,18,22,0.42)" : "rgba(255,255,255,0.42)";
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.shadowColor = "transparent";
      const bgEdge = ctx.createLinearGradient(px, py, px, py + pillH);
      bgEdge.addColorStop(0, "rgba(255,255,255,0.62)");
      bgEdge.addColorStop(1, "rgba(255,255,255,0.2)");
      ctx.strokeStyle = bgEdge;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
      drawSaySoBrandMark(ctx, w / 2, footerCenterY, isCompact ? 42 : 50, logoHex, "center");
    } else if (layout === "editorial") {
      drawSaySoBrandMark(ctx, pad, footerCenterY, logoH, logoHex, "left");
      ctx.save();
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = theme.openMuted;
      ctx.font = `500 ${isCompact ? 24 : 28}px Inter, -apple-system, sans-serif`;
      ctx.fillText("Google Review", w - pad, footerCenterY + 1);
      ctx.restore();
    } else {
      drawSaySoBrandMark(ctx, w / 2, footerCenterY, logoH, logoHex, "center");
    }
  }
}

async function resolveAssets(input: StudioRenderInput): Promise<StudioLoadedAssets> {
  const theme = STUDIO_THEMES[input.themeKey] ?? STUDIO_THEMES.aurora;
  const bgUrl = input.controls?.customBgImage ?? theme.bgImage ?? null;
  const [logoImage, bgImage] = await Promise.all([
    input.logoUrl ? loadStudioImage(input.logoUrl) : Promise.resolve(null),
    bgUrl ? loadStudioImage(bgUrl) : Promise.resolve(null),
  ]);
  return { logoImage, bgImage };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob(resolve, mime, quality);
    } catch {
      resolve(null);
    }
  });
}

export type LiquidGlassFrameRenderer = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  input: StudioRenderInput,
  assets: StudioLoadedAssets,
  progress: number,
) => boolean;

let activeLiquidGlassExporter: LiquidGlassFrameRenderer | null = null;

/**
 * Registers the live WebGL Liquid Glass exporter (mounted inside LiquidGlassStage).
 * Keeps renderer.ts completely free of @ybouane/liquidglass bytes.
 */
export function registerLiquidGlassExporter(fn: LiquidGlassFrameRenderer | null): void {
  activeLiquidGlassExporter = fn;
}

export async function renderStudioImageBlob(input: StudioRenderInput): Promise<Blob | null> {
  const [w, h] = STUDIO_RATIO_DIMENSIONS[input.ratio];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const format = input.format ?? "png";
  const mime = format === "jpeg" ? "image/jpeg" : "image/png";
  const quality = format === "jpeg" ? 0.94 : undefined;
  const assets = await resolveAssets(input);

  const renderedWithWebGL =
    input.layout === "liquid-glass" &&
    activeLiquidGlassExporter !== null &&
    activeLiquidGlassExporter(ctx, w, h, input, assets, 0.25);

  if (!renderedWithWebGL) {
    renderStoryFrame(ctx, w, h, input, assets, 0.25);
  }

  let blob = await canvasToBlob(canvas, mime, quality);
  if (!blob && assets.logoImage) {
    const fallbackAssets = { logoImage: null, bgImage: assets.bgImage };
    const retriedWebGL =
      input.layout === "liquid-glass" &&
      activeLiquidGlassExporter !== null &&
      activeLiquidGlassExporter(ctx, w, h, input, fallbackAssets, 0.25);
    if (!retriedWebGL) {
      renderStoryFrame(ctx, w, h, input, fallbackAssets, 0.25);
    }
    blob = await canvasToBlob(canvas, mime, quality);
  }
  return blob;
}

const GIF_PRESETS: Record<
  GifQualityPreset,
  { width: number; frames: number; delayMs: number; maxColors: number }
> = {
  compact: { width: 420, frames: 18, delayMs: 90, maxColors: 128 },
  balanced: { width: 540, frames: 24, delayMs: 75, maxColors: 192 },
  crisp: { width: 720, frames: 28, delayMs: 70, maxColors: 256 },
};

/**
 * Dynamically imports `gifenc` ONLY when a user requests a GIF export,
 * so it adds zero bytes to the main site or even the initial Studio load.
 */
export async function renderStudioGifBlob(
  input: StudioRenderInput,
  onProgress?: (pct: number) => void,
): Promise<Blob | null> {
  const presetKey: GifQualityPreset = input.controls?.gifQuality ?? "balanced";
  const preset = GIF_PRESETS[presetKey];
  const [fullW, fullH] = STUDIO_RATIO_DIMENSIONS[input.ratio];
  const scale = preset.width / fullW;
  const gifW = Math.round(fullW * scale);
  const gifH = Math.round(fullH * scale);
  const speed = input.controls?.animationSpeed ?? 1;
  const adjustedDelay = Math.max(40, Math.round(preset.delayMs / speed));

  onProgress?.(0.05);

  const [{ GIFEncoder, quantize, applyPalette }, assets] = await Promise.all([
    import("gifenc"),
    resolveAssets(input),
  ]);

  // Render at full logical size onto hiResCanvas, downsample cleanly onto gifCanvas
  const hiCanvas = document.createElement("canvas");
  hiCanvas.width = fullW;
  hiCanvas.height = fullH;
  const hctx = hiCanvas.getContext("2d");

  const gifCanvas = document.createElement("canvas");
  gifCanvas.width = gifW;
  gifCanvas.height = gifH;
  const gctx = gifCanvas.getContext("2d", { willReadFrequently: true });
  if (!hctx || !gctx) return null;

  const encoder = GIFEncoder();
  let sharedPalette: number[][] | null = null;

  for (let i = 0; i < preset.frames; i++) {
    const progress = i / preset.frames;
    const useDirectWebGL =
      input.layout === "liquid-glass" &&
      activeLiquidGlassExporter !== null;

    if (useDirectWebGL) {
      gctx.clearRect(0, 0, gifW, gifH);
      const ok = activeLiquidGlassExporter!(gctx, gifW, gifH, input, assets, progress);
      if (!ok) {
        hctx.clearRect(0, 0, fullW, fullH);
        renderStoryFrame(hctx, fullW, fullH, input, assets, progress);
        gctx.clearRect(0, 0, gifW, gifH);
        gctx.drawImage(hiCanvas, 0, 0, gifW, gifH);
      }
    } else {
      hctx.clearRect(0, 0, fullW, fullH);
      renderStoryFrame(hctx, fullW, fullH, input, assets, progress);

      gctx.clearRect(0, 0, gifW, gifH);
      gctx.drawImage(hiCanvas, 0, 0, gifW, gifH);
    }

    const { data } = gctx.getImageData(0, 0, gifW, gifH);
    // Compute palette on frame 0 (and keep it for fast, flicker-free loops)
    if (!sharedPalette) {
      sharedPalette = quantize(data, preset.maxColors, { format: "rgb565" });
    }
    const index = applyPalette(data, sharedPalette, "rgb565");
    encoder.writeFrame(index, gifW, gifH, {
      palette: sharedPalette,
      delay: adjustedDelay,
      repeat: 0,
    });

    onProgress?.(0.1 + ((i + 1) / preset.frames) * 0.85);
    // Yield to UI thread so progress bar updates smoothly
    await new Promise((r) => window.setTimeout(r, 0));
  }

  encoder.finish();
  onProgress?.(1);
  const bytes = encoder.bytes();
  // Ensure strict ArrayBuffer backing for Blob typing in TS 5.8
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: "image/gif" });
}
