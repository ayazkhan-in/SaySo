import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

export interface StickerPreset {
  id: string;
  label: string;
  bg: string;
  fg: string;
  border: string;
  rotate: number;
  shape: "pill" | "stamp";
}

const DEFAULT_STICKERS: StickerPreset[] = [
  {
    id: "loved",
    label: "LOVED",
    bg: "#16a34a",
    fg: "#ffffff",
    border: "#ffffff",
    rotate: -9,
    shape: "pill",
  },
  {
    id: "five-star",
    label: "5.0 ★",
    bg: "#d92632",
    fg: "#ffffff",
    border: "#ffffff",
    rotate: 8,
    shape: "stamp",
  },
  {
    id: "gem",
    label: "LOCAL GEM",
    bg: "#111113",
    fg: "#ffffff",
    border: "#ffffff",
    rotate: -6,
    shape: "pill",
  },
  {
    id: "verified",
    label: "VERIFIED",
    bg: "#fef3c7",
    fg: "#92400e",
    border: "#f59e0b",
    rotate: 11,
    shape: "stamp",
  },
];

interface PlacedSticker {
  uid: number;
  preset: StickerPreset;
  x: number; // px relative to container
  y: number;
  rotate: number;
  peeling: boolean;
}

interface StickerTextProps {
  children: React.ReactNode;
  presets?: StickerPreset[];
  className?: string;
}

function StickerVisual({
  preset,
  peeling = false,
  className = "",
}: {
  preset: StickerPreset;
  peeling?: boolean;
  className?: string;
}) {
  return (
    <span
      style={{
        backgroundColor: preset.bg,
        color: preset.fg,
        borderColor: preset.border,
      }}
      className={`relative inline-flex select-none items-center justify-center overflow-hidden border-2 font-bold tracking-[0.04em] whitespace-nowrap uppercase shadow-[0_12px_24px_-8px_rgba(17,17,19,0.28),0_2px_6px_-2px_rgba(17,17,19,0.14)] ${
        preset.shape === "stamp"
          ? "rounded-[10px] px-2.5 py-1 text-[11px] leading-none"
          : "rounded-full px-3 py-1.5 text-[11px] leading-none"
      } ${className}`}
    >
      {/* Subtle glossy vinyl sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 44%, transparent 56%)",
        }}
      />
      <span className="relative z-10">{preset.label}</span>
      {/* Curled corner highlight when peeling */}
      {peeling && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 h-4 w-4 origin-bottom-right rounded-tl-[6px]"
          style={{
            background: "linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(226,226,232,0.95) 100%)",
            boxShadow: "-2px -2px 6px rgba(17,17,19,0.2)",
          }}
        />
      )}
    </span>
  );
}

export function StickerText({
  children,
  presets = DEFAULT_STICKERS,
  className = "",
}: StickerTextProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const uidRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const [armedPreset, setArmedPreset] = useState<StickerPreset | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [placed, setPlaced] = useState<PlacedSticker[]>([
    // One tasteful starter sticker inviting interaction
    {
      uid: 0,
      preset: presets[1]!,
      x: 0,
      y: 0,
      rotate: 9,
      peeling: false,
    },
  ]);
  const [initializedStarter, setInitializedStarter] = useState(false);

  // Position starter sticker relative to the headline width once mounted
  useEffect(() => {
    if (!containerRef.current || initializedStarter) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPlaced([
      {
        uid: 0,
        preset: presets[1]!,
        x: Math.min(rect.width * 0.72, rect.width - 44),
        y: Math.max(12, rect.height * 0.14),
        rotate: 10,
        peeling: false,
      },
    ]);
    setInitializedStarter(true);
  }, [initializedStarter, presets]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) window.clearTimeout(id);
      timers.length = 0;
    };
  }, []);

  const schedulePeel = useCallback(
    (uid: number, delayMs = 3400) => {
      if (prefersReduced) return;
      const peelTimer = window.setTimeout(() => {
        setPlaced((prev) => prev.map((s) => (s.uid === uid ? { ...s, peeling: true } : s)));
      }, delayMs);
      const removeTimer = window.setTimeout(() => {
        setPlaced((prev) => prev.filter((s) => s.uid !== uid));
      }, delayMs + 950);
      timersRef.current.push(peelTimer, removeTimer);
    },
    [prefersReduced],
  );

  const handleStamp = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const preset = armedPreset ?? presets[uidRef.current % presets.length]!;
    const uid = uidRef.current++;
    const jitter = (Math.random() - 0.5) * 18;

    setPlaced((prev) => [
      ...prev.slice(-7),
      {
        uid,
        preset,
        x,
        y,
        rotate: preset.rotate + jitter,
        peeling: false,
      },
    ]);
    schedulePeel(uid, 3200);
  };

  const handlePeelNow = (event: React.MouseEvent, uid: number) => {
    event.stopPropagation();
    setPlaced((prev) => prev.map((s) => (s.uid === uid ? { ...s, peeling: true } : s)));
    const timer = window.setTimeout(() => {
      setPlaced((prev) => prev.filter((s) => s.uid !== uid));
    }, 680);
    timersRef.current.push(timer);
  };

  return (
    <div className={`flex flex-col gap-3.5 ${className}`}>
      {/* Interactive heading stamp surface */}
      <div
        ref={containerRef}
        onClick={handleStamp}
        onMouseMove={(e) => {
          if (!armedPreset || !containerRef.current) return;
          const rect = containerRef.current.getBoundingClientRect();
          setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        }}
        onMouseLeave={() => setCursorPos(null)}
        title={armedPreset ? `Click to stamp ${armedPreset.label}` : "Click anywhere to stamp a sticker"}
        className={`relative [perspective:900px] ${armedPreset ? "cursor-none" : "cursor-copy"}`}
      >
        {children}

        {/* Placed stickers with 3D peel-away exit */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-visible sm:block">
          <AnimatePresence>
            {placed.map((s) => (
              <motion.button
                key={s.uid}
                type="button"
                tabIndex={-1}
                onClick={(e) => handlePeelNow(e, s.uid)}
                initial={{
                  opacity: 0,
                  scale: 1.55,
                  rotate: s.rotate - 12,
                  rotateX: -18,
                  x: s.x,
                  y: s.y - 12,
                }}
                animate={
                  s.peeling
                    ? {
                        opacity: 0,
                        scale: 1.08,
                        rotate: s.rotate + 22,
                        rotateX: 48,
                        rotateY: -28,
                        x: s.x + 18,
                        y: s.y - 34,
                      }
                    : {
                        opacity: initializedStarter ? 1 : 0,
                        scale: 1,
                        rotate: s.rotate,
                        rotateX: 0,
                        rotateY: 0,
                        x: s.x,
                        y: s.y,
                      }
                }
                exit={{ opacity: 0, scale: 0.9, y: s.y - 38 }}
                transition={
                  s.peeling
                    ? { duration: 0.72, ease: [0.32, 0.72, 0, 1] }
                    : { type: "spring", stiffness: 460, damping: 24 }
                }
                style={{ transformStyle: "preserve-3d", transformOrigin: "top left" }}
                className="pointer-events-auto absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-pointer"
              >
                <StickerVisual preset={s.preset} peeling={s.peeling} />
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        {/* Floating cursor sticker preview when a preset is picked up */}
        {armedPreset && cursorPos && (
          <div
            aria-hidden="true"
            style={{
              left: cursorPos.x,
              top: cursorPos.y,
              transform: `translate(-50%, -50%) rotate(${armedPreset.rotate}deg) scale(1.06)`,
            }}
            className="pointer-events-none absolute z-30 opacity-90 drop-shadow-[0_18px_28px_rgba(17,17,19,0.22)]"
          >
            <StickerVisual preset={armedPreset} />
          </div>
        )}
      </div>

      {/* Minimal sticker pickup tray — desktop only */}
      <div className="hidden flex-wrap items-center gap-2 sm:flex">
        <span className="mr-1 text-[12px] font-semibold tracking-[0.01em] text-ink-muted">
          Stamp a sticker:
        </span>
        {presets.map((preset) => {
          const active = armedPreset?.id === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => setArmedPreset((curr) => (curr?.id === preset.id ? null : preset))}
              className={`inline-flex cursor-pointer items-center rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-[0.03em] uppercase transition-all duration-150 ${
                active
                  ? "scale-105 border-ink bg-ink text-white shadow-[0_6px_14px_-6px_rgba(17,17,19,0.45)]"
                  : "border-black/[0.08] bg-white/85 text-ink-secondary hover:-translate-y-0.5 hover:bg-white hover:text-ink"
              }`}
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: preset.bg }}
                className="mr-1.5 inline-block h-2 w-2 rounded-full border border-white/80"
              />
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
