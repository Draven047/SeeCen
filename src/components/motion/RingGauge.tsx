import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/** A thin radial gauge that sweeps up to its value when it first appears. */
export function RingGauge({ value, size = 44, stroke = 4, tone = 'brand', className, children }: {
  value: number; size?: number; stroke?: number; tone?: 'brand' | 'good' | 'watch' | 'bad' | 'ink'; className?: string; children?: React.ReactNode;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => window.setTimeout(() => setShown(Math.max(0, Math.min(100, value))), 120));
    return () => window.cancelAnimationFrame(id);
  }, [value]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = { brand: 'text-brand', good: 'text-success', watch: 'text-warning', bad: 'text-destructive', ink: 'text-foreground' }[tone];
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round"
          className={cn(color, 'transition-[stroke-dashoffset] duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none')}
          strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)}
        />
      </svg>
      {children && <span className="absolute inset-0 flex items-center justify-center">{children}</span>}
    </span>
  );
}
