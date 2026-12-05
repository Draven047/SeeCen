// The Hub, designed for a phone first: one thumb, short glances, big targets.

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, HandSwipeRight, ShieldWarning, Timer, WarningDiamond } from '@phosphor-icons/react';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import { Odometer } from '@/components/motion/Odometer';
import { TabPill } from '@/components/motion/TabPill';
import { InView, Rise, Stagger } from '@/components/motion/primitives';
import { TASK_GROUPS, summariseQueue, type TaskGroup, type WorkTask } from '@/lib/workQueue';
import type { BriefPart } from '@/lib/dailyBrief';
import type { HubPeriod } from '@/lib/hubMetrics';
import type { ChannelRow, PulseMetric, SeriesPoint } from '@/lib/hubInsights';
import type { AgeBucket } from '@/lib/cash';
import { Brief } from '../Brief';
import { MoneyRail } from '../MoneyRail';
import { Health, type HealthRow } from '../Health';
import { PulseCard, type PulseItem } from '../Pulse';
import { SalesChart } from '../SalesChart';
import { ChannelMix, TopProductsList, type TopProduct } from '../Breakdowns';
import { SwipeTask } from './SwipeTask';
import { TaskSheet } from './TaskSheet';
import { PullToRefresh } from './PullToRefresh';

type Filter = 'all' | TaskGroup;
const HINT_KEY = 'seecen-swipe-hint-seen';

export interface MobileHubProps {
  greeting: string;
  dateLine: string;
  brief: BriefPart[];
  tasks: WorkTask[];
  run: (task: WorkTask) => Promise<boolean | void>;
  messageHref: (task: WorkTask) => string | null;
  onTrack: number;
  canMoney: boolean;
  canInsights: boolean;
  cash: { outstanding: number; buckets: Record<AgeBucket, number> };
  payouts: { amount: number; count: number };
  disputes: { count: number; amount: number };
  health: HealthRow[];
  periods: { value: HubPeriod; label: string }[];
  period: HubPeriod;
  setPeriod: (period: HubPeriod) => void;
  metric: PulseMetric;
  setMetric: (metric: PulseMetric) => void;
  pulse: PulseItem[];
  series: SeriesPoint[];
  comparison: string | null;
  channels: ChannelRow[];
  channelLabel: (name: string) => string;
  products: TopProduct[];
  refetch: () => unknown;
  refreshing: boolean;
  updated: string;
}

export function MobileHub(props: MobileHubProps) {
  const { tasks } = props;
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<WorkTask | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [hint, setHint] = useState(() => { try { return localStorage.getItem(HINT_KEY) !== '1'; } catch { return false; } });
  const summary = useMemo(() => summariseQueue(tasks), [tasks]);

  const counts = useMemo(() => {
    const map: Record<Filter, number> = { all: tasks.length, dispatch: 0, deliveries: 0, cash: 0, stock: 0 };
    tasks.forEach(task => { map[task.group] += 1; });
    return map;
  }, [tasks]);
  const active: Filter = filter !== 'all' && counts[filter] === 0 ? 'all' : filter;
  const visible = active === 'all' ? tasks : tasks.filter(task => task.group === active);
  const shown = showAll ? visible : visible.slice(0, 6);

  const run = async (task: WorkTask) => {
    if (hint) { setHint(false); try { localStorage.setItem(HINT_KEY, '1'); } catch { /* storage unavailable */ } }
    return props.run(task);
  };

  const chips = [
    { key: 'dispatch' as const, label: 'Past dispatch', value: summary.overdueDispatch, icon: Timer },
    { key: 'deliveries' as const, label: 'Failed', value: summary.byKind.ndr, icon: WarningDiamond },
    { key: 'dispatch' as const, label: 'COD to confirm', value: summary.byKind.cod_confirm, icon: ShieldWarning },
  ];

  const jumpTo = (group: Filter) => {
    setFilter(group);
    document.getElementById('m-queue')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <PullToRefresh onRefresh={props.refetch} refreshing={props.refreshing}>
      <Stagger className="-mx-1 space-y-5">
        {/* Large title, like a native app */}
        <Rise as="header" className="px-1 pt-1">
          <p className="text-[13px] font-medium text-muted-foreground">{props.greeting} · {props.dateLine}</p>
          <h1 className="mt-1 text-[34px] font-semibold leading-none tracking-[-0.045em] text-foreground">Today</h1>
        </Rise>

        {/* The day at a glance */}
        <Rise>
          <section aria-label="Summary" className="ink-card sheen relative overflow-hidden rounded-[26px] p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[13px] text-white/60">Things that need you</p>
                <Odometer value={String(tasks.length)} className="mt-1 block text-[56px] font-semibold leading-none tracking-[-0.06em] text-white" />
              </div>
              <div className="text-right">
                <p className="text-[12px] text-white/55">Money at stake</p>
                <p className="num mt-1 text-[20px] font-semibold tracking-[-0.03em] text-white">{formatCurrency(summary.moneyAtRisk)}</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {chips.map(chip => (
                <button key={chip.label} type="button" onClick={() => jumpTo(chip.value ? chip.key : 'all')} className="press flex min-h-[72px] flex-col justify-between rounded-2xl bg-white/[0.08] p-3 text-left active:bg-white/[0.14]">
                  <chip.icon className={cn('h-5 w-5', chip.value ? 'text-rose-300' : 'text-white/40')} weight="duotone" />
                  <span>
                    <span className="num block text-[20px] font-semibold leading-none text-white">{chip.value}</span>
                    <span className="mt-1 block text-[11px] leading-tight text-white/60">{chip.label}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </Rise>

        <Rise className="px-1"><Brief parts={props.brief} className="!text-[19px] !leading-[1.35] text-subtle" /></Rise>

        {/* The queue */}
        <Rise as="div">
          <section id="m-queue" aria-labelledby="m-queue-title" className="scroll-mt-[84px]">
            <div className="sticky top-[72px] z-20 -mx-4 bg-background/85 px-4 pb-3 pt-2 backdrop-blur-xl">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <h2 id="m-queue-title" className="text-[20px] font-semibold tracking-[-0.03em] text-foreground">To do</h2>
                <AnimatePresence>
                  {hint && tasks.length > 0 && (
                    <motion.p initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                      <motion.span animate={{ x: [0, 6, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }} className="flex"><HandSwipeRight className="h-4 w-4" weight="duotone" /></motion.span>
                      Swipe right to act
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              {tasks.length > 0 && (
                <TabPill<Filter>
                  label="Filter the queue"
                  value={active}
                  onChange={key => { setFilter(key); setShowAll(false); }}
                  items={[{ key: 'all', label: 'All', count: counts.all }, ...TASK_GROUPS.filter(group => counts[group.key] > 0).map(group => ({ key: group.key, label: group.label, count: counts[group.key] }))]}
                  className="w-full"
                />
              )}
            </div>
            {tasks.length === 0 ? (
              <div className="surface flex flex-col items-center px-6 py-10 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-success/10"><CheckCircle className="h-7 w-7 text-success" weight="duotone" /></span>
                <p className="mt-3 text-[17px] font-semibold text-foreground">All clear</p>
                <p className="mt-1 text-[14px] text-muted-foreground">New work shows up here the moment it needs you.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {shown.map(task => <SwipeTask key={task.id} task={task} onRun={run} onOpen={setOpen} />)}
                </AnimatePresence>
              </ul>
            )}
            {(visible.length > 6 || props.onTrack > 0) && (
              <div className="mt-3 flex items-center justify-between px-1 text-[13px]">
                <span className="text-muted-foreground">{props.onTrack > 0 ? `${props.onTrack} more on schedule` : ''}</span>
                {visible.length > 6 && <button type="button" onClick={() => setShowAll(value => !value)} className="press h-10 rounded-full bg-card px-4 font-medium text-foreground shadow-card">{showAll ? 'Show fewer' : `Show all ${visible.length}`}</button>}
              </div>
            )}
          </section>
        </Rise>

        {props.canMoney && <InView><MoneyRail outstanding={props.cash.outstanding} buckets={props.cash.buckets} payoutsDue={props.payouts.amount} payoutCount={props.payouts.count} disputes={props.disputes} className="rounded-[26px]" /></InView>}
        <InView><Health rows={props.health} className="rounded-[26px]" /></InView>

        {props.canInsights && (
          <InView as="section">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-[20px] font-semibold tracking-[-0.03em] text-foreground">Business</h2>
            </div>
            <TabPill<HubPeriod> label="Reporting period" value={props.period} onChange={props.setPeriod} items={props.periods.map(p => ({ key: p.value, label: p.label }))} className="w-full" />
            {/* Swipe through the four numbers */}
            <div className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 scrollbar-none" role="tablist" aria-label="Headline metrics">
              {props.pulse.map(item => (
                <PulseCard key={item.key} item={item} active={props.metric === item.key} onSelect={props.setMetric} comparison={props.comparison} className="w-[72%] shrink-0 snap-start rounded-[22px]" />
              ))}
            </div>
            <div className="surface mt-3 rounded-[26px] p-4">
              <p className="text-[13px] text-muted-foreground">{props.pulse.find(item => item.key === props.metric)?.label} over time</p>
              <p className="num mt-1 text-[26px] font-semibold leading-none tracking-[-0.035em] text-foreground">{props.pulse.find(item => item.key === props.metric)?.value}</p>
              <div className="-mx-2 mt-3"><SalesChart series={props.series} metric={props.metric} comparison={props.comparison} height={210} /></div>
            </div>
            <ChannelMix rows={props.channels} labelFor={props.channelLabel} className="mt-3 rounded-[26px]" />
            <TopProductsList rows={props.products} className="mt-3 rounded-[26px]" />
          </InView>
        )}

        <p className="flex items-center justify-center gap-2 pb-2 text-xs text-subtle"><span className="live-dot h-1.5 w-1.5 rounded-full bg-success text-success" />Live · updated {props.updated} · pull down to refresh</p>
      </Stagger>

      <TaskSheet task={open} onClose={() => setOpen(null)} onRun={run} messageHref={props.messageHref} />
    </PullToRefresh>
  );
}
