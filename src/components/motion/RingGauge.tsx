import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/** A thin radial gauge that sweeps to its value. */
export function RingGauge({ value, size = 44, stroke = 4, tone = 'brand', className, children }: {
  value: number; size?: number; stroke?: number; tone?: 'brand' | 'good' | 'watch' | 'bad' | 'ink'; className?: string; children?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const color = { brand: 'text-brand', good: 'text-success', watch: 'text-warning', bad: 'text-destructive', ink: 'text-foreground' }[tone];
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round"
          className={cn(color, !reduced && 'transition-[stroke-dashoffset] duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)]')}
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      {children && <span className="absolute inset-0 flex items-center justify-center">{children}</span>}
    </span>
  );
}
