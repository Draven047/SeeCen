import { cn } from '@/lib/utils';

export interface HealthRow {
  label: string;
  value: string;
  hint?: string;
  /** 0–100 fills a thin meter under the row. */
  meter?: number | null;
  tone?: 'good' | 'watch' | 'bad' | 'neutral';
}

const METER: Record<NonNullable<HealthRow['tone']>, string> = { good: 'bg-success', watch: 'bg-warning', bad: 'bg-destructive', neutral: 'bg-foreground/40' };

/** Slow-moving measures of how well the operation is running. */
export function Health({ rows, className }: { rows: HealthRow[]; className?: string }) {
  return (
    <section aria-labelledby="hub-health" className={cn('min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5', className)}>
      <h2 id="hub-health" className="text-[15px] font-semibold text-foreground">Operations</h2>
      <dl className="mt-3 divide-y divide-border">
        {rows.map(row => (
          <div key={row.label} className="py-3 first:pt-1 last:pb-0">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-[13px] text-muted-foreground">{row.label}</dt>
              <dd className="num text-[15px] font-semibold text-foreground">{row.value}</dd>
            </div>
            {typeof row.meter === 'number' && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div className={cn('h-full rounded-full', METER[row.tone || 'neutral'])} style={{ width: `${Math.max(0, Math.min(100, row.meter))}%` }} />
              </div>
            )}
            {row.hint && <p className="mt-1.5 text-xs text-subtle">{row.hint}</p>}
          </div>
        ))}
      </dl>
    </section>
  );
}
