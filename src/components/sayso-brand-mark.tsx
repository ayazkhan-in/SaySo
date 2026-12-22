import { SAYSO_LOGO_PATHS } from "@/lib/story-themes";

interface SaySoBrandMarkProps {
  color: string;
  size?: number;
  className?: string;
}

export function SaySoBrandMark({ color, size = 18, className }: SaySoBrandMarkProps) {
  return (
    <span
      className={className}
      style={{ color, display: "inline-flex", alignItems: "center", gap: Math.max(4, Math.round(size * 0.28)) }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 208 186"
        width={Math.round(size * 1.12)}
        height={size}
        aria-hidden="true"
        className="shrink-0"
      >
        <g fill={color}>
          <path fillRule="evenodd" d={SAYSO_LOGO_PATHS.bubble} />
          <path d={SAYSO_LOGO_PATHS.ray1} />
          <path d={SAYSO_LOGO_PATHS.ray2} />
          <path d={SAYSO_LOGO_PATHS.ray3} />
        </g>
      </svg>
      <span
        style={{
          fontSize: Math.round(size * 0.86),
          lineHeight: 1,
          letterSpacing: "-0.04em",
          fontWeight: 800,
        }}
      >
        sayso
      </span>
    </span>
  );
}
