import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { brand, formatCurrency } from '@/config/brand';
import { AGE_BUCKETS, ageBucket, codAgeDays, codOutstanding, codTotals, courierLedger, type AgeBucket, type CodRow } from '@/lib/cash';
import { COD_LATE_DAYS } from '@/lib/workQueue';
import { cn } from '@/lib/utils';

const BUCKET_TONE: Record<AgeBucket, string> = { current: 'bg-foreground/25', late: 'bg-warning', overdue: 'bg-destructive' };
const UNASSIGNED = 'Unassigned courier';

export type LedgerRow = CodRow & { order?: { order_number?: string | null; customer?: { name?: string | null } | null } | null };

function AgeBar({ buckets, className }: { buckets: Record<AgeBucket, number>; className?: string }) {
  const total = buckets.current + buckets.late + buckets.overdue;
  if (total <= 0) return <div className={cn('h-1.5 rounded-full bg-muted', className)} aria-hidden="true" />;
  return (
    <div className={cn('flex h-1.5 gap-0.5 overflow-hidden rounded-full', className)} role="img" aria-label={`Unpaid by age: ${AGE_BUCKETS.map(bucket => `${bucket.label} ${formatCurrency(buckets[bucket.key])}`).join(', ')}`}>
      {AGE_BUCKETS.map(bucket => buckets[bucket.key] > 0 && (
        <span key={bucket.key} className={cn('h-full rounded-full', BUCKET_TONE[bucket.key])} style={{ width: `${Math.max(4, buckets[bucket.key] / total * 100)}%` }} />
      ))}
    </div>
  );
}

const shortDate = (value: string | null | undefined) => {
  const date = new Date(value || '');
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(brand.locale, { day: 'numeric', month: 'short' });
};

export interface CodLedgerProps {
  rows: LedgerRow[];
  /** Courier to open and bring into view, from ?courier= in the URL. */
  focusCourier?: string | null;
  onFocusCourier?: (courier: string | null) => void;
  onMarkReceived: (row: LedgerRow) => void;
  busyId?: string | null;
  now?: Date;
}

/**
 * Cash-on-delivery money by courier: what each one collected, what has
 * arrived, and how long the rest has been outstanding.
 */
export function CodLedger({ rows, focusCourier, onFocusCourier, onMarkReceived, busyId, now: nowProp }: CodLedgerProps) {
  const now = useMemo(() => nowProp ?? new Date(), [nowProp]);
  const ledger = useMemo(() => courierLedger(rows, now), [rows, now]);
  const totals = useMemo(() => codTotals(rows, now), [rows, now]);
  const sums = useMemo(() => ledger.reduce((acc, row) => ({ expected: acc.expected + row.expected, received: acc.received + row.received, orders: acc.orders + row.orders }), { expected: 0, received: 0, orders: 0 }), [ledger]);
  const [open, setOpen] = useState<string | null>(focusCourier || null);

  useEffect(() => { if (focusCourier) setOpen(focusCourier); }, [focusCourier]);

  const unpaidFor = (courier: string) => rows
    .filter(row => (row.courier || UNASSIGNED) === courier && codOutstanding(row) > 0)
    .map(row => ({ row, days: codAgeDays(row, now), amount: codOutstanding(row) }))
    .sort((a, b) => b.days - a.days);

  const toggle = (courier: string) => {
    const next = open === courier ? null : courier;
    setOpen(next);
    onFocusCourier?.(next);
  };

  if (ledger.length === 0) return null;

  return (
    <section aria-labelledby="cod-ledger" className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-border px-4 py-4 sm:px-5">
        <div>
          <h3 id="cod-ledger" className="text-[15px] font-semibold text-foreground">COD by courier</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Cash collected at the door, and how much of it has reached you.</p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {AGE_BUCKETS.map(bucket => (
            <li key={bucket.key} className="flex items-center gap-1.5" title={bucket.hint}>
              <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', BUCKET_TONE[bucket.key])} />{bucket.label}
            </li>
          ))}
        </ul>
      </header>

      <div className="hidden grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))_minmax(0,0.7fr)_minmax(0,1.3fr)_20px] gap-x-4 border-b border-border px-5 py-2 text-xs text-subtle lg:grid">
        <span>Courier</span><span className="text-right">Expected</span><span className="text-right">Received</span><span className="text-right">Outstanding</span><span className="text-right">Oldest</span><span>By age</span><span />
      </div>

      <ul className="divide-y divide-border">
        {ledger.map(entry => {
          const expanded = open === entry.courier;
          const unpaid = expanded ? unpaidFor(entry.courier) : [];
          const late = unpaid.filter(item => item.days >= COD_LATE_DAYS);
          const onTime = unpaid.filter(item => item.days < COD_LATE_DAYS);
          const panelId = `cod-courier-${entry.courier.replace(/\W+/g, '-')}`;
          return (
            <li key={entry.courier} data-courier={entry.courier} className={cn(expanded && 'bg-muted/30')}>
              <button
                type="button"
                onClick={() => toggle(entry.courier)}
                aria-expanded={expanded}
                aria-controls={panelId}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-x-4 gap-y-2 px-4 py-3.5 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))_minmax(0,0.7fr)_minmax(0,1.3fr)_20px]"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-foreground">{entry.courier}</span>
                  <span className="block text-xs text-muted-foreground">{entry.orders} order{entry.orders === 1 ? '' : 's'}</span>
                </span>
                <span className="num hidden text-right text-[13px] text-muted-foreground lg:block">{formatCurrency(entry.expected)}</span>
                <span className="num hidden text-right text-[13px] text-muted-foreground lg:block">{formatCurrency(entry.received)}</span>
                <span className={cn('num text-right text-[14px] font-medium', entry.outstanding > 0 ? 'text-foreground' : 'text-subtle')}>
                  {formatCurrency(entry.outstanding)}
                  <span className="block text-xs font-normal text-muted-foreground lg:hidden">{entry.outstanding > 0 ? `oldest ${entry.oldestDays}d` : 'all received'}</span>
                </span>
                <span className={cn('num hidden text-right text-[13px] lg:block', entry.oldestDays >= 15 ? 'text-destructive' : entry.oldestDays >= COD_LATE_DAYS ? 'text-warning' : 'text-muted-foreground')}>
                  {entry.outstanding > 0 ? `${entry.oldestDays} day${entry.oldestDays === 1 ? '' : 's'}` : '—'}
                </span>
                <span className="col-span-3 lg:col-span-1 lg:col-start-6 lg:row-start-1"><AgeBar buckets={entry.buckets} /></span>
                <ChevronDown aria-hidden="true" strokeWidth={1.6} className={cn('row-start-1 h-4 w-4 justify-self-end text-subtle transition-transform lg:col-start-7', 'col-start-3', expanded && 'rotate-180')} />
              </button>

              {expanded && (
                <div id={panelId} className="border-t border-border px-4 pb-4 pt-3 sm:px-5">
                  {unpaid.length === 0 ? (
                    <p className="text-[13px] text-muted-foreground">Everything this courier collected has been received.</p>
                  ) : (
                    [{ key: 'late', title: `Past the weekly cycle · ${late.length} order${late.length === 1 ? '' : 's'}`, items: late }, { key: 'current', title: `Within the cycle · ${onTime.length} order${onTime.length === 1 ? '' : 's'}`, items: onTime }]
                      .filter(group => group.items.length > 0)
                      .map(group => (
                        <div key={group.key} className="mt-2 first:mt-0">
                          <p className={cn('flex items-baseline justify-between gap-3 pb-1 text-xs font-medium', group.key === 'late' ? 'text-warning' : 'text-muted-foreground')}>
                            <span>{group.title}</span>
                            <span className="num">{formatCurrency(group.items.reduce((sum, item) => sum + item.amount, 0))}</span>
                          </p>
                          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                            {group.items.map(({ row, days, amount }) => (
                              <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-3 py-2.5 text-[13px] sm:gap-x-4">
                                <span className="min-w-0">
                                  <span className="font-mono text-[12.5px] text-foreground">{row.order_number || row.order?.order_number || '—'}</span>
                                  <span className="flex flex-wrap gap-x-1.5 text-xs text-muted-foreground">
                                    <span>Delivered {shortDate(row.delivered_at || row.created_at)}</span>
                                    <span className={cn('num', ageBucket(days) === 'overdue' ? 'text-destructive' : ageBucket(days) === 'late' ? 'text-warning' : '')}>{days} day{days === 1 ? '' : 's'} ago</span>
                                  </span>
                                </span>
                                <span className="num font-medium text-foreground">{formatCurrency(amount)}</span>
                                <Button variant="outline" size="sm" disabled={busyId === row.id} onClick={() => onMarkReceived(row)} className="h-8 min-w-[112px] px-3 text-[13px] shadow-none">
                                  {busyId === row.id ? <Loader2 className="animate-spin" aria-label="Saving" /> : 'Mark received'}
                                </Button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <footer className="grid grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-x-4 border-t border-border bg-muted/30 px-4 py-3 text-[13px] sm:px-5 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))_minmax(0,0.7fr)_minmax(0,1.3fr)_20px]">
        <span className="font-medium text-foreground">Total <span className="font-normal text-muted-foreground">· {sums.orders} order{sums.orders === 1 ? '' : 's'}</span></span>
        <span className="num hidden text-right text-muted-foreground lg:block">{formatCurrency(sums.expected)}</span>
        <span className="num hidden text-right text-muted-foreground lg:block">{formatCurrency(sums.received)}</span>
        <span className="num text-right font-semibold text-foreground">{formatCurrency(totals.outstanding)}</span>
        <span className="num hidden text-right text-muted-foreground lg:block">{totals.outstanding > 0 ? `${totals.oldestDays} day${totals.oldestDays === 1 ? '' : 's'}` : '—'}</span>
        <span className="hidden lg:block"><AgeBar buckets={totals.buckets} /></span>
        <span />
      </footer>
    </section>
  );
}
