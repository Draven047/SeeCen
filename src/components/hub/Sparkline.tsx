import { useId } from 'react';
import { cn } from '@/lib/utils';

/** Monotone cubic path: smooth, but never overshoots the real values. */
export function smoothPath(points: [number, number][]) {
  if (points.length < 2) return '';
  const n = points.length;
  const dx: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1][0] - points[i][0]);
    m.push((points[i + 1][1] - points[i][1]) / (dx[i] || 1));
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const s = 3 / Math.sqrt(h); t[i] = s * a * m[i]; t[i + 1] = s * b * m[i]; }
  }
  let d = `M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1], h = dx[i] / 3;
    d += ` C${(x0 + h).toFixed(2)} ${(y0 + t[i] * h).toFixed(2)} ${(x1 - h).toFixed(2)} ${(y1 - t[i + 1] * h).toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  return d;
}

/** A small trend line. Decorative: the number beside it carries the meaning. */
export function Sparkline({ values, className, tone = 'neutral' }: { values: number[]; className?: string; tone?: 'neutral' | 'up' | 'down' | 'light' }) {
  const id = useId();
  if (values.length < 2) return <div className={cn('h-10 w-28', className)} aria-hidden="true" />;
  const w = 112, h = 40, pad = 3;
  const max = Math.max(...values), min = Math.min(...values);
  const span = max - min || 1;
  const step = (w - pad * 2) / (values.length - 1);
  const pts = values.map((value, index) => [pad + index * step, h - pad - ((value - min) / span) * (h - pad * 2)] as [number, number]);
  const line = smoothPath(pts);
  const [lx, ly] = pts[pts.length - 1];
  const color = { up: 'text-success', down: 'text-destructive', neutral: 'text-brand', light: 'text-white' }[tone];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn('h-10 w-28 overflow-visible', color, className)} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${lx} ${h} L${pts[0][0]} ${h} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="5" fill="currentColor" opacity="0.18" />
      <circle cx={lx} cy={ly} r="2.5" fill="currentColor" />
    </svg>
  );
}
