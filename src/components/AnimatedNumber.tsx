import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 1,
  suffix = '',
  prefix = '',
  durationMs = 420,
  className = '',
}: AnimatedNumberProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState(safeTarget);
  const previousRef = useRef(safeTarget);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || durationMs <= 0) {
      setDisplayValue(safeTarget);
      previousRef.current = safeTarget;
      return;
    }

    const startValue = previousRef.current;
    const diff = safeTarget - startValue;
    if (Math.abs(diff) < 0.0001) {
      setDisplayValue(safeTarget);
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startValue + diff * eased;
      setDisplayValue(current);

      if (t < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(safeTarget);
        previousRef.current = safeTarget;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [safeTarget, durationMs]);

  const formatted = Number.isFinite(displayValue)
    ? displayValue.toFixed(decimals)
    : (0).toFixed(decimals);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
