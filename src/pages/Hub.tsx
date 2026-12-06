import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ArrowsClockwise } from '@phosphor-icons/react';
import { SellerOSLayout } from '@/components/layout/SellerOSLayout';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Brief } from '@/components/hub/Brief';
import { TodayQueue } from '@/components/hub/TodayQueue';
import { MoneyRail } from '@/components/hub/MoneyRail';
import { Health, type HealthRow } from '@/components/hub/Health';
import { Pulse, type PulseItem } from '@/components/hub/Pulse';
import { SalesChart } from '@/components/hub/SalesChart';
import { ChannelMix, TopProducts, type TopProduct } from '@/components/hub/Breakdowns';
import { HubSkeleton } from '@/components/hub/HubSkeleton';
import { MobileHub } from '@/components/hub/mobile/MobileHub';
import { useIsMobile } from '@/hooks/use-mobile';
import { brand, formatCurrency } from '@/config/brand';
import { can } from '@/config/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/StoreContext';
import { useWorkspace } from '@/hooks/useWorkspace';
import { useTaskActions } from '@/hooks/useTaskActions';
import { supabase } from '@/integrations/supabase/client';
import { CHANNEL_CONFIG, type SalesChannel } from '@/lib/channelConnectors';
import { codTotals } from '@/lib/cash';
import { dailyBrief } from '@/lib/dailyBrief';
import { channelRows, periodComparison, productRows, returnToOriginRate, type PulseMetric } from '@/lib/hubInsights';
import { getHubOperations, type HubOrder, type HubPeriod } from '@/lib/hubMetrics';
import { isAwaitingDispatch } from '@/lib/workQueue';
import { cn } from '@/lib/utils';
import { InView, Rise, Stagger } from '@/components/motion/primitives';

const PERIODS: { value: HubPeriod; label: string }[] = [
  { value: 'today', label: 'Today' }, { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' }, { value: 'all', label: 'All time' },
];
const COMPARISON: Record<HubPeriod, string | null> = { today: 'vs yesterday', '7d': 'vs previous 7 days', '30d': 'vs previous 30 days', all: null };
const METRIC_TITLE: Record<PulseMetric, string> = { value: 'Sales', orders: 'Orders', average: 'Average order', customers: 'Customers' };
const DAY = 86_400_000;

interface SalesTarget { target_amount: number; achieved_amount: number; start_date?: string; end_date?: string; quarter?: number; year?: number }

export default function Hub() {
  const { t } = useTranslation();
  const { role, user } = useAuth();
  const { currentStore } = useStore();
  const { data, tasks, loading, noStore, error, refreshing, refetch } = useWorkspace();
  const { run, ndrMessageLink } = useTaskActions();
  const [period, setPeriod] = useState<HubPeriod>('7d');
  const [metric, setMetric] = useState<PulseMetric>('value');
  const isMobile = useIsMobile();

  const canMoney = can(role, '/demo/finance');
  const canInsights = can(role, '/demo/analytics') || canMoney;
  const canTarget = ['admin', 'manager', 'sales'].includes(role || '');

  const { data: target = null } = useQuery({
    queryKey: ['sales-target', user?.id],
    enabled: !!user?.id && canTarget,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data: rows } = await supabase.from('sales_targets').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(10);
      const today = new Date().toLocaleDateString('en-CA');
      const now = new Date();
      return ((rows || []) as SalesTarget[]).find(item => item.start_date && item.end_date
        ? item.start_date <= today && item.end_date >= today
        : item.year === now.getFullYear() && item.quarter === Math.floor(now.getMonth() / 3) + 1) || null;
    },
  });

  const now = useMemo(() => new Date(data?.fetchedAt ?? Date.now()), [data?.fetchedAt]);
  const orders = useMemo(() => (data?.orders || []) as HubOrder[], [data]);
  const comparison = useMemo(() => periodComparison(orders, period, now), [orders, period, now]);
  const operations = useMemo(() => getHubOperations(orders, now), [orders, now]);
  const rto = useMemo(() => returnToOriginRate(orders, now), [orders, now]);
  const cash = useMemo(() => codTotals(data?.cod || [], now), [data, now]);
  const brief = useMemo(() => dailyBrief(tasks), [tasks]);

  const onTrack = useMemo(() => {
    const queued = new Set(tasks.map(task => task.orderId).filter(Boolean));
    return (data?.orders || []).filter(order => isAwaitingDispatch(order) && !queued.has(order.id)).length;
  }, [data, tasks]);

  const pulse = useMemo<PulseItem[]>(() => {
    const { totals, deltas, series } = comparison;
    return [
      { key: 'value', label: 'Sales', value: formatCurrency(totals.value), delta: deltas.value, trend: series.map(point => point.value) },
      { key: 'orders', label: 'Orders', value: String(totals.orders), delta: deltas.orders, trend: series.map(point => point.orders) },
      { key: 'average', label: 'Average order', value: formatCurrency(Math.round(totals.average)), delta: deltas.average, trend: series.map(point => point.average) },
      { key: 'customers', label: 'Customers', value: String(totals.customers), delta: deltas.customers, trend: series.map(point => point.customers) },
    ];
  }, [comparison]);

  const channels = useMemo(() => channelRows(comparison.current.inPeriod), [comparison]);

  const products = useMemo<TopProduct[]>(() => {
    if (!data) return [];
    // Selling pace over the last fortnight tells how long today's stock lasts.
    const since = now.getTime() - 14 * DAY;
    const recent = productRows(orders.filter(order => new Date(order.created_at || '').getTime() >= since), 999);
    const pace = new Map(recent.map(row => [row.id, row.units / 14]));
    const stock = new Map(data.stock.map(item => [item.product_id || '', item.quantity]));
    return productRows(comparison.current.inPeriod, 5).map(row => {
      const left = stock.has(row.id) ? stock.get(row.id)! : null;
      const perDay = pace.get(row.id) || 0;
      return {
        id: row.id, name: data.products[row.id]?.name || 'Product', image: data.products[row.id]?.image || null,
        value: row.value, units: row.units, stock: left, coverDays: left !== null && perDay > 0 ? left / perDay : null,
      };
    });
  }, [data, orders, comparison, now]);

  const health = useMemo<HealthRow[]>(() => {
    const rows: HealthRow[] = [];
    if (operations.dispatchScore !== null) {
      rows.push({ label: 'Dispatched on time', value: `${operations.dispatchScore}%`, meter: operations.dispatchScore, tone: operations.dispatchScore >= 90 ? 'good' : operations.dispatchScore >= 75 ? 'watch' : 'bad', hint: 'Last 30 days' });
    }
    if (rto.rate !== null) {
      rows.push({ label: 'Returned to origin', value: `${rto.rate.toFixed(1)}%`, meter: Math.min(100, rto.rate * 2.5), tone: rto.rate <= 10 ? 'good' : rto.rate <= 25 ? 'watch' : 'bad', hint: `${rto.failed} of ${rto.outcomes} parcels, last 30 days` });
    }
    rows.push({ label: 'With couriers now', value: String(operations.inTransit) });
    if (target && Number(target.target_amount) > 0) {
      const share = Math.round(operations.monthValue / Number(target.target_amount) * 100);
      rows.push({ label: 'Month target', value: `${share}%`, meter: share, tone: 'neutral', hint: `${formatCurrency(operations.monthValue)} of ${formatCurrency(Number(target.target_amount))}` });
    }
    return rows;
  }, [operations, rto, target]);

  const payouts = useMemo(() => {
    const pending = (data?.settlements || []).filter(row => row.status === 'pending');
    return { amount: pending.reduce((sum, row) => sum + (Number(row.net_amount) || 0), 0), count: pending.length };
  }, [data]);
  const disputes = useMemo(() => {
    const open = (data?.disputes || []).filter(row => row.status === 'open');
    return { count: open.length, amount: open.reduce((sum, row) => sum + (Number(row.claimed_amount) || 0), 0) };
  }, [data]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLine = now.toLocaleDateString(brand.locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const channelLabel = (name: string) => t(CHANNEL_CONFIG[name as SalesChannel]?.label || name.replace(/_/g, ' '));

  if (loading) return <SellerOSLayout><HubSkeleton /></SellerOSLayout>;

  const updated = now.toLocaleTimeString(brand.locale, { hour: 'numeric', minute: '2-digit' });

  if (isMobile && !noStore && !error) {
    return (
      <SellerOSLayout>
        <MobileHub
          greeting={greeting} dateLine={now.toLocaleDateString(brand.locale, { weekday: 'short', day: 'numeric', month: 'short' })} brief={brief}
          tasks={tasks} run={run} messageHref={ndrMessageLink} onTrack={onTrack}
          canMoney={canMoney} canInsights={canInsights} cash={cash} payouts={payouts} disputes={disputes} health={health}
          periods={PERIODS.map(item => ({ value: item.value, label: t(item.label) }))} period={period} setPeriod={setPeriod}
          metric={metric} setMetric={setMetric} pulse={pulse} series={comparison.series} comparison={COMPARISON[period]}
          channels={channels} channelLabel={channelLabel} products={products}
          refetch={() => refetch()} refreshing={refreshing} updated={updated}
        />
      </SellerOSLayout>
    );
  }

  return (
    <SellerOSLayout>
      <Stagger className="mx-auto max-w-[1240px]">
        <Rise as="header" className="pb-7 pt-2 sm:pb-9">
          <p className="text-[13px] font-medium text-muted-foreground">{greeting}, demo admin<span aria-hidden="true" className="mx-1.5 text-border-strong">·</span>{dateLine}</p>
          <h1 className="sr-only">{t('Hub')}</h1>
          {noStore ? (
            <p className="mt-3 text-[22px] font-medium tracking-tight text-foreground">Choose a store to see what needs you today.</p>
          ) : error ? (
            <div className="mt-3 flex flex-wrap items-center gap-3" role="alert">
              <p className="text-[22px] font-medium tracking-tight text-foreground">We could not load this store.</p>
              <button type="button" onClick={() => refetch()} className="text-sm font-medium text-primary underline-offset-4 hover:underline">Try again</button>
            </div>
          ) : <Brief parts={brief} className="mt-3" />}
        </Rise>

        {!noStore && !error && (
          <>
            <div className="grid items-start gap-4 xl:grid-cols-12 xl:gap-5">
              <Rise className="min-w-0 xl:col-span-8">
                <TodayQueue
                  tasks={tasks}
                  onAction={task => run(task)}
                  messageHref={ndrMessageLink}
                  footnote={onTrack > 0 ? `${onTrack} more order${onTrack === 1 ? ' is' : 's are'} on schedule` : null}
                />
              </Rise>
              <div className="grid gap-4 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-1 xl:gap-5">
                {canMoney && <Rise><MoneyRail outstanding={cash.outstanding} buckets={cash.buckets} payoutsDue={payouts.amount} payoutCount={payouts.count} disputes={disputes} /></Rise>}
                <Rise><Health rows={health} /></Rise>
              </div>
            </div>

            {canInsights && (
              <InView as="section" className="mt-12">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.03em] text-foreground">Business</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">Cancelled and declined orders are left out.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <SegmentedControl<HubPeriod> label="Reporting period" value={period} options={PERIODS.map(item => ({ value: item.value, label: t(item.label) }))} onValueChange={setPeriod} />
                    <button type="button" onClick={() => refetch()} aria-label="Refresh" className="press inline-flex h-10 w-10 items-center justify-center rounded-full bg-card text-foreground shadow-card transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <ArrowsClockwise className={cn('h-[18px] w-[18px]', refreshing && 'animate-spin')} />
                    </button>
                  </div>
                </div>

                <Pulse items={pulse} selected={metric} onSelect={setMetric} comparison={COMPARISON[period]} />

                <div className="mt-4 grid items-stretch gap-4 lg:mt-5 xl:grid-cols-12 xl:gap-5">
                  <section aria-labelledby="hub-chart" className="surface lift min-w-0 p-5 hover:translate-y-0 xl:col-span-8">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 id="hub-chart" className="text-[13px] font-medium text-muted-foreground">{METRIC_TITLE[metric]} over time</h3>
                        <p className="num mt-1 text-[26px] font-semibold leading-none tracking-[-0.035em] text-foreground">{pulse.find(item => item.key === metric)?.value}</p>
                      </div>
                      <p className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-3.5 rounded-full bg-[linear-gradient(90deg,hsl(var(--brand)),hsl(var(--signal)))]" />This period</span>
                        {COMPARISON[period] && <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0 w-3.5 border-t-[1.5px] border-dashed border-subtle" />Previous</span>}
                      </p>
                    </div>
                    {comparison.totals.orders === 0 ? (
                      <div className="flex h-[240px] flex-col items-center justify-center text-center">
                        <p className="text-sm font-medium text-foreground">No sales in this period</p>
                        <button type="button" onClick={() => setPeriod('all')} className="mt-1 text-[13px] text-primary underline-offset-4 hover:underline">View all time</button>
                      </div>
                    ) : <div className="mt-4"><SalesChart series={comparison.series} metric={metric} comparison={COMPARISON[period]} /></div>}
                  </section>
                  <ChannelMix className="xl:col-span-4" rows={channels} labelFor={channelLabel} />
                </div>

                <InView><TopProducts className="mt-4 lg:mt-5" rows={products} /></InView>
              </InView>
            )}

            <p className="mt-8 flex items-center gap-2 text-xs text-subtle"><span className="live-dot h-1.5 w-1.5 rounded-full bg-success text-success" />Live · updated {updated} · refreshes every minute</p>
          </>
        )}
      </Stagger>
    </SellerOSLayout>
  );
}
