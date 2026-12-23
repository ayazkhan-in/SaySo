import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface TactileSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (next: number) => void;
  tone?: "brand" | "glass";
  className?: string;
}

/**
 * Thick 3D puffy pill slider (pure CSS gradients & bevel shadows — NO WebGL / NO Liquid Glass,
 * and NO front circle thumb). Keeps label & value cleanly above the bar so low values (0–10%)
 * never collide with text or squish into a skinny sliver.
 */
export function TactileSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  tone = "brand",
  className,
}: TactileSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  const pct = ratio * 100;

  const commitFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const raw = (clientX - rect.left) / rect.width;
    const clamped = Math.max(0, Math.min(1, raw));
    const stepped = Math.round((min + clamped * (max - min)) / step) * step;
    const finalVal = Math.max(min, Math.min(max, Number(stepped.toFixed(4))));
    onChange(finalVal);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    commitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    commitFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  return (
    <div className={cn("flex flex-col gap-1.5 select-none", className)}>
      {/* Crisp label & numeric value cleanly above the bar (never collides at 0–10%) */}
      <div className="flex items-center justify-between px-0.5 text-[11.5px] leading-none">
        <span className="font-semibold tracking-[-0.01em] text-ink-secondary">{label}</span>
        <span className="tabular font-semibold text-ink-muted">{display}</span>
      </div>

      {/* Thick 3D Recessed Track */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={cn(
          "relative h-6 w-full touch-none cursor-ew-resize overflow-hidden rounded-full border border-black/[0.08]",
          "bg-[linear-gradient(180deg,rgba(17,17,19,0.095)_0%,rgba(17,17,19,0.04)_100%)]",
          "shadow-[inset_0_2px_4px_rgba(17,17,19,0.14),inset_0_-1px_1px_rgba(255,255,255,0.9)]",
          "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-2",
          dragging && "scale-[1.015]",
          "transition-transform duration-150",
        )}
      >
        {/* Thick 3D Puffy Filled Bar (NO front circle thumb; keeps round cap at low values) */}
        {pct > 0 && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-y-[2px] left-[2px] rounded-full transition-[width] duration-75 ease-out",
              tone === "brand"
                ? "shadow-[inset_0_2px_1px_rgba(255,255,255,0.44),inset_0_-2px_3px_rgba(96,8,16,0.28),0_2px_5px_-1px_rgba(217,38,50,0.42)]"
                : "shadow-[inset_0_2px_1px_rgba(255,255,255,0.34),inset_0_-2px_3px_rgba(0,0,0,0.38),0_2px_5px_-1px_rgba(17,17,19,0.32)]",
            )}
            style={{
              width: `min(calc(100% - 4px), max(18px, calc(${pct}% - 4px)))`,
              background:
                tone === "brand"
                  ? "linear-gradient(180deg, #ee3b47 0%, #d92632 52%, #b51924 100%)"
                  : "linear-gradient(180deg, #323236 0%, #16161a 60%, #09090b 100%)",
            }}
          >
            {/* Top specular 3D highlight */}
            <span className="absolute inset-x-1.5 top-[2px] h-[38%] rounded-full bg-gradient-to-b from-white/38 to-transparent" />
          </div>
        )}

        {/* Accessible native range input for keyboard & screen readers */}
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="sr-only"
        />
      </div>
    </div>
  );
}
