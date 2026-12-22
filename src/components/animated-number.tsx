import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;

interface ParsedMetric {
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
}

function parseMetric(raw: string): ParsedMetric | null {
  const match = raw.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix = "", numStr = "", suffix = ""] = match;
  const target = Number.parseFloat(numStr);
  if (!Number.isFinite(target)) return null;
  const dotIdx = numStr.indexOf(".");
  const decimals = dotIdx === -1 ? 0 : numStr.length - dotIdx - 1;
  return { prefix, target, decimals, suffix };
}

interface AnimatedNumberProps {
  /** Raw numeric value to animate toward */
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  delay?: number;
  className?: string | undefined;
  /** Animate immediately on mount instead of waiting for viewport entry */
  immediate?: boolean;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 0.85,
  delay = 0,
  className,
  immediate = false,
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const reducedMotion = useReducedMotion();
  const currentRef = useRef(0);
  const hasAnimatedRef = useRef(false);

  const shouldRun = immediate || inView;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const write = (v: number) => {
      currentRef.current = v;
      el.textContent = `${prefix}${v.toFixed(decimals)}${suffix}`;
    };

    if (reducedMotion) {
      write(value);
      return;
    }
    if (!shouldRun) return;

    const from = hasAnimatedRef.current ? currentRef.current : 0;
    const runDelay = hasAnimatedRef.current ? 0 : delay;
    hasAnimatedRef.current = true;

    // Write directly to textContent to avoid 60 React re-renders per second per counter.
    const controls = animate(from, value, {
      duration: from === 0 ? duration : 0.45,
      delay: runDelay,
      ease: EASE,
      onUpdate: write,
    });

    return () => controls.stop();
  }, [value, decimals, prefix, suffix, duration, delay, shouldRun, reducedMotion]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {(reducedMotion ? value : 0).toFixed(decimals)}
      {suffix}
    </span>
  );
}

interface AnimatedMetricProps {
  /** Formatted metric string like "83%", "4.8 ★", "142", "5.6%", or "6/10" */
  value: string;
  duration?: number;
  delay?: number;
  className?: string;
  immediate?: boolean;
}

export function AnimatedMetric({
  value,
  duration = 0.85,
  delay = 0,
  className,
  immediate = false,
}: AnimatedMetricProps) {
  const parsed = parseMetric(value);
  if (!parsed) return <span className={className}>{value}</span>;
  return (
    <AnimatedNumber
      value={parsed.target}
      decimals={parsed.decimals}
      prefix={parsed.prefix}
      suffix={parsed.suffix}
      duration={duration}
      delay={delay}
      immediate={immediate}
      className={className}
    />
  );
}
