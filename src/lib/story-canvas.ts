import type { AccentTheme, StoryRatio } from "./sayso-data";
import {
  resolveLogoHex,
  SAYSO_LOGO_PATHS,
  STORY_THEMES,
  type SaySoLogoTone,
  type StoryLayout,
  type StoryTheme,
  type StoryThemeKey,
} from "./story-themes";

export interface StoryRenderOptions {
  shopName: string;
  ratio: StoryRatio;
  tag: string;
  stars: string;
  quote: string;
  author: string;
  dark: boolean;
  accent: AccentTheme;
  themeKey?: StoryThemeKey | undefined;
  layout?: StoryLayout | undefined;
  logoTone?: SaySoLogoTone | undefined;
  useAccentStars?: boolean | undefined;
  logoUrl?: string | null | undefined;
  format?: "png" | "jpeg" | undefined;
  showBadge?: boolean | undefined;
}

const RATIO_DIMENSIONS: Record<StoryRatio, [number, number]> = {
  "9:16": [1080, 1920],
  "4:5": [1080, 1350],
  "1:1": [1080, 1080],
};

let cachedGrainPatternCanvas: HTMLCanvasElement | null = null;
const imageCache = new Map<string, HTMLImageElement>();

function getGrainCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (cachedGrainPatternCanvas) return cachedGrainPatternCanvas;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  // Deterministic PRNG for consistent export grain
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
  cachedGrainPatternCanvas = c;
  return c;
}

function loadSafeImage(url: string): Promise<HTMLImageElement | null> {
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
    const isLocalUri = url.startsWith("data:") || url.startsWith("blob:") || url.startsWith("/");
    if (!isLocalUri) {
      img.crossOrigin = "anonymous";
    }

    let settled = false;
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (value && url.startsWith("/")) {
        imageCache.set(url, value);
      }
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), 5000);
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = url;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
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
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

function wrapTextLines(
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

function truncateToWidth(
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

function drawMonogramMark(
  ctx: CanvasRenderingContext2D,
  shopName: string,
  accent: AccentTheme,
  x: number,
  y: number,
  size: number,
) {
  ctx.fillStyle = accent.main;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, Math.round(size * 0.28));
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 ${Math.round(size * 0.46)}px Inter, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText((shopName.trim().charAt(0) || "S").toUpperCase(), x + size / 2, y + size / 2 + 2);
}

function drawLogoMark(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  shopName: string,
  accent: AccentTheme,
  x: number,
  y: number,
  size: number,
) {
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

function drawSaySoBrandMark(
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
    const bubblePath = new Path2D(SAYSO_LOGO_PATHS.bubble);
    ctx.fill(bubblePath, "evenodd");
    ctx.fill(new Path2D(SAYSO_LOGO_PATHS.ray1));
    ctx.fill(new Path2D(SAYSO_LOGO_PATHS.ray2));
    ctx.fill(new Path2D(SAYSO_LOGO_PATHS.ray3));
  } catch {
    // Minimal rounded fallback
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

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: StoryTheme,
  bgImage: HTMLImageElement | null,
) {
  // Base gradient (always drawn as clean backing)
  const baseGrad = ctx.createLinearGradient(0, 0, w * 0.15, h);
  for (const stop of theme.canvasBaseStops) {
    baseGrad.addColorStop(stop.offset, stop.color);
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Generated photographic/abstract background image
  if (bgImage) {
    ctx.save();
    drawCoverImage(ctx, bgImage, w, h);
    ctx.restore();
  } else if (theme.canvasBlobs) {
    // Soft radial mesh glows for gradient themes
    const maxDim = Math.max(w, h);
    for (const blob of theme.canvasBlobs) {
      const gx = blob.x * w;
      const gy = blob.y * h;
      const gr = blob.r * maxDim;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, blob.color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // Optional ribbed glass micro-lines
  if (theme.ribbed && !bgImage) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let x = 0; x < w; x += 14) {
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.restore();
  }

  // Subtle top & bottom scrims for crisp header/footer legibility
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

  // Optional center radial vignette scrim for high-contrast silk/photo textures
  if (theme.centerScrim) {
    const cg = ctx.createRadialGradient(w / 2, h * 0.5, 40, w / 2, h * 0.5, w * 0.78);
    cg.addColorStop(0, theme.centerScrim);
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle analog film grain
  if (theme.grainOpacity > 0) {
    const grain = getGrainCanvas();
    if (grain) {
      ctx.save();
      ctx.globalAlpha = theme.grainOpacity;
      const pattern = ctx.createPattern(grain, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
  }
}

function fitQuoteLines(
  ctx: CanvasRenderingContext2D,
  quote: string,
  maxWidth: number,
  maxHeight: number,
  startFontSize: number,
  minFontSize: number,
  lineHeightMult = 1.24,
) {
  let fontSize = startFontSize;
  let lineHeight = Math.round(fontSize * lineHeightMult);
  let lines: string[] = [];

  while (fontSize >= minFontSize) {
    ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
    lineHeight = Math.round(fontSize * lineHeightMult);
    lines = wrapTextLines(ctx, quote, maxWidth);
    if (lines.length * lineHeight <= maxHeight) {
      break;
    }
    fontSize -= 4;
  }

  const finalSize = Math.max(fontSize, minFontSize);
  ctx.font = `700 ${finalSize}px Inter, -apple-system, sans-serif`;
  lineHeight = Math.round(finalSize * lineHeightMult);
  lines = wrapTextLines(ctx, quote, maxWidth);
  const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    const lastIdx = kept.length - 1;
    kept[lastIdx] = truncateToWidth(ctx, `${kept[lastIdx] ?? ""}…`, maxWidth);
    lines = kept;
  }

  return { fontSize: finalSize, lineHeight, lines };
}

function drawStoryScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options: StoryRenderOptions,
  logoImage: HTMLImageElement | null,
  bgImage: HTMLImageElement | null,
) {
  const {
    shopName,
    ratio,
    tag,
    stars,
    quote,
    author,
    dark,
    accent,
    useAccentStars = false,
    showBadge = true,
  } = options;

  const fallbackThemeKey: StoryThemeKey = dark ? "obsidian-mono" : "paper-editorial";
  const theme = STORY_THEMES[options.themeKey ?? fallbackThemeKey] ?? STORY_THEMES.aurora;
  const layout: StoryLayout = options.layout ?? theme.defaultLayout;
  const logoHex = resolveLogoHex(theme, options.logoTone ?? "auto");
  const starColor = useAccentStars ? accent.main : theme.starColor;

  // 1. Backdrop (rendered offscreen first so glass cards can refract a real blurred slice)
  const backdropCanvas = document.createElement("canvas");
  backdropCanvas.width = w;
  backdropCanvas.height = h;
  const bctx = backdropCanvas.getContext("2d");
  if (bctx) {
    drawBackdrop(bctx, w, h, theme, bgImage);
    ctx.drawImage(backdropCanvas, 0, 0);
  } else {
    drawBackdrop(ctx, w, h, theme, bgImage);
  }

  // Detect true customer quote vs. stat/recap card (avoid fake quote marks on recaps!)
  const trimmedQuote = quote.trim();
  const isQuoted =
    trimmedQuote.startsWith("“") || trimmedQuote.startsWith('"') || trimmedQuote.startsWith("‘");
  const cleanQuoteBody = isQuoted
    ? trimmedQuote.replace(/^[“"‘]\s*/, "")
    : trimmedQuote;

  const pad = ratio === "1:1" ? 72 : 84;
  const isCompact = ratio === "1:1";

  // 2. Optional architectural inner hairline frame
  if (layout === "frame") {
    ctx.save();
    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(44, 44, w - 88, h - 88, 36);
    ctx.stroke();
    ctx.restore();
  }

  // Instagram Story top safe zone: keep the top area free of shop name / avatar
  // so it never collides with Instagram's @handle & progress bar UI.
  const topSafeY = ratio === "9:16" ? 196 : ratio === "4:5" ? 120 : pad;
  const footerCenterY = layout === "frame" ? h - pad - 24 : h - pad - 18;
  const footerTop = footerCenterY - 82;
  const zoneH = Math.max(300, footerTop - topSafeY);

  // Helper to draw the shop identity row right beside/above the review content
  const drawShopRow = (
    x: number,
    y: number,
    maxW: number,
    useCardInk: boolean,
    centered = false,
  ): number => {
    const markSize = isCompact ? 56 : 64;
    const textInk = useCardInk ? theme.cardText : theme.openText;
    const badgeFill = useCardInk
      ? theme.isDarkCard
        ? "rgba(255,255,255,0.16)"
        : "rgba(17,17,19,0.08)"
      : theme.pillFill;
    const badgeText = useCardInk
      ? theme.isDarkCard
        ? "#FFFFFF"
        : theme.cardText
      : theme.pillText;

    ctx.save();
    ctx.font = `600 ${isCompact ? 22 : 24}px Inter, -apple-system, sans-serif`;
    const pillW = Math.min(ctx.measureText(tag).width + 44, maxW * 0.44);
    const pillH = isCompact ? 46 : 50;
    const nameFont = `700 ${isCompact ? 30 : 32}px Inter, -apple-system, sans-serif`;

    if (centered) {
      ctx.font = nameFont;
      const clampedName = truncateToWidth(ctx, shopName, Math.max(120, maxW - markSize - 24));
      const nameW = ctx.measureText(clampedName).width;
      const rowW = markSize + 18 + nameW;
      const rowX = x + (maxW - rowW) / 2;

      if (logoImage) {
        drawLogoMark(ctx, logoImage, shopName, accent, rowX, y, markSize);
      } else if (theme.key === "obsidian-mono") {
        drawMonogramMark(
          ctx,
          shopName,
          { ...accent, main: "#27272A", depth: "#18181B" },
          rowX,
          y,
          markSize,
        );
      } else {
        drawMonogramMark(ctx, shopName, accent, rowX, y, markSize);
      }

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = textInk;
      ctx.fillText(clampedName, rowX + markSize + 18, y + markSize / 2 + 1);

      // Subtle centered tag pill directly below shop name
      const pillY = y + markSize + 18;
      const pillX = x + (maxW - pillW) / 2;
      ctx.fillStyle = badgeFill;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.font = `600 ${isCompact ? 22 : 24}px Inter, -apple-system, sans-serif`;
      ctx.fillStyle = badgeText;
      ctx.textAlign = "center";
      ctx.fillText(truncateToWidth(ctx, tag, pillW - 28), pillX + pillW / 2, pillY + pillH / 2 + 1);
      ctx.restore();
      return markSize + 18 + pillH;
    }

    if (logoImage) {
      drawLogoMark(ctx, logoImage, shopName, accent, x, y, markSize);
    } else if (theme.key === "obsidian-mono") {
      drawMonogramMark(
        ctx,
        shopName,
        { ...accent, main: "#27272A", depth: "#18181B" },
        x,
        y,
        markSize,
      );
    } else {
      drawMonogramMark(ctx, shopName, accent, x, y, markSize);
    }

    // Tag pill on right side of the review header row
    const pillX = x + maxW - pillW;
    const pillY = y + (markSize - pillH) / 2;
    ctx.fillStyle = badgeFill;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.font = `600 ${isCompact ? 22 : 24}px Inter, -apple-system, sans-serif`;
    ctx.fillStyle = badgeText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateToWidth(ctx, tag, pillW - 28), pillX + pillW / 2, pillY + pillH / 2 + 1);

    // Shop name
    const nameX = x + markSize + 18;
    const nameMaxW = Math.max(100, pillX - 18 - nameX);
    ctx.textAlign = "left";
    ctx.fillStyle = textInk;
    ctx.font = nameFont;
    ctx.fillText(truncateToWidth(ctx, shopName, nameMaxW), nameX, y + markSize / 2 + 1);
    ctx.restore();
    return markSize;
  };

  // 3. Layout-specific Center Composition (with shop name next to the review!)
  if (layout === "glass") {
    const cardPadX = isCompact ? 52 : 62;
    const cardPadY = isCompact ? 50 : 66;
    const cardW = w - pad * 2;
    const innerW = cardW - cardPadX * 2;

    const shopRowH = isCompact ? 56 : 64;
    const shopToDividerGap = isCompact ? 28 : 34;
    const dividerToStarsGap = isCompact ? 30 : 38;
    const quoteStart = isCompact ? 52 : ratio === "4:5" ? 58 : 66;
    const starsSize = isCompact ? 44 : 50;
    const starsToQuoteGap = isCompact ? 30 : 38;
    const quoteToAuthorGap = isCompact ? 36 : 44;
    const authorSize = isCompact ? 28 : 32;

    const chromeH =
      shopRowH + shopToDividerGap + 2 + dividerToStarsGap + starsSize + starsToQuoteGap + quoteToAuthorGap + authorSize;
    const maxQuoteH = Math.max(140, zoneH - cardPadY * 2 - chromeH);
    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      trimmedQuote,
      innerW,
      maxQuoteH,
      quoteStart,
      32,
      1.26,
    );

    const contentH = chromeH + lines.length * lineHeight;
    const cardH = Math.min(zoneH, Math.max(460, contentH + cardPadY * 2));
    const cardX = pad;
    const cardY = topSafeY + (zoneH - cardH) * 0.48;

    // Soft floating elevation shadow
    ctx.save();
    ctx.shadowColor = theme.isDarkBackdrop ? "rgba(0,0,0,0.42)" : "rgba(17,17,19,0.18)";
    ctx.shadowBlur = 72;
    ctx.shadowOffsetY = 28;
    ctx.fillStyle = "rgba(0,0,0,0.01)";
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 46);
    ctx.fill();
    ctx.restore();

    // Real frosted glass refraction: draw blurred backdrop clipped inside the card
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 46);
    ctx.clip();
    if (bctx) {
      ctx.save();
      try {
        ctx.filter = "blur(38px) saturate(1.22)";
      } catch {
        // Fallback silently on older browsers without canvas filter
      }
      ctx.drawImage(backdropCanvas, 0, 0);
      ctx.restore();
    }
    ctx.fillStyle = theme.cardFill;
    ctx.fillRect(cardX, cardY, cardW, cardH);

    // Subtle top specular highlight sheen
    const sheen = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH * 0.45);
    sheen.addColorStop(0, theme.isDarkCard ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.34)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(cardX, cardY, cardW, cardH * 0.45);
    ctx.restore();

    // Crisp luminous inner glass border
    ctx.save();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 46);
    ctx.stroke();
    ctx.restore();

    let cursorY = cardY + (cardH - contentH) / 2;

    // Shop identity row inside the card, directly above the review
    cursorY += drawShopRow(cardX + cardPadX, cursorY, innerW, true, false);
    cursorY += shopToDividerGap;

    // Hairline divider separating shop header from review content
    ctx.save();
    ctx.strokeStyle = theme.isDarkCard ? "rgba(255,255,255,0.18)" : "rgba(17,17,19,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + cardPadX, cursorY);
    ctx.lineTo(cardX + cardPadX + innerW, cursorY);
    ctx.stroke();
    ctx.restore();
    cursorY += 2 + dividerToStarsGap;

    // Stars
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = starColor;
    ctx.font = `700 ${starsSize}px Inter, -apple-system, sans-serif`;
    ctx.fillText(stars, cardX + cardPadX, cursorY);
    cursorY += starsSize + starsToQuoteGap;

    // Quote text
    ctx.fillStyle = theme.cardText;
    ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
    for (const line of lines) {
      ctx.fillText(line, cardX + cardPadX, cursorY);
      cursorY += lineHeight;
    }

    // Author + verified
    const authorLine = author.includes("Google") ? author : `${author}  ·  Google Review`;
    ctx.fillStyle = theme.cardMuted;
    ctx.font = `500 ${authorSize}px Inter, -apple-system, sans-serif`;
    ctx.fillText(
      truncateToWidth(ctx, authorLine, innerW),
      cardX + cardPadX,
      cursorY + quoteToAuthorGap - 10,
    );
    ctx.restore();
  } else if (layout === "editorial") {
    const innerW = w - pad * 2;
    const shopRowH = isCompact ? 56 : 64;
    const shopToContentGap = isCompact ? 42 : 58;
    const quoteStart = isCompact ? 62 : ratio === "4:5" ? 72 : 82;
    const quoteGlyphH = isQuoted ? (isCompact ? 68 : 94) : 0;
    const starsSize = isCompact ? 50 : 58;
    const authorSize = isCompact ? 32 : 36;

    const maxQuoteH = Math.max(
      160,
      zoneH - shopRowH - shopToContentGap - quoteGlyphH - starsSize - authorSize - 140,
    );
    const bodyText = isQuoted ? cleanQuoteBody : trimmedQuote;
    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      bodyText,
      innerW,
      maxQuoteH,
      quoteStart,
      36,
      1.18,
    );

    const blockH =
      shopRowH +
      shopToContentGap +
      (isQuoted
        ? quoteGlyphH + lines.length * lineHeight + 48 + starsSize
        : starsSize + 40 + lines.length * lineHeight) +
      44 +
      2 +
      34 +
      authorSize;
    let cursorY = topSafeY + Math.max(0, (zoneH - blockH) * 0.48);

    // Shop identity row anchored right above the editorial quote (well below IG @handle)
    cursorY += drawShopRow(pad, cursorY, innerW, false, false);
    cursorY += shopToContentGap;

    if (isQuoted) {
      // Oversized editorial quote mark ONLY on actual quotes (literal leading quote stripped!)
      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = starColor;
      ctx.globalAlpha = 0.62;
      ctx.font = `800 ${isCompact ? 136 : 168}px Georgia, serif`;
      ctx.fillText("“", pad - 8, cursorY - 38);
      ctx.restore();
      cursorY += quoteGlyphH;

      // Hero quote
      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = theme.openText;
      ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
      for (const line of lines) {
        ctx.fillText(line, pad, cursorY);
        cursorY += lineHeight;
      }

      // Stars below quote
      cursorY += 42;
      ctx.fillStyle = starColor;
      ctx.font = `700 ${starsSize}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, pad, cursorY);
      cursorY += starsSize + 36;
    } else {
      // Recap / milestone stat card: big rating badge ABOVE message, zero fake quote glyph!
      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = starColor;
      ctx.font = `800 ${isCompact ? 62 : 76}px Inter, -apple-system, sans-serif`;
      ctx.fillText(stars, pad, cursorY);
      cursorY += (isCompact ? 62 : 76) + 34;

      ctx.fillStyle = theme.openText;
      ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
      for (const line of lines) {
        ctx.fillText(line, pad, cursorY);
        cursorY += lineHeight;
      }
      cursorY += 44;
    }

    // Crisp hairline divider
    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pad, cursorY);
    ctx.lineTo(w - pad, cursorY);
    ctx.stroke();
    cursorY += 32;

    // Author
    ctx.fillStyle = theme.openMuted;
    ctx.font = `600 ${authorSize}px Inter, -apple-system, sans-serif`;
    ctx.fillText(truncateToWidth(ctx, author, innerW), pad, cursorY);
    ctx.restore();
  } else {
    // Frame layout: centered architectural poster with shop name grouped with review
    const innerW = w - pad * 2 - 40;
    const centerX = w / 2;
    const shopStackH = (isCompact ? 56 : 64) + 18 + (isCompact ? 46 : 50);
    const shopToStarsGap = isCompact ? 34 : 46;
    const starsSize = isCompact ? 48 : 58;
    const quoteStart = isCompact ? 56 : ratio === "4:5" ? 64 : 74;
    const authorSize = isCompact ? 32 : 36;

    const maxQuoteH = Math.max(
      160,
      zoneH - shopStackH - shopToStarsGap - starsSize - authorSize - 160,
    );
    const { fontSize, lineHeight, lines } = fitQuoteLines(
      ctx,
      trimmedQuote,
      innerW,
      maxQuoteH,
      quoteStart,
      34,
      1.24,
    );

    const blockH =
      shopStackH + shopToStarsGap + starsSize + 44 + lines.length * lineHeight + 52 + 3 + 36 + authorSize;
    let cursorY = topSafeY + Math.max(0, (zoneH - blockH) * 0.48);

    // Centered shop lockup + tag pill right above stars & quote
    cursorY += drawShopRow(pad + 20, cursorY, innerW, false, true);
    cursorY += shopToStarsGap;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    // Stars
    ctx.fillStyle = starColor;
    ctx.font = `700 ${starsSize}px Inter, -apple-system, sans-serif`;
    ctx.fillText(stars, centerX, cursorY);
    cursorY += starsSize + 44;

    // Centered quote
    ctx.fillStyle = theme.openText;
    ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
    for (const line of lines) {
      ctx.fillText(line, centerX, cursorY);
      cursorY += lineHeight;
    }

    // Centered divider
    cursorY += 44;
    ctx.strokeStyle = theme.dividerColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(centerX - 72, cursorY);
    ctx.lineTo(centerX + 72, cursorY);
    ctx.stroke();
    cursorY += 34;

    // Author
    ctx.fillStyle = theme.openMuted;
    ctx.font = `600 ${authorSize}px Inter, -apple-system, sans-serif`;
    ctx.fillText(truncateToWidth(ctx, author, innerW), centerX, cursorY);
    ctx.restore();
  }

  // 5. Footer with bold, crisp SaySo logo mark + "sayso" text (scaled up 1.4x!)
  const logoH = isCompact ? 50 : 62;
  if (showBadge) {
    if (layout === "editorial") {
      drawSaySoBrandMark(ctx, pad, footerCenterY, logoH, logoHex, "left");
      ctx.save();
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = theme.openMuted;
      ctx.font = `500 ${isCompact ? 26 : 28}px Inter, -apple-system, sans-serif`;
      ctx.fillText("Google Review", w - pad, footerCenterY + 1);
      ctx.restore();
    } else {
      drawSaySoBrandMark(ctx, w / 2, footerCenterY, logoH, logoHex, "center");
    }
  } else {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.openMuted;
    ctx.font = `500 28px Inter, -apple-system, sans-serif`;
    ctx.fillText("Google Review", w / 2, footerCenterY + 1);
    ctx.restore();
  }
}

function canvasToBlobSafe(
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

export async function renderStoryBlob(options: StoryRenderOptions): Promise<Blob | null> {
  const [w, h] = RATIO_DIMENSIONS[options.ratio];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const format = options.format ?? "png";
  const mime = format === "jpeg" ? "image/jpeg" : "image/png";
  const quality = format === "jpeg" ? 0.94 : undefined;

  const fallbackThemeKey: StoryThemeKey = options.dark ? "obsidian-mono" : "paper-editorial";
  const theme = STORY_THEMES[options.themeKey ?? fallbackThemeKey] ?? STORY_THEMES.aurora;

  const [logoImage, bgImage] = await Promise.all([
    options.logoUrl ? loadSafeImage(options.logoUrl) : Promise.resolve(null),
    theme.bgImage ? loadSafeImage(theme.bgImage) : Promise.resolve(null),
  ]);

  drawStoryScene(ctx, w, h, options, logoImage, bgImage);

  let blob = await canvasToBlobSafe(canvas, mime, quality);
  // Fallback if remote logo tainted the canvas
  if (!blob && logoImage) {
    drawStoryScene(ctx, w, h, options, null, bgImage);
    blob = await canvasToBlobSafe(canvas, mime, quality);
  }
  return blob;
}
