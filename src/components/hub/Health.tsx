import { cn } from '@/lib/utils';
import { RingGauge } from '@/components/motion/RingGauge';

export interface HealthRow {
  label: string;
  value: string;
  hint?: string;
  /** 0–100 fills the ring beside the row. */
  meter?: number | null;
  tone?: 'good' | 'watch' | 'bad' | 'neutral';
}

const TONE = { good: 'good', watch: 'watch', bad: 'bad', neutral: 'brand' } as const;

/** Slow-moving measures of how well the operation is running, as ring gauges. */
export function Health({ rows, className }: { rows: HealthRow[]; className?: string }) {
  return (
    <section aria-labelledby="hub-health" className={cn('surface min-w-0 p-5', className)}>
      <h2 id="hub-health" className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">Operations</h2>
      <dl className="mt-4 space-y-4">
        {rows.map(row => (
          <div key={row.label} className="-mx-2 flex items-center gap-3.5 rounded-xl px-2 py-1 transition-colors hover:bg-raised">
            {typeof row.meter === 'number'
              ? <RingGauge value={row.meter} tone={TONE[row.tone || 'neutral']} size={42} stroke={4.5} />
              : <span aria-hidden="true" className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-muted text-[13px] font-semibold text-foreground">{row.value}</span>}
            <div className="min-w-0 flex-1">
              <dt className="truncate text-[13px] text-muted-foreground">{row.label}</dt>
              {row.hint && <p className="truncate text-xs text-subtle">{row.hint}</p>}
            </div>
            <dd className="num text-[17px] font-semibold tracking-[-0.02em] text-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
