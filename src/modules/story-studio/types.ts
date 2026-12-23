import type {
  CanvasGradientStop,
  CanvasRadialBlob,
  SaySoLogoTone,
  StoryThemeKey as BaseStoryThemeKey,
} from "@/lib/story-themes";

export type StudioThemeCategory =
  | "all"
  | "seasonal"
  | "creative"
  | "signature"
  | "nature"
  | "gradient"
  | "classic";

export type StudioLayout =
  | "glass"
  | "liquid-glass"
  | "editorial"
  | "frame"
  | "polaroid"
  | "ticket"
  | "split"
  | "chat"
  | "magazine";

export type StudioFontPreset = "sans" | "serif" | "mono" | "display";

export type StudioAnimationPreset =
  | "none"
  | "shimmer"
  | "aurora-drift"
  | "diya-glow"
  | "confetti"
  | "snowfall"
  | "sakura"
  | "sparkles"
  | "lanterns"
  | "hearts"
  | "spooky";

export type StudioPattern = "none" | "grid" | "dots" | "diagonal" | "rings" | "stars";

export type StudioTextAlign = "left" | "center";

export type GifQualityPreset = "compact" | "balanced" | "crisp";

export type StudioExtraThemeKey =
  // Custom user photo
  | "custom-photo"
  // Creative
  | "neon-cyber"
  | "y2k-chrome"
  | "bauhaus-pop"
  | "espresso-roast"
  | "terracotta-sun"
  | "mint-sorbet"
  | "lavender-haze"
  | "midnight-gold"
  | "blueprint"
  | "newsprint"
  // Seasonal & Festivals
  | "diwali-glow"
  | "holi-splash"
  | "eid-crescent"
  | "christmas-pine"
  | "new-year-gala"
  | "halloween-mist"
  | "valentines-blush"
  | "sakura-spring"
  | "summer-citrus"
  | "autumn-amber";

export type StudioThemeKey = BaseStoryThemeKey | StudioExtraThemeKey;

export interface StudioTheme {
  key: StudioThemeKey;
  label: string;
  category: Exclude<StudioThemeCategory, "all">;
  defaultLayout: StudioLayout;
  defaultAnimation?: StudioAnimationPreset;
  badge?: string;
  pattern?: StudioPattern;
  patternColor?: string;
  isDarkBackdrop: boolean;
  isDarkCard: boolean;
  bgImage?: string;
  cssBackground: string;
  canvasBaseStops: CanvasGradientStop[];
  canvasBlobs?: CanvasRadialBlob[];
  grainOpacity: number;
  ribbed?: boolean;
  topScrim: string;
  bottomScrim: string;
  centerScrim?: string;
  cardFill: string;
  cardBorder: string;
  cardText: string;
  cardMuted: string;
  openText: string;
  openMuted: string;
  dividerColor: string;
  starColor: string;
  pillFill: string;
  pillText: string;
  defaultLogoTone: Exclude<SaySoLogoTone, "auto">;
  stageGlow: string;
  splitTopColor?: string;
  splitTopText?: string;
  accentHighlight?: string;
}

export type StudioOverlayTint = "black" | "white" | "warm" | "cool";
export type StudioTextTone = "auto" | "light" | "dark";
export type StudioBgPosition = "top" | "center" | "bottom";

export interface StudioLiquidGlassControls {
  blurAmount: number; // 0 .. 1
  refraction: number; // 0 .. 1.4
  chromAberration: number; // 0 .. 0.3
  edgeHighlight: number; // 0 .. 1
  specular: number; // 0 .. 1
  fresnel: number; // 0 .. 1.5
  tintStrength: number; // 0 .. 0.6
  zRadius: number; // 10 .. 60
  bevelMode: 0 | 1; // 0 = biconvex pill, 1 = dome
  floating: boolean; // drag-to-move card
}

export const DEFAULT_LIQUID_GLASS_CONTROLS: StudioLiquidGlassControls = {
  blurAmount: 0.04, // Crisp, clear liquid glass by default (user can frost up to 0.6+)
  refraction: 0.48, // Natural optical bend without bottom-edge warping
  chromAberration: 0.06,
  edgeHighlight: 0.28,
  specular: 0.16, // Subtle rim gleam — removes harsh white horizontal bar on bottom edge
  fresnel: 0.65,
  tintStrength: 0.04,
  zRadius: 16, // Tight bevel keeps author text cleanly on the flat optical pane
  bevelMode: 0,
  floating: true,
};

export interface StudioControlsState {
  fontPreset: StudioFontPreset;
  fontScale: number; // 0.8 .. 1.25
  textAlign: StudioTextAlign;
  cardOpacity: number; // 0.2 .. 1.0
  cardBlur: number; // 0 .. 48
  cardRadius: number; // 10 .. 58
  grainAmount: number; // 0 .. 0.16 (null-like default overridden per theme when reset)
  grainOverride: boolean;
  overlayDarkness: number; // 0 .. 0.85
  overlayTint: StudioOverlayTint;
  textTone: StudioTextTone;
  customTextColor: string | null;
  bgBlur: number; // 0 .. 24
  bgZoom: number; // 1.0 .. 1.5
  bgPosition: StudioBgPosition;
  paddingScale: number; // 0.78 .. 1.22
  showStars: boolean;
  showTag: boolean;
  showShopRow: boolean;
  showAuthor: boolean;
  showVerifiedLine: boolean;
  showSaySoBadge: boolean;
  customTag: string;
  customQuote: string;
  customAuthor: string;
  customBgColor: string | null;
  customBgImage: string | null;
  starColorOverride: string | null;
  logoTone: SaySoLogoTone;
  animation: StudioAnimationPreset;
  animationSpeed: number; // 0.6 .. 1.8
  animationIntensity: number; // 0.4 .. 1.5
  gifQuality: GifQualityPreset;
  showIgSafeZone: boolean;
  polaroidTilt: number; // -4 .. 4 degrees
  liquidGlass: StudioLiquidGlassControls;
}

export const DEFAULT_STUDIO_CONTROLS: StudioControlsState = {
  fontPreset: "sans",
  fontScale: 1,
  textAlign: "left",
  cardOpacity: 1,
  cardBlur: 34,
  cardRadius: 42,
  grainAmount: 0.025,
  grainOverride: false,
  overlayDarkness: 0,
  overlayTint: "black",
  textTone: "auto",
  customTextColor: null,
  bgBlur: 0,
  bgZoom: 1,
  bgPosition: "center",
  paddingScale: 1,
  showStars: true,
  showTag: true,
  showShopRow: true,
  showAuthor: true,
  showVerifiedLine: true,
  showSaySoBadge: true,
  customTag: "",
  customQuote: "",
  customAuthor: "",
  customBgColor: null,
  customBgImage: null,
  starColorOverride: null,
  logoTone: "auto",
  animation: "none",
  animationSpeed: 1,
  animationIntensity: 1,
  gifQuality: "balanced",
  showIgSafeZone: false,
  polaroidTilt: -1.6,
  liquidGlass: DEFAULT_LIQUID_GLASS_CONTROLS,
};

export interface StudioLayoutMeta {
  key: StudioLayout;
  label: string;
  hint: string;
}

export const STUDIO_LAYOUT_LIST: StudioLayoutMeta[] = [
  { key: "glass", label: "Glass", hint: "Frosted card" },
  { key: "liquid-glass", label: "Liquid Glass", hint: "Live WebGL" },
  { key: "editorial", label: "Editorial", hint: "Hero quote" },
  { key: "frame", label: "Frame", hint: "Poster border" },
  { key: "polaroid", label: "Polaroid", hint: "Instant film" },
  { key: "ticket", label: "Ticket", hint: "Perforated stub" },
  { key: "split", label: "Split", hint: "Two-tone band" },
  { key: "chat", label: "Chat", hint: "DM bubble" },
  { key: "magazine", label: "Magazine", hint: "Cover edition" },
];

export const STUDIO_FONT_LIST: {
  key: StudioFontPreset;
  label: string;
  sample: string;
  family: string;
  quoteStyle?: "normal" | "italic";
}[] = [
  {
    key: "sans",
    label: "Inter",
    sample: "Modern Sans",
    family: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    key: "serif",
    label: "Playfair",
    sample: "Editorial Serif",
    family: '"Playfair Display", Georgia, "Times New Roman", serif',
    quoteStyle: "italic",
  },
  {
    key: "display",
    label: "Syne",
    sample: "Bold Display",
    family: '"Syne", Inter, -apple-system, sans-serif',
  },
  {
    key: "mono",
    label: "JetBrains",
    sample: "Clean Mono",
    family: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
];

export const STUDIO_ANIMATION_LIST: {
  key: StudioAnimationPreset;
  label: string;
  emoji: string;
  description: string;
}[] = [
  { key: "none", label: "Static", emoji: "○", description: "Still image" },
  { key: "shimmer", label: "Shimmer", emoji: "✦", description: "Light sweep" },
  { key: "aurora-drift", label: "Drift", emoji: "◐", description: "Ambient orbs" },
  { key: "sparkles", label: "Sparkles", emoji: "✧", description: "Diamond stars" },
  { key: "diya-glow", label: "Diyas", emoji: "🪔", description: "Warm golden glow" },
  { key: "confetti", label: "Confetti", emoji: "🎊", description: "Festival burst" },
  { key: "snowfall", label: "Snowfall", emoji: "❄", description: "Gentle flakes" },
  { key: "sakura", label: "Sakura", emoji: "🌸", description: "Falling petals" },
  { key: "lanterns", label: "Lanterns", emoji: "☾", description: "Rising glows" },
  { key: "hearts", label: "Hearts", emoji: "♥", description: "Soft float" },
  { key: "spooky", label: "Wisps", emoji: "✦", description: "Amber embers" },
];
