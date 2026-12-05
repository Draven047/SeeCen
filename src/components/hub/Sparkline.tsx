import { useId } from 'react';
import { cn } from '@/lib/utils';

/** A small trend line. Purely decorative; the number beside it carries the meaning. */
export function Sparkline({ values, className, tone = 'neutral' }: { values: number[]; className?: string; tone?: 'neutral' | 'up' | 'down' }) {
  const id = useId();
  if (values.length < 2) return <div className={cn('h-8 w-24', className)} aria-hidden="true" />;
  const w = 96, h = 32, pad = 2;
  const max = Math.max(...values), min = Math.min(...values);
  const span = max - min || 1;
  const step = (w - pad * 2) / (values.length - 1);
  const points = values.map((value, index) => [pad + index * step, h - pad - ((value - min) / span) * (h - pad * 2)] as const);
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1][0].toFixed(1)} ${h} L${points[0][0].toFixed(1)} ${h} Z`;
  const [lx, ly] = points[points.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn('h-8 w-24 overflow-visible', tone === 'up' ? 'text-success' : tone === 'down' ? 'text-destructive' : 'text-subtle', className)} aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="2" fill="currentColor" />
    </svg>
  );
}
