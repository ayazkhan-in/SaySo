export type StoryThemeCategory = "signature" | "nature" | "gradient" | "classic";
export type StoryLayout = "glass" | "editorial" | "frame";
export type SaySoLogoTone = "auto" | "red" | "white" | "black";

export type StoryThemeKey =
  | "aurora"
  | "solar"
  | "ember"
  | "ocean"
  | "pines"
  | "dunes"
  | "twilight"
  | "velvet"
  | "crimson-glow"
  | "sunset-mesh"
  | "cobalt-aura"
  | "matcha-mist"
  | "paper-editorial"
  | "obsidian-mono";

export const SAYSO_LOGO_PATHS = {
  bubble:
    "M73.7 46.9 C128.6 36.2 144.1 42.4 151.7 81.6 C159.3 120.9 148.3 132.2 95.3 142.5 C87.8 146 79.9 162.8 75.2 170.4 C72.7 173.9 69.2 173.9 67.7 169.5 C66.2 164.5 64.1 157.8 61.7 152.1 C60.6 147.6 59.8 147.6 58 147.7 C30.1 148.6 20 137.8 14.3 108.4 C6.7 69.1 18.7 57.6 73.7 46.9 Z M80.8 70.8 Q77.6 67 76 71.7 L72.9 80.6 Q71.6 84.4 67.9 86 L59.3 89.6 Q54.7 91.5 58.7 94.5 L66.2 100.2 Q69.4 102.6 69.8 106.6 L70.6 115.9 Q71 120.8 75.1 118 L82.7 112.6 Q86 110.3 89.9 111.2 L99 113.3 Q103.8 114.4 102.4 109.7 L99.7 100.8 Q98.5 96.9 100.6 93.5 L105.4 85.4 Q107.9 81.2 103 81.1 L93.6 81 Q89.6 80.9 87 77.8 Z",
  ray1: "M136.9 36.9 L145.9 14.9 A5.5 5.5 0 0 1 156.1 19.1 L147.1 41.1 A5.5 5.5 0 0 1 136.9 36.9 Z",
  ray2: "M156.1 46.4 L175.1 34.4 A5.5 5.5 0 0 1 180.9 43.7 L161.9 55.7 A5.5 5.5 0 0 1 156.1 46.4 Z",
  ray3: "M165.2 64.7 L187.2 59.2 A5.5 5.5 0 0 1 189.8 69.8 L167.8 75.3 A5.5 5.5 0 0 1 165.2 64.7 Z",
} as const;

export const SAYSO_LOGO_COLORS: Record<Exclude<SaySoLogoTone, "auto">, string> = {
  red: "#ED1B24",
  white: "#FFFFFF",
  black: "#111113",
};

export interface CanvasGradientStop {
  offset: number;
  color: string;
}

export interface CanvasRadialBlob {
  x: number; // 0..1
  y: number; // 0..1
  r: number; // fraction of max(w, h)
  color: string;
}

export interface StoryTheme {
  key: StoryThemeKey;
  label: string;
  category: StoryThemeCategory;
  defaultLayout: StoryLayout;
  /** Whether the overall backdrop surface is visually dark (controls outer header/footer text) */
  isDarkBackdrop: boolean;
  /** Whether the glass card panel itself is dark-tinted or frosted light */
  isDarkCard: boolean;
  /** Optional photo/texture path under /story-bgs/ */
  bgImage?: string;
  /** Optional tiny swatch thumbnail path under /story-bgs/thumbs/ */
  bgThumb?: string;
  /** Rich CSS background used both for gradient themes and instant fallback behind images */
  cssBackground: string;
  /** Matching canvas fallback gradient stops */
  canvasBaseStops: CanvasGradientStop[];
  /** Soft radial mesh glows painted on canvas for non-photo themes */
  canvasBlobs?: CanvasRadialBlob[];
  /** Subtle analog grain overlay intensity (0..0.14) */
  grainOpacity: number;
  /** Optional subtle vertical ribbed overlay for glass texture */
  ribbed?: boolean;
  /** Top & bottom scrim alpha to guarantee crisp header/footer legibility on photos */
  topScrim: string;
  bottomScrim: string;
  /** Optional subtle center radial vignette scrim for high-contrast photography */
  centerScrim?: string;
  /** Glass panel fill & border */
  cardFill: string;
  cardBorder: string;
  cardText: string;
  cardMuted: string;
  /** Editorial / open text color (always legible against backdrop) */
  openText: string;
  openMuted: string;
  /** Hairline frame / divider color */
  dividerColor: string;
  /** Default star highlight color */
  starColor: string;
  /** Tag pill styling */
  pillFill: string;
  pillText: string;
  /** Default SaySo logo color for this theme */
  defaultLogoTone: Exclude<SaySoLogoTone, "auto">;
  /** Subtle ambient stage glow color behind the preview card */
  stageGlow: string;
}

export const STORY_THEME_CATEGORIES: { key: "all" | StoryThemeCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "signature", label: "Signature" },
  { key: "nature", label: "Nature" },
  { key: "gradient", label: "Gradient" },
  { key: "classic", label: "Classic" },
];

export const STORY_LAYOUT_LIST: { key: StoryLayout; label: string }[] = [
  { key: "glass", label: "Glass" },
  { key: "editorial", label: "Editorial" },
  { key: "frame", label: "Frame" },
];

export const STORY_THEMES: Record<StoryThemeKey, StoryTheme> = {
  aurora: {
    key: "aurora",
    label: "Aurora",
    category: "signature",
    defaultLayout: "glass",
    isDarkBackdrop: true,
    isDarkCard: true,
    bgImage: "/story-bgs/aurora-prism.webp",
    bgThumb: "/story-bgs/thumbs/aurora-prism.webp",
    cssBackground:
      "radial-gradient(circle at 82% 20%, rgba(56,189,248,0.42), transparent 44%), radial-gradient(circle at 18% 82%, rgba(192,132,252,0.42), transparent 48%), #050507",
    canvasBaseStops: [
      { offset: 0, color: "#050507" },
      { offset: 1, color: "#090a12" },
    ],
    grainOpacity: 0.035,
    topScrim: "rgba(5,5,7,0.55)",
    bottomScrim: "rgba(5,5,7,0.7)",
    cardFill: "rgba(255,255,255,0.09)",
    cardBorder: "rgba(255,255,255,0.28)",
    cardText: "#FFFFFF",
    cardMuted: "rgba(255,255,255,0.8)",
    openText: "#FFFFFF",
    openMuted: "rgba(255,255,255,0.82)",
    dividerColor: "rgba(255,255,255,0.28)",
    starColor: "#FFFFFF",
    pillFill: "rgba(255,255,255,0.18)",
    pillText: "#FFFFFF",
    defaultLogoTone: "white",
    stageGlow: "rgba(99,102,241,0.34)",
  },
  solar: {
    key: "solar",
    label: "Solar Flare",
    category: "signature",
    defaultLayout: "editorial",
    isDarkBackdrop: true,
    isDarkCard: true,
    bgImage: "/story-bgs/solar-flare.webp",
    bgThumb: "/story-bgs/thumbs/solar-flare.webp",
    cssBackground:
      "linear-gradient(135deg, #0d0d10 38%, #ea580c 72%, #fbbf24 88%, #38bdf8 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#0d0d10" },
      { offset: 1, color: "#1c1310" },
    ],
    grainOpacity: 0.04,
    topScrim: "rgba(10,10,12,0.58)",
    bottomScrim: "rgba(10,10,12,0.72)",
    cardFill: "rgba(18,14,14,0.42)",
    cardBorder: "rgba(255,237,213,0.28)",
    cardText: "#FFFFFF",
    cardMuted: "rgba(255,247,237,0.84)",
    openText: "#FFFFFF",
    openMuted: "rgba(255,247,237,0.88)",
    dividerColor: "rgba(255,255,255,0.34)",
    starColor: "#FBBF24",
    pillFill: "rgba(255,255,255,0.18)",
    pillText: "#FFF7ED",
    defaultLogoTone: "white",
    stageGlow: "rgba(234,88,12,0.34)",
  },
  ember: {
    key: "ember",
    label: "Ember Glass",
    category: "signature",
    defaultLayout: "editorial",
    isDarkBackdrop: true,
    isDarkCard: true,
    bgImage: "/story-bgs/ember-horizon.webp",
    bgThumb: "/story-bgs/thumbs/ember-horizon.webp",
    cssBackground:
      "linear-gradient(180deg, #0d1114 0%, #5c2818 34%, #d69862 58%, #516b78 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#0d1114" },
      { offset: 0.55, color: "#9d5b34" },
      { offset: 1, color: "#3d5561" },
    ],
    grainOpacity: 0.025,
    ribbed: true,
    topScrim: "rgba(10,12,14,0.52)",
    bottomScrim: "rgba(10,18,24,0.66)",
    centerScrim: "rgba(14,10,8,0.24)",
    cardFill: "rgba(17,19,22,0.38)",
    cardBorder: "rgba(255,255,255,0.28)",
    cardText: "#FFFFFF",
    cardMuted: "rgba(255,255,255,0.9)",
    openText: "#FFFFFF",
    openMuted: "rgba(255,255,255,0.92)",
    dividerColor: "rgba(255,255,255,0.4)",
    starColor: "#FDE68A",
    pillFill: "rgba(255,255,255,0.2)",
    pillText: "#FFFFFF",
    defaultLogoTone: "white",
    stageGlow: "rgba(217,119,6,0.3)",
  },
  ocean: {
    key: "ocean",
    label: "Ocean Wave",
    category: "signature",
    defaultLayout: "glass",
    isDarkBackdrop: true,
    isDarkCard: false,
    bgImage: "/story-bgs/ocean-wave.webp",
    bgThumb: "/story-bgs/thumbs/ocean-wave.webp",
    cssBackground:
      "linear-gradient(180deg, #cbd5dc 0%, #266b78 48%, #07333d 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#cbd5dc" },
      { offset: 0.5, color: "#195e6b" },
      { offset: 1, color: "#08333d" },
    ],
    grainOpacity: 0.015,
    topScrim: "rgba(6,28,36,0.62)",
    bottomScrim: "rgba(4,22,28,0.78)",
    cardFill: "rgba(255,255,255,0.56)",
    cardBorder: "rgba(255,255,255,0.68)",
    cardText: "#0B1520",
    cardMuted: "#1E293B",
    openText: "#FFFFFF",
    openMuted: "rgba(241,245,249,0.92)",
    dividerColor: "rgba(255,255,255,0.36)",
    starColor: "#D92632",
    pillFill: "rgba(6,28,36,0.52)",
    pillText: "#FFFFFF",
    defaultLogoTone: "white",
    stageGlow: "rgba(14,116,144,0.32)",
  },
  pines: {
    key: "pines",
    label: "Misty Pines",
    category: "nature",
    defaultLayout: "glass",
    isDarkBackdrop: true,
    isDarkCard: false,
    bgImage: "/story-bgs/misty-pines.webp",
    bgThumb: "/story-bgs/thumbs/misty-pines.webp",
    cssBackground:
      "linear-gradient(180deg, #d7d5d1 0%, #4b6156 50%, #14221b 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#d7d5d1" },
      { offset: 0.5, color: "#3d5348" },
      { offset: 1, color: "#14221b" },
    ],
    grainOpacity: 0.015,
    topScrim: "rgba(14,26,20,0.6)",
    bottomScrim: "rgba(10,20,15,0.78)",
    cardFill: "rgba(255,255,255,0.58)",
    cardBorder: "rgba(255,255,255,0.7)",
    cardText: "#0F1C14",
    cardMuted: "#1A2E22",
    openText: "#FFFFFF",
    openMuted: "rgba(236,245,240,0.92)",
    dividerColor: "rgba(255,255,255,0.36)",
    starColor: "#15803D",
    pillFill: "rgba(14,28,20,0.54)",
    pillText: "#FFFFFF",
    defaultLogoTone: "white",
    stageGlow: "rgba(22,101,52,0.28)",
  },
  dunes: {
    key: "dunes",
    label: "Golden Dunes",
    category: "nature",
    defaultLayout: "glass",
    isDarkBackdrop: true,
    isDarkCard: false,
    bgImage: "/story-bgs/golden-dunes.webp",
    bgThumb: "/story-bgs/thumbs/golden-dunes.webp",
    cssBackground:
      "linear-gradient(180deg, #e7d9cf 0%, #c89674 52%, #7a5c4d 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#e7d9cf" },
      { offset: 0.5, color: "#c89674" },
      { offset: 1, color: "#6d5143" },
    ],
    grainOpacity: 0.02,
    topScrim: "rgba(48,30,20,0.58)",
    bottomScrim: "rgba(42,26,18,0.74)",
    cardFill: "rgba(255,249,242,0.58)",
    cardBorder: "rgba(255,255,255,0.72)",
    cardText: "#1E140F",
    cardMuted: "#2E1E16",
    openText: "#FFFFFF",
    openMuted: "rgba(255,248,240,0.92)",
    dividerColor: "rgba(255,255,255,0.36)",
    starColor: "#C2410C",
    pillFill: "rgba(48,30,20,0.52)",
    pillText: "#FFF8F0",
    defaultLogoTone: "white",
    stageGlow: "rgba(194,120,76,0.32)",
  },
  twilight: {
    key: "twilight",
    label: "Twilight Sky",
    category: "nature",
    defaultLayout: "frame",
    isDarkBackdrop: true,
    isDarkCard: false,
    bgImage: "/story-bgs/twilight-sky.webp",
    bgThumb: "/story-bgs/thumbs/twilight-sky.webp",
    cssBackground:
      "linear-gradient(180deg, #6b768f 0%, #d4b5bd 54%, #f4e8de 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#6b768f" },
      { offset: 0.54, color: "#d4b5bd" },
      { offset: 1, color: "#f4e8de" },
    ],
    grainOpacity: 0.02,
    topScrim: "rgba(24,22,40,0.58)",
    bottomScrim: "rgba(255,248,244,0.2)",
    centerScrim: "rgba(22,18,36,0.42)",
    cardFill: "rgba(255,255,255,0.56)",
    cardBorder: "rgba(255,255,255,0.78)",
    cardText: "#1A1624",
    cardMuted: "#3E374D",
    openText: "#FFFFFF",
    openMuted: "rgba(255,250,248,0.9)",
    dividerColor: "rgba(255,255,255,0.42)",
    starColor: "#FFF7ED",
    pillFill: "rgba(20,18,34,0.42)",
    pillText: "#FFFFFF",
    defaultLogoTone: "black",
    stageGlow: "rgba(219,165,178,0.42)",
  },
  velvet: {
    key: "velvet",
    label: "Velvet Jade",
    category: "nature",
    defaultLayout: "frame",
    isDarkBackdrop: true,
    isDarkCard: true,
    bgImage: "/story-bgs/velvet-jade.webp",
    bgThumb: "/story-bgs/thumbs/velvet-jade.webp",
    cssBackground:
      "radial-gradient(circle at 30% 25%, #1c4a3e 0%, #091d18 55%, #040907 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#123129" },
      { offset: 1, color: "#050b09" },
    ],
    grainOpacity: 0.025,
    topScrim: "rgba(4,12,9,0.52)",
    bottomScrim: "rgba(4,12,9,0.7)",
    centerScrim: "rgba(0,0,0,0.38)",
    cardFill: "rgba(7,24,19,0.48)",
    cardBorder: "rgba(234,213,168,0.34)",
    cardText: "#FBF8F0",
    cardMuted: "rgba(245,230,196,0.88)",
    openText: "#FFFFFF",
    openMuted: "rgba(245,230,196,0.88)",
    dividerColor: "rgba(234,213,168,0.38)",
    starColor: "#F5D78E",
    pillFill: "rgba(234,213,168,0.2)",
    pillText: "#FFF6E0",
    defaultLogoTone: "white",
    stageGlow: "rgba(21,128,61,0.3)",
  },
  "crimson-glow": {
    key: "crimson-glow",
    label: "SaySo Red",
    category: "gradient",
    defaultLayout: "editorial",
    isDarkBackdrop: true,
    isDarkCard: true,
    cssBackground:
      "radial-gradient(circle at 82% 16%, rgba(255,120,90,0.55) 0%, transparent 48%), radial-gradient(circle at 14% 88%, rgba(120,10,20,0.85) 0%, transparent 56%), linear-gradient(155deg, #b81520 0%, #ed1b24 44%, #7c0c14 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#c21622" },
      { offset: 0.5, color: "#ed1b24" },
      { offset: 1, color: "#6e0b12" },
    ],
    canvasBlobs: [
      { x: 0.84, y: 0.16, r: 0.52, color: "rgba(255,130,96,0.52)" },
      { x: 0.12, y: 0.84, r: 0.62, color: "rgba(92,8,16,0.75)" },
    ],
    grainOpacity: 0.025,
    topScrim: "rgba(0,0,0,0)",
    bottomScrim: "rgba(40,4,8,0.34)",
    cardFill: "rgba(255,255,255,0.12)",
    cardBorder: "rgba(255,255,255,0.32)",
    cardText: "#FFFFFF",
    cardMuted: "rgba(255,242,242,0.9)",
    openText: "#FFFFFF",
    openMuted: "rgba(255,242,242,0.9)",
    dividerColor: "rgba(255,255,255,0.38)",
    starColor: "#FFFFFF",
    pillFill: "rgba(255,255,255,0.22)",
    pillText: "#FFFFFF",
    defaultLogoTone: "white",
    stageGlow: "rgba(237,27,36,0.38)",
  },
  "sunset-mesh": {
    key: "sunset-mesh",
    label: "Peach Mesh",
    category: "gradient",
    defaultLayout: "glass",
    isDarkBackdrop: false,
    isDarkCard: false,
    cssBackground:
      "radial-gradient(circle at 18% 18%, #ffd7ba 0%, transparent 52%), radial-gradient(circle at 86% 24%, #fecdd3 0%, transparent 48%), radial-gradient(circle at 72% 84%, #ddd6fe 0%, transparent 54%), linear-gradient(160deg, #fff5eb 0%, #fde7df 55%, #f3e8ff 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#fff5eb" },
      { offset: 0.55, color: "#fde7df" },
      { offset: 1, color: "#efe6ff" },
    ],
    canvasBlobs: [
      { x: 0.16, y: 0.18, r: 0.56, color: "rgba(255,198,158,0.82)" },
      { x: 0.86, y: 0.24, r: 0.48, color: "rgba(253,164,175,0.62)" },
      { x: 0.72, y: 0.86, r: 0.56, color: "rgba(196,181,253,0.62)" },
    ],
    grainOpacity: 0.02,
    topScrim: "rgba(255,255,255,0)",
    bottomScrim: "rgba(255,255,255,0)",
    cardFill: "rgba(255,255,255,0.52)",
    cardBorder: "rgba(255,255,255,0.78)",
    cardText: "#18181B",
    cardMuted: "#3F3F46",
    openText: "#18181B",
    openMuted: "#3F3F46",
    dividerColor: "rgba(24,24,27,0.24)",
    starColor: "#DC2626",
    pillFill: "rgba(24,24,27,0.1)",
    pillText: "#18181B",
    defaultLogoTone: "red",
    stageGlow: "rgba(251,146,60,0.28)",
  },
  "cobalt-aura": {
    key: "cobalt-aura",
    label: "Cobalt Aura",
    category: "gradient",
    defaultLayout: "glass",
    isDarkBackdrop: true,
    isDarkCard: true,
    cssBackground:
      "radial-gradient(circle at 20% 22%, #38bdf8 0%, transparent 48%), radial-gradient(circle at 82% 76%, #6366f1 0%, transparent 52%), linear-gradient(160deg, #0b193d 0%, #1d4ed8 54%, #111827 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#0b193d" },
      { offset: 0.52, color: "#1d4ed8" },
      { offset: 1, color: "#0f172a" },
    ],
    canvasBlobs: [
      { x: 0.2, y: 0.2, r: 0.48, color: "rgba(56,189,248,0.58)" },
      { x: 0.84, y: 0.78, r: 0.54, color: "rgba(99,102,241,0.58)" },
    ],
    grainOpacity: 0.03,
    topScrim: "rgba(8,14,32,0.26)",
    bottomScrim: "rgba(8,14,32,0.42)",
    cardFill: "rgba(255,255,255,0.11)",
    cardBorder: "rgba(255,255,255,0.3)",
    cardText: "#FFFFFF",
    cardMuted: "rgba(219,234,254,0.88)",
    openText: "#FFFFFF",
    openMuted: "rgba(219,234,254,0.9)",
    dividerColor: "rgba(255,255,255,0.34)",
    starColor: "#7DD3FC",
    pillFill: "rgba(255,255,255,0.2)",
    pillText: "#FFFFFF",
    defaultLogoTone: "white",
    stageGlow: "rgba(29,78,216,0.38)",
  },
  "matcha-mist": {
    key: "matcha-mist",
    label: "Matcha Cream",
    category: "gradient",
    defaultLayout: "editorial",
    isDarkBackdrop: false,
    isDarkCard: false,
    cssBackground:
      "radial-gradient(circle at 18% 16%, #e7f3df 0%, transparent 50%), radial-gradient(circle at 86% 80%, #cfe4c4 0%, transparent 56%), linear-gradient(160deg, #fafbf6 0%, #eff5ea 52%, #e1edd9 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#fafbf6" },
      { offset: 0.52, color: "#eff5ea" },
      { offset: 1, color: "#dcebd3" },
    ],
    canvasBlobs: [
      { x: 0.16, y: 0.18, r: 0.54, color: "rgba(217,237,204,0.72)" },
      { x: 0.88, y: 0.82, r: 0.58, color: "rgba(181,214,167,0.68)" },
    ],
    grainOpacity: 0.02,
    topScrim: "rgba(255,255,255,0)",
    bottomScrim: "rgba(255,255,255,0)",
    cardFill: "rgba(255,255,255,0.58)",
    cardBorder: "rgba(255,255,255,0.82)",
    cardText: "#102116",
    cardMuted: "#2D4735",
    openText: "#102116",
    openMuted: "#1E3325",
    dividerColor: "rgba(16,33,22,0.28)",
    starColor: "#15803D",
    pillFill: "rgba(21,128,61,0.14)",
    pillText: "#0F3D20",
    defaultLogoTone: "black",
    stageGlow: "rgba(74,222,128,0.22)",
  },
  "paper-editorial": {
    key: "paper-editorial",
    label: "Warm Paper",
    category: "classic",
    defaultLayout: "frame",
    isDarkBackdrop: false,
    isDarkCard: false,
    cssBackground:
      "radial-gradient(circle at 80% 10%, rgba(237,27,36,0.06) 0%, transparent 45%), linear-gradient(180deg, #fcfaf6 0%, #f4efe6 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#fcfaf6" },
      { offset: 1, color: "#f3ede3" },
    ],
    canvasBlobs: [{ x: 0.82, y: 0.12, r: 0.45, color: "rgba(237,27,36,0.06)" }],
    grainOpacity: 0.025,
    topScrim: "rgba(255,255,255,0)",
    bottomScrim: "rgba(255,255,255,0)",
    cardFill: "rgba(255,255,255,0.82)",
    cardBorder: "rgba(17,17,19,0.1)",
    cardText: "#111113",
    cardMuted: "#44403C",
    openText: "#111113",
    openMuted: "#44403C",
    dividerColor: "rgba(17,17,19,0.2)",
    starColor: "#D92632",
    pillFill: "rgba(217,38,50,0.12)",
    pillText: "#9F1239",
    defaultLogoTone: "red",
    stageGlow: "rgba(217,38,50,0.16)",
  },
  "obsidian-mono": {
    key: "obsidian-mono",
    label: "Obsidian Mono",
    category: "classic",
    defaultLayout: "frame",
    isDarkBackdrop: true,
    isDarkCard: true,
    cssBackground:
      "radial-gradient(circle at 82% 14%, rgba(255,255,255,0.08) 0%, transparent 44%), linear-gradient(180deg, #131316 0%, #09090b 100%)",
    canvasBaseStops: [
      { offset: 0, color: "#141417" },
      { offset: 1, color: "#08080a" },
    ],
    canvasBlobs: [{ x: 0.82, y: 0.14, r: 0.46, color: "rgba(255,255,255,0.08)" }],
    grainOpacity: 0.03,
    topScrim: "rgba(0,0,0,0)",
    bottomScrim: "rgba(0,0,0,0.22)",
    cardFill: "rgba(255,255,255,0.06)",
    cardBorder: "rgba(255,255,255,0.2)",
    cardText: "#FFFFFF",
    cardMuted: "rgba(255,255,255,0.78)",
    openText: "#FFFFFF",
    openMuted: "rgba(255,255,255,0.8)",
    dividerColor: "rgba(255,255,255,0.26)",
    starColor: "#FFFFFF",
    pillFill: "rgba(255,255,255,0.15)",
    pillText: "#FFFFFF",
    defaultLogoTone: "white",
    stageGlow: "rgba(17,17,19,0.28)",
  },
};

export const STORY_THEME_LIST: StoryTheme[] = [
  STORY_THEMES.aurora,
  STORY_THEMES.solar,
  STORY_THEMES.ember,
  STORY_THEMES.ocean,
  STORY_THEMES.pines,
  STORY_THEMES.dunes,
  STORY_THEMES.twilight,
  STORY_THEMES.velvet,
  STORY_THEMES["crimson-glow"],
  STORY_THEMES["sunset-mesh"],
  STORY_THEMES["cobalt-aura"],
  STORY_THEMES["matcha-mist"],
  STORY_THEMES["paper-editorial"],
  STORY_THEMES["obsidian-mono"],
];

export function resolveLogoHex(theme: StoryTheme, tone: SaySoLogoTone = "auto"): string {
  if (tone !== "auto") return SAYSO_LOGO_COLORS[tone];
  return SAYSO_LOGO_COLORS[theme.defaultLogoTone];
}

export function resolveStarColor(
  theme: StoryTheme,
  accentMain?: string,
  useAccentOverride = false,
): string {
  if (useAccentOverride && accentMain) return accentMain;
  return theme.starColor;
}
