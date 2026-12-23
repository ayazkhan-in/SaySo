import type { StudioAnimationPreset } from "./types";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  const inner = r * 0.24;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  const s = size * 0.5;
  ctx.moveTo(0, s * 0.7);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.85, -s * 1.35, 0, -s * 0.5);
  ctx.bezierCurveTo(s * 0.85, -s * 1.35, s * 1.4, -s * 0.2, 0, s * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a seamlessly looping animation overlay onto a canvas at normalized
 * cycle position `progress` in [0, 1). All motion uses integer cycle counts
 * so GIF loops repeat with zero jump cut.
 */
export function drawAnimationOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  preset: StudioAnimationPreset,
  progress: number,
  intensity = 1,
  accentColor = "#FBBF24",
): void {
  if (preset === "none" || intensity <= 0.05) return;

  const p = ((progress % 1) + 1) % 1;
  const twoPi = Math.PI * 2;
  const scale = w / 1080;

  ctx.save();

  if (preset === "shimmer") {
    // Diagonal luminous light sweep across the whole frame
    const sweepPos = -0.55 + p * 2.1;
    const cx = sweepPos * w;
    const grad = ctx.createLinearGradient(cx - w * 0.28, 0, cx + w * 0.28, h * 0.45);
    const alpha = Math.min(0.42, 0.22 * intensity);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle secondary glint
    const glintAlpha = Math.sin(p * twoPi) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(255,255,255,${0.26 * glintAlpha * intensity})`;
    drawFourPointStar(ctx, w * 0.82, h * 0.16, 26 * scale, p * Math.PI);
    drawFourPointStar(ctx, w * 0.18, h * 0.82, 18 * scale, -p * Math.PI);
  } else if (preset === "aurora-drift") {
    const orbs = [
      { bx: 0.22, by: 0.24, rx: 0.14, ry: 0.08, r: 0.42, col: "rgba(125,211,252,0.22)" },
      { bx: 0.78, by: 0.68, rx: 0.12, ry: 0.1, r: 0.46, col: "rgba(196,181,253,0.22)" },
      { bx: 0.52, by: 0.48, rx: 0.1, ry: 0.07, r: 0.36, col: "rgba(253,224,71,0.12)" },
    ];
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i]!;
      const ph = p * twoPi + (i * twoPi) / 3;
      const gx = (o.bx + Math.cos(ph) * o.rx) * w;
      const gy = (o.by + Math.sin(ph) * o.ry) * h;
      const gr = o.r * Math.max(w, h) * (0.9 + 0.12 * intensity);
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, o.col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = Math.min(1, 0.72 * intensity);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (preset === "diya-glow") {
    const rand = mulberry32(2026);
    const count = Math.round(22 * Math.min(1.4, intensity));
    // Warm bottom aura pulse
    const pulse = 0.85 + 0.15 * Math.sin(p * twoPi * 2);
    const bottomGlow = ctx.createRadialGradient(
      w / 2,
      h * 0.96,
      10,
      w / 2,
      h * 0.96,
      w * 0.88 * pulse,
    );
    bottomGlow.addColorStop(0, "rgba(251,146,60,0.38)");
    bottomGlow.addColorStop(0.5, "rgba(245,158,11,0.14)");
    bottomGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, 0, w, h);

    // Floating warm bokeh sparks
    for (let i = 0; i < count; i++) {
      const baseX = rand();
      const baseY = rand();
      const size = (10 + rand() * 34) * scale;
      const drift = Math.sin(p * twoPi + rand() * twoPi) * 0.03 * w;
      const y = (((baseY - p) % 1) + 1) % 1;
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p * twoPi * 2 + i * 1.4));
      const px = baseX * w + drift;
      const py = y * h;
      const g = ctx.createRadialGradient(px, py, 0, px, py, size);
      g.addColorStop(0, `rgba(254,240,138,${0.8 * twinkle})`);
      g.addColorStop(0.45, `rgba(251,146,60,${0.32 * twinkle})`);
      g.addColorStop(1, "rgba(251,146,60,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, twoPi);
      ctx.fill();
    }
  } else if (preset === "confetti") {
    const rand = mulberry32(4242);
    const colors = ["#F43F5E", "#FACC15", "#06B6D4", "#A855F7", "#22C55E", "#FB923C"];
    const count = Math.round(38 * Math.min(1.4, intensity));
    for (let i = 0; i < count; i++) {
      const baseX = rand();
      const baseY = rand();
      const cw = (10 + rand() * 12) * scale;
      const ch = (5 + rand() * 7) * scale;
      const col = colors[i % colors.length]!;
      const y = ((baseY + p) % 1) * (h + 80 * scale) - 40 * scale;
      const sway = Math.sin(p * twoPi + i * 0.9) * 34 * scale;
      const rot = p * twoPi * (i % 2 === 0 ? 1 : -1) + rand() * Math.PI;
      ctx.save();
      ctx.translate(baseX * w + sway, y);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    }
  } else if (preset === "snowfall") {
    const rand = mulberry32(1225);
    const count = Math.round(46 * Math.min(1.4, intensity));
    for (let i = 0; i < count; i++) {
      const baseX = rand();
      const baseY = rand();
      const r = (3 + rand() * 7.5) * scale;
      const y = ((baseY + p) % 1) * (h + 40 * scale) - 20 * scale;
      const sway = Math.sin(p * twoPi + i * 1.1) * (14 + rand() * 24) * scale;
      ctx.fillStyle = `rgba(255,255,255,${0.32 + rand() * 0.56})`;
      ctx.beginPath();
      ctx.arc(baseX * w + sway, y, r, 0, twoPi);
      ctx.fill();
    }
  } else if (preset === "sakura") {
    const rand = mulberry32(3141);
    const count = Math.round(28 * Math.min(1.4, intensity));
    const hues = ["#FBCFE8", "#F9A8D4", "#FDF2F8", "#F472B6"];
    for (let i = 0; i < count; i++) {
      const baseX = rand();
      const baseY = rand();
      const size = (10 + rand() * 14) * scale;
      const x = (((baseX + p * 0.45) % 1) * (w + 60 * scale)) - 30 * scale;
      const y = ((baseY + p) % 1) * (h + 60 * scale) - 30 * scale;
      const angle = p * twoPi + i * 1.3;
      ctx.fillStyle = hues[i % hues.length]!;
      ctx.globalAlpha = 0.65 + (i % 3) * 0.1;
      drawPetal(ctx, x, y, size, angle);
    }
  } else if (preset === "sparkles") {
    const rand = mulberry32(9999);
    const count = Math.round(26 * Math.min(1.4, intensity));
    for (let i = 0; i < count; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const baseR = (10 + rand() * 24) * scale;
      const phase = rand() * twoPi;
      const twinkle = Math.max(0, Math.sin(p * twoPi + phase));
      const r = baseR * (0.25 + 0.85 * twinkle);
      ctx.fillStyle = i % 3 === 0 ? accentColor : "#FFFFFF";
      ctx.globalAlpha = 0.18 + 0.78 * twinkle;
      drawFourPointStar(ctx, px, py, r, p * Math.PI * (i % 2 === 0 ? 1 : -1));
    }
  } else if (preset === "lanterns") {
    const rand = mulberry32(786);
    const count = Math.round(14 * Math.min(1.4, intensity));
    for (let i = 0; i < count; i++) {
      const baseX = 0.08 + rand() * 0.84;
      const baseY = rand();
      const size = (16 + rand() * 20) * scale;
      const y = (((baseY - p) % 1) + 1) % 1;
      const sway = Math.sin(p * twoPi + i * 1.7) * 18 * scale;
      const px = baseX * w + sway;
      const py = y * (h + 80 * scale) - 40 * scale;

      const g = ctx.createRadialGradient(px, py, 0, px, py, size * 2.2);
      g.addColorStop(0, "rgba(253,224,71,0.52)");
      g.addColorStop(0.5, "rgba(245,158,11,0.18)");
      g.addColorStop(1, "rgba(245,158,11,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, size * 2.2, 0, twoPi);
      ctx.fill();

      ctx.fillStyle = "rgba(254,243,199,0.88)";
      ctx.beginPath();
      ctx.roundRect(px - size * 0.45, py - size * 0.62, size * 0.9, size * 1.15, size * 0.25);
      ctx.fill();
    }
    // Twinkling crescent accent stars
    for (let i = 0; i < 8; i++) {
      const sx = rand() * w;
      const sy = rand() * h * 0.6;
      const tw = 0.35 + 0.65 * Math.sin(p * twoPi * 2 + i);
      ctx.fillStyle = "#F5D78E";
      ctx.globalAlpha = Math.max(0.1, tw);
      drawFourPointStar(ctx, sx, sy, 12 * scale);
    }
  } else if (preset === "hearts") {
    const rand = mulberry32(1402);
    const count = Math.round(20 * Math.min(1.4, intensity));
    const hues = ["#FB7185", "#F43F5E", "#FDA4AF", "#FFE4E6"];
    for (let i = 0; i < count; i++) {
      const baseX = rand();
      const baseY = rand();
      const size = (16 + rand() * 22) * scale;
      const y = (((baseY - p) % 1) + 1) % 1;
      const sway = Math.sin(p * twoPi + i * 1.2) * 22 * scale;
      const px = baseX * w + sway;
      const py = y * (h + 60 * scale) - 30 * scale;
      ctx.fillStyle = hues[i % hues.length]!;
      ctx.globalAlpha = 0.34 + (i % 4) * 0.1;
      drawHeart(ctx, px, py, size);
    }
  } else if (preset === "spooky") {
    const rand = mulberry32(1031);
    const count = Math.round(20 * Math.min(1.4, intensity));
    for (let i = 0; i < count; i++) {
      const baseX = rand();
      const baseY = rand();
      const size = (14 + rand() * 44) * scale;
      const y = (((baseY - p) % 1) + 1) % 1;
      const drift = Math.sin(p * twoPi + i * 1.4) * 32 * scale;
      const px = baseX * w + drift;
      const py = y * h;
      const col = i % 2 === 0 ? "251,146,60" : "192,132,252";
      const tw = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(p * twoPi + i));
      const g = ctx.createRadialGradient(px, py, 0, px, py, size);
      g.addColorStop(0, `rgba(${col},${0.55 * tw})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, twoPi);
      ctx.fill();
    }
  }

  ctx.restore();
}
