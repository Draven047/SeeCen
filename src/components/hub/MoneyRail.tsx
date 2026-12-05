import { Link } from 'react-router-dom';
import { ArrowUpRight } from '@phosphor-icons/react';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import { AGE_BUCKETS, type AgeBucket } from '@/lib/cash';
import { Odometer } from '@/components/motion/Odometer';
import { motion } from 'framer-motion';
import { EASE_OUT, useSpotlight } from '@/components/motion/primitives';

const BUCKET_TONE: Record<AgeBucket, string> = { current: 'bg-white/55', late: 'bg-amber-400', overdue: 'bg-rose-400' };

export interface MoneyRailProps {
  outstanding: number;
  buckets: Record<AgeBucket, number>;
  payoutsDue: number;
  payoutCount: number;
  disputes: { count: number; amount: number };
  inert?: boolean;
  className?: string;
}

/** Where the store's cash is. The one ink card on the Hub: money deserves the weight. */
export function MoneyRail({ outstanding, buckets, payoutsDue, payoutCount, disputes, inert, className }: MoneyRailProps) {
  const total = Math.max(1, buckets.current + buckets.late + buckets.overdue);
  const { ref, onPointerMove } = useSpotlight<HTMLElement>();
  return (
    <section ref={ref} onPointerMove={onPointerMove} aria-labelledby="money-rail" className={cn('ink-card spotlight sheen relative min-w-0 rounded-2xl p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="money-rail" className="text-[13px] font-medium text-white/65">COD with couriers</h2>
        {!inert && (
          <Link to="/demo/finance?tab=cod" aria-label="Open the cash ledger" className="press flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-[background-color,transform] hover:rotate-45 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            <ArrowUpRight className="h-4 w-4" weight="bold" />
          </Link>
        )}
      </div>
      <Odometer value={formatCurrency(outstanding)} className="mt-3 block text-[34px] font-semibold leading-none tracking-[-0.04em] text-white" />

      {outstanding > 0 ? (
        <>
          <div className="mt-5 flex h-2 gap-1" role="img" aria-label={`By age: ${AGE_BUCKETS.map(bucket => `${bucket.label} ${formatCurrency(buckets[bucket.key])}`).join(', ')}`}>
            {AGE_BUCKETS.map((bucket, index) => buckets[bucket.key] > 0 && (
              <motion.span key={bucket.key} className={cn('h-full rounded-full', BUCKET_TONE[bucket.key])} initial={{ width: 0 }} animate={{ width: `${Math.max(4, buckets[bucket.key] / total * 100)}%` }} transition={{ duration: 1, delay: 0.25 + index * 0.12, ease: EASE_OUT }} />
            ))}
          </div>
          <dl className="mt-4 space-y-2">
            {AGE_BUCKETS.map(bucket => (
              <div key={bucket.key} className="flex items-center justify-between gap-3 text-[13px]">
                <dt className="flex items-center gap-2 text-white/60"><span aria-hidden="true" className={cn('h-2 w-2 rounded-full', BUCKET_TONE[bucket.key])} />{bucket.label}</dt>
                <dd className={cn('num font-semibold', buckets[bucket.key] > 0 ? 'text-white' : 'text-white/35')}>{formatCurrency(buckets[bucket.key])}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="mt-3 text-[13px] text-white/60">Every delivered COD order has been paid out.</p>
      )}

      <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-[13px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-white/60">Payouts on the way{payoutCount > 0 && <span className="text-white/35"> · {payoutCount}</span>}</dt>
          <dd className="num font-medium text-white">{formatCurrency(payoutsDue)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-white/60">Open courier disputes{disputes.count > 0 && <span className="text-white/35"> · {disputes.count}</span>}</dt>
          <dd className="num font-medium text-white">{formatCurrency(disputes.amount)}</dd>
        </div>
      </dl>
    </section>
  );
}
