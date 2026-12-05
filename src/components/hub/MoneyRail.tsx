import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import { AGE_BUCKETS, type AgeBucket } from '@/lib/cash';

const BUCKET_TONE: Record<AgeBucket, string> = { current: 'bg-foreground/25', late: 'bg-warning', overdue: 'bg-destructive' };

export interface MoneyRailProps {
  outstanding: number;
  buckets: Record<AgeBucket, number>;
  payoutsDue: number;
  payoutCount: number;
  disputes: { count: number; amount: number };
  inert?: boolean;
  className?: string;
}

/** Where the store's cash is: owed by couriers, on its way from channels, or in dispute. */
export function MoneyRail({ outstanding, buckets, payoutsDue, payoutCount, disputes, inert, className }: MoneyRailProps) {
  const total = Math.max(1, buckets.current + buckets.late + buckets.overdue);
  return (
    <section aria-labelledby="money-rail" className={cn('min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="money-rail" className="text-[15px] font-semibold text-foreground">Cash</h2>
        {!inert && (
          <Link to="/demo/finance?tab=cod" className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Finance<ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
          </Link>
        )}
      </div>

      <p className="mt-4 text-[13px] text-muted-foreground">COD with couriers</p>
      <p className="num mt-1 text-[28px] font-semibold leading-none tracking-[-0.03em] text-foreground">{formatCurrency(outstanding)}</p>

      {outstanding > 0 ? (
        <>
          <div className="mt-4 flex h-1.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`By age: ${AGE_BUCKETS.map(bucket => `${bucket.label} ${formatCurrency(buckets[bucket.key])}`).join(', ')}`}>
            {AGE_BUCKETS.map(bucket => buckets[bucket.key] > 0 && (
              <span key={bucket.key} className={cn('h-full rounded-full', BUCKET_TONE[bucket.key])} style={{ width: `${Math.max(3, buckets[bucket.key] / total * 100)}%` }} />
            ))}
          </div>
          <dl className="mt-3 space-y-1.5">
            {AGE_BUCKETS.map(bucket => (
              <div key={bucket.key} className="flex items-center justify-between gap-3 text-[13px]">
                <dt className="flex items-center gap-2 text-muted-foreground"><span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', BUCKET_TONE[bucket.key])} />{bucket.label}</dt>
                <dd className={cn('num', buckets[bucket.key] > 0 ? 'text-foreground' : 'text-subtle')}>{formatCurrency(buckets[bucket.key])}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="mt-3 text-[13px] text-muted-foreground">Every delivered COD order has been paid out.</p>
      )}

      <dl className="mt-4 space-y-2.5 border-t border-border pt-4 text-[13px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">Payouts on the way{payoutCount > 0 && <span className="text-subtle"> · {payoutCount}</span>}</dt>
          <dd className="num font-medium text-foreground">{formatCurrency(payoutsDue)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">Open courier disputes{disputes.count > 0 && <span className="text-subtle"> · {disputes.count}</span>}</dt>
          <dd className="num font-medium text-foreground">{formatCurrency(disputes.amount)}</dd>
        </div>
      </dl>
    </section>
  );
}
