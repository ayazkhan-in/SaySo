import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SaySoBrandMark } from "@/components/sayso-brand-mark";
import type { StoryRatio } from "@/lib/sayso-data";
import {
  resolveLogoHex,
  STORY_THEMES,
  type SaySoLogoTone,
  type StoryLayout,
  type StoryThemeKey,
} from "@/lib/story-themes";
import { cn } from "@/lib/utils";

interface StoryCardPreviewProps {
  shopName: string;
  shopIcon?: ReactNode;
  shopLogoUrl?: string | null;
  ratio: StoryRatio;
  tag: string;
  stars: string;
  quote: string;
  author: string;
  themeKey: StoryThemeKey;
  layout?: StoryLayout;
  logoTone?: SaySoLogoTone;
  accentMain: string;
  accentDepth: string;
  useAccentStars?: boolean;
  showBadge?: boolean;
  animKey?: string;
}

export function StoryCardPreview({
  shopName,
  shopIcon,
  shopLogoUrl,
  ratio,
  tag,
  stars,
  quote,
  author,
  themeKey,
  layout: layoutOverride,
  logoTone = "auto",
  accentMain,
  accentDepth,
  useAccentStars = false,
  showBadge = true,
  animKey,
}: StoryCardPreviewProps) {
  const theme = STORY_THEMES[themeKey] ?? STORY_THEMES.aurora;
  const layout = layoutOverride ?? theme.defaultLayout;
  const logoHex = resolveLogoHex(theme, logoTone);
  const starColor = useAccentStars ? accentMain : theme.starColor;
  const isCompact = ratio === "1:1";
  const trimmedQuote = quote.trim();
  const isQuoted =
    trimmedQuote.startsWith("“") || trimmedQuote.startsWith('"') || trimmedQuote.startsWith("‘");
  const cleanEditorialBody = isQuoted
    ? trimmedQuote.replace(/^[“"‘]\s*/, "")
    : trimmedQuote;

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-[26px] shadow-[0_36px_72px_-20px_rgba(17,17,19,0.42),0_12px_28px_-12px_rgba(17,17,19,0.2)] transition-all duration-300",
        ratio === "9:16" && "aspect-[9/16] w-[min(100%,256px)] sm:w-[min(100%,284px)]",
        ratio === "4:5" && "aspect-[4/5] w-[min(100%,292px)] sm:w-[min(100%,322px)]",
        ratio === "1:1" && "aspect-square w-[min(100%,296px)] sm:w-[min(100%,326px)]",
        isCompact ? "p-4 sm:p-5" : "p-5 sm:p-6",
      )}
      style={{ background: theme.cssBackground }}
    >
      {/* Background Photo / Texture */}
      {theme.bgImage && (
        <img
          src={theme.bgImage}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
        />
      )}

      {/* Subtle top & bottom scrims for bulletproof text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[28%]"
        style={{ background: `linear-gradient(180deg, ${theme.topScrim} 0%, transparent 100%)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%]"
        style={{ background: `linear-gradient(0deg, ${theme.bottomScrim} 0%, transparent 100%)` }}
      />
      {theme.centerScrim && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${theme.centerScrim} 0%, transparent 72%)`,
          }}
        />
      )}

      {/* Architectural inner hairline border for Frame layout */}
      {layout === "frame" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[18px] border"
          style={{ borderColor: theme.dividerColor }}
        />
      )}

      {/* Subtle analog grain overlay (normal blend avoids extra GPU compositing layer cost) */}
      {theme.grainOpacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: Math.min(0.14, theme.grainOpacity * 1.9),
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 128 128' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      )}

      {/* Top safe spacer — leaves room for Instagram's @handle & progress bar */}
      <div aria-hidden="true" className={cn("relative z-10", ratio === "9:16" ? "h-8" : "h-3")} />

      {/* Center Content (shop identity sits right next to the review!) */}
      <div className="relative z-10 my-auto py-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={animKey ?? `${themeKey}-${layout}-${quote}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {layout === "glass" && (
              <div
                style={{
                  backgroundColor: theme.cardFill,
                  borderColor: theme.cardBorder,
                }}
                className={cn(
                  "rounded-[20px] border shadow-[0_22px_48px_-18px_rgba(0,0,0,0.28)] backdrop-blur-md",
                  isCompact ? "p-3.5 sm:p-4" : "p-4 sm:p-5",
                )}
              >
                {/* Shop identity row inside glass card */}
                <div
                  className="mb-3 flex items-center justify-between gap-2 border-b pb-2.5"
                  style={{
                    borderColor: theme.isDarkCard
                      ? "rgba(255,255,255,0.16)"
                      : "rgba(17,17,19,0.1)",
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {shopLogoUrl ? (
                      <img
                        src={shopLogoUrl}
                        alt=""
                        className="h-6 w-6 shrink-0 rounded-[7px] bg-white object-cover shadow-sm"
                      />
                    ) : (
                      <span
                        style={{
                          background: `linear-gradient(180deg, ${accentMain} 0%, ${accentDepth} 100%)`,
                        }}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-white/25 text-white"
                      >
                        {shopIcon ?? (
                          <span className="text-[10.5px] font-bold">
                            {(shopName.trim().charAt(0) || "S").toUpperCase()}
                          </span>
                        )}
                      </span>
                    )}
                    <span
                      style={{ color: theme.cardText }}
                      className="truncate text-[10.5px] leading-tight font-bold tracking-[-0.01em]"
                    >
                      {shopName}
                    </span>
                  </div>
                  <span
                    style={{
                      backgroundColor: theme.isDarkCard
                        ? "rgba(255,255,255,0.15)"
                        : "rgba(17,17,19,0.08)",
                      color: theme.isDarkCard ? "#FFFFFF" : theme.cardText,
                    }}
                    className="shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] leading-tight font-semibold whitespace-nowrap"
                  >
                    {tag}
                  </span>
                </div>

                <div
                  style={{ color: starColor }}
                  className="mb-2 text-[14.5px] leading-none tracking-[2px]"
                >
                  {stars}
                </div>
                <blockquote
                  style={{ color: theme.cardText }}
                  className={cn(
                    "font-bold tracking-[-0.025em] text-pretty",
                    isCompact ? "text-[14.5px] leading-[1.24]" : "text-[16px] leading-[1.26]",
                  )}
                >
                  {trimmedQuote}
                </blockquote>
                <p
                  style={{ color: theme.cardMuted }}
                  className="mt-2.5 text-[10px] leading-snug font-medium"
                >
                  {author.includes("Google") ? author : `${author} · Google Review`}
                </p>
              </div>
            )}

            {layout === "editorial" && (
              <div className="flex flex-col">
                {/* Shop identity row anchored right above the quote */}
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {shopLogoUrl ? (
                      <img
                        src={shopLogoUrl}
                        alt=""
                        className="h-6 w-6 shrink-0 rounded-[7px] bg-white object-cover shadow-sm"
                      />
                    ) : (
                      <span
                        style={{
                          background: `linear-gradient(180deg, ${accentMain} 0%, ${accentDepth} 100%)`,
                        }}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-white/25 text-white"
                      >
                        {shopIcon ?? (
                          <span className="text-[10.5px] font-bold">
                            {(shopName.trim().charAt(0) || "S").toUpperCase()}
                          </span>
                        )}
                      </span>
                    )}
                    <span
                      style={{ color: theme.openText }}
                      className="truncate text-[11px] leading-tight font-bold tracking-[-0.01em]"
                    >
                      {shopName}
                    </span>
                  </div>
                  <span
                    style={{ backgroundColor: theme.pillFill, color: theme.pillText }}
                    className="shrink-0 rounded-full px-2 py-0.5 text-[9px] leading-tight font-semibold whitespace-nowrap backdrop-blur-sm"
                  >
                    {tag}
                  </span>
                </div>

                {isQuoted ? (
                  <>
                    <div
                      aria-hidden="true"
                      style={{ color: starColor }}
                      className="font-serif text-[40px] leading-[0.55] font-bold opacity-65"
                    >
                      “
                    </div>
                    <blockquote
                      style={{ color: theme.openText }}
                      className={cn(
                        "mt-2 font-bold tracking-[-0.03em] text-pretty",
                        isCompact ? "text-[17px] leading-[1.16]" : "text-[19.5px] leading-[1.16]",
                      )}
                    >
                      {cleanEditorialBody}
                    </blockquote>
                    <div
                      style={{ color: starColor }}
                      className="mt-3 text-[15px] leading-none tracking-[2px]"
                    >
                      {stars}
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      style={{ color: starColor }}
                      className="text-[22px] leading-none font-extrabold tracking-[-0.02em]"
                    >
                      {stars}
                    </div>
                    <blockquote
                      style={{ color: theme.openText }}
                      className={cn(
                        "mt-2.5 font-bold tracking-[-0.03em] text-pretty",
                        isCompact ? "text-[17px] leading-[1.16]" : "text-[19.5px] leading-[1.16]",
                      )}
                    >
                      {cleanEditorialBody}
                    </blockquote>
                  </>
                )}
                <div
                  style={{ backgroundColor: theme.dividerColor }}
                  className="my-2.5 h-px w-full"
                />
                <span style={{ color: theme.openMuted }} className="text-[11px] font-semibold">
                  {author}
                </span>
              </div>
            )}

            {layout === "frame" && (
              <div className="flex flex-col items-center px-2 text-center">
                {/* Centered shop identity lockup grouped directly with the review */}
                <div className="mb-1.5 flex items-center justify-center gap-2">
                  {shopLogoUrl ? (
                    <img
                      src={shopLogoUrl}
                      alt=""
                      className="h-6 w-6 shrink-0 rounded-[7px] bg-white object-cover shadow-sm"
                    />
                  ) : (
                    <span
                      style={{
                        background: `linear-gradient(180deg, ${accentMain} 0%, ${accentDepth} 100%)`,
                      }}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-white/25 text-white"
                    >
                      {shopIcon ?? (
                        <span className="text-[10.5px] font-bold">
                          {(shopName.trim().charAt(0) || "S").toUpperCase()}
                        </span>
                      )}
                    </span>
                  )}
                  <span
                    style={{ color: theme.openText }}
                    className="truncate text-[11px] leading-tight font-bold tracking-[-0.01em]"
                  >
                    {shopName}
                  </span>
                </div>
                <span
                  style={{ backgroundColor: theme.pillFill, color: theme.pillText }}
                  className="mb-3.5 rounded-full px-2 py-0.5 text-[8.5px] leading-tight font-semibold whitespace-nowrap backdrop-blur-sm"
                >
                  {tag}
                </span>

                <div
                  style={{ color: starColor }}
                  className="text-[15px] leading-none tracking-[2px]"
                >
                  {stars}
                </div>
                <blockquote
                  style={{ color: theme.openText }}
                  className={cn(
                    "mt-3 font-bold tracking-[-0.028em] text-pretty",
                    isCompact ? "text-[16px] leading-[1.22]" : "text-[18px] leading-[1.22]",
                  )}
                >
                  {trimmedQuote}
                </blockquote>
                <div
                  style={{ backgroundColor: theme.dividerColor }}
                  className="my-3 h-[1.5px] w-10"
                />
                <span style={{ color: theme.openMuted }} className="text-[11px] font-semibold">
                  {author}
                </span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer with SaySo logo mark + "sayso" text */}
      <div
        className={cn(
          "relative z-10 flex items-center",
          layout === "editorial" ? "justify-between" : "justify-center",
          layout === "frame" && "pb-1",
        )}
      >
        {showBadge ? (
          <>
            <SaySoBrandMark color={logoHex} size={18} />
            {layout === "editorial" && (
              <span style={{ color: theme.openMuted }} className="text-[9.5px] font-medium">
                Google Review
              </span>
            )}
          </>
        ) : (
          <span style={{ color: theme.openMuted }} className="text-[10px] font-medium">
            Google Review
          </span>
        )}
      </div>
    </div>
  );
}
