import type { AccentTheme, StoryRatio } from "./sayso-data";

export interface StoryRenderOptions {
  shopName: string;
  ratio: StoryRatio;
  tag: string;
  stars: string;
  quote: string;
  author: string;
  dark: boolean;
  accent: AccentTheme;
}

const RATIO_DIMENSIONS: Record<StoryRatio, [number, number]> = {
  "9:16": [1080, 1920],
  "4:5": [1080, 1350],
  "1:1": [1080, 1080],
};

export function renderStoryBlob({
  shopName,
  ratio,
  tag,
  stars,
  quote,
  author,
  dark,
  accent,
}: StoryRenderOptions): Promise<Blob | null> {
  const [w, h] = RATIO_DIMENSIONS[ratio];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);

  const pad = 92;

  ctx.fillStyle = dark ? "#111113" : "#FFFFFF";
  ctx.fillRect(0, 0, w, h);

  // Brand mark square
  ctx.fillStyle = accent.main;
  ctx.beginPath();
  ctx.roundRect(pad, pad, 92, 92, 26);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 42px Inter, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(shopName.charAt(0).toUpperCase(), pad + 46, pad + 48);

  // Shop name
  ctx.textAlign = "left";
  ctx.fillStyle = dark ? "#FFFFFF" : "#111113";
  ctx.font = "700 38px Inter, -apple-system, sans-serif";
  ctx.fillText(shopName, pad + 116, pad + 48);

  // Tag pill
  ctx.font = "600 28px Inter, -apple-system, sans-serif";
  const pillW = ctx.measureText(tag).width + 54;
  const pillH = 62;
  ctx.fillStyle = dark ? "rgba(255,255,255,0.14)" : accent.tint;
  ctx.beginPath();
  ctx.roundRect(w - pad - pillW, pad + 15, pillW, pillH, 31);
  ctx.fill();
  ctx.fillStyle = dark ? "#FFFFFF" : accent.ink;
  ctx.textAlign = "center";
  ctx.fillText(tag, w - pad - pillW / 2, pad + 47);

  // Rating stars
  const centerY = h * 0.44;
  ctx.textAlign = "left";
  ctx.fillStyle = accent.main;
  ctx.font = "700 54px Inter, -apple-system, sans-serif";
  ctx.fillText(stars, pad, centerY - 120);

  // Wrapped quote
  ctx.fillStyle = dark ? "#FFFFFF" : "#111113";
  ctx.font = "700 64px Inter, -apple-system, sans-serif";
  const words = quote.split(" ");
  const maxLineW = w - pad * 2;
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxLineW && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  let lineY = centerY - 24;
  for (const line of lines) {
    ctx.fillText(line, pad, lineY);
    lineY += 84;
  }

  // Author
  ctx.fillStyle = dark ? "rgba(255,255,255,0.72)" : "#52525B";
  ctx.font = "500 36px Inter, -apple-system, sans-serif";
  ctx.fillText(author, pad, lineY + 34);

  // Footer divider
  ctx.strokeStyle = dark ? "rgba(255,255,255,0.16)" : "rgba(17,17,19,0.1)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad, h - pad - 76);
  ctx.lineTo(w - pad, h - pad - 76);
  ctx.stroke();

  ctx.font = "500 30px Inter, -apple-system, sans-serif";
  ctx.fillStyle = dark ? "rgba(255,255,255,0.68)" : "#52525B";
  ctx.textAlign = "left";
  ctx.fillText("Made with SaySo", pad, h - pad - 22);
  ctx.textAlign = "right";
  ctx.fillText("Google Review", w - pad, h - pad - 22);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
