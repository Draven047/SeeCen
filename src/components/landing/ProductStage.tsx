// The Hub, rendered live from the product's own components and the same queue
// engine, inside a faithful copy of the workspace frame.

import { Bell, CircleHelp, PanelLeftClose, Plus, Search, Store } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { Brief } from '@/components/hub/Brief';
import { Health } from '@/components/hub/Health';
import { MoneyRail } from '@/components/hub/MoneyRail';
import { TodayQueue } from '@/components/hub/TodayQueue';
import { NAV_GROUPS } from '@/config/navigation';
import { cn } from '@/lib/utils';
import { sampleBrief, sampleCash, sampleDate, sampleStore, sampleTasks } from './fixtures';
import { Scaled } from './Scaled';

const BADGES: Record<string, number> = { '/demo/orders': 3, '/demo/inventory': 1, '/demo/ndr': 1, '/demo/finance': 2 };
export const STAGE_WIDTH = 1360;
export const STAGE_HEIGHT = 830;

function Workspace() {
  return (
    <div className="light-scope workspace flex h-full w-full bg-background text-foreground" style={{ fontSize: 14 }}>
      <aside className="flex w-[232px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="flex h-14 items-center justify-between pl-4 pr-2.5">
          <div className="flex items-center gap-2.5"><BrandMark className="h-6 w-6 rounded-md" /><span className="text-[15px] font-semibold tracking-tight">SeeCen</span></div>
          <PanelLeftClose className="mr-2 h-4 w-4 text-sidebar-muted" strokeWidth={1.6} />
        </div>
        <div className="space-y-2 px-3 pb-3">
          <div className="flex h-8 items-center gap-2 rounded-md border border-sidebar-border bg-background px-2.5 text-[13px] font-medium"><Store className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />{sampleStore}</div>
          <div className="flex h-8 items-center gap-2 rounded-md border border-sidebar-border bg-background px-2.5 text-[13px] text-sidebar-muted"><Search className="h-3.5 w-3.5" strokeWidth={1.8} /><span className="flex-1">Search or jump to</span><span className="font-mono text-[11px] text-subtle">⌘K</span></div>
        </div>
        <div className="space-y-5 px-3">
          {NAV_GROUPS.slice(0, 3).map((group, index) => (
            <div key={group.label}>
              {index > 0 && <p className="px-2.5 pb-1.5 text-[11.5px] font-medium text-subtle">{group.label}</p>}
              <div className="space-y-px">
                {group.items.map(item => {
                  const active = item.path === '/demo/dashboard';
                  return (
                    <div key={item.path} className={cn('flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13.5px]', active ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : 'text-sidebar-foreground')}>
                      <item.icon className={cn('h-4 w-4', active ? 'text-primary' : 'text-sidebar-muted')} strokeWidth={1.6} />
                      <span className="flex-1">{item.label}</span>
                      {BADGES[item.path] && <span className="num text-[11.5px] font-medium text-sidebar-muted">{BADGES[item.path]}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-8">
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-success" />{sampleStore}<span className="text-border-strong">/</span><span className="font-medium text-foreground">Hub</span></p>
          <div className="flex items-center gap-4 text-muted-foreground">
            <CircleHelp className="h-[18px] w-[18px]" strokeWidth={1.6} />
            <span className="relative"><Bell className="h-[18px] w-[18px]" strokeWidth={1.6} /><span className="num absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground ring-2 ring-background">7</span></span>
            <span className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground"><Plus className="h-3.5 w-3.5" strokeWidth={2} />New order</span>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden px-10 pt-7">
          <p className="text-[13px] text-muted-foreground">{sampleDate}<span className="mx-1.5 text-border-strong">·</span>{sampleStore}</p>
          <Brief parts={sampleBrief} className="mt-3 !max-w-[46ch] !text-[26px]" />
          <div className="mt-9 grid grid-cols-12 items-start gap-5">
            <TodayQueue className="col-span-8" tasks={sampleTasks} inert limit={6} footnote="2 more orders are on schedule" />
            <div className="col-span-4 grid gap-5">
              <MoneyRail inert outstanding={sampleCash.outstanding} buckets={sampleCash.buckets} payoutsDue={6571} payoutCount={1} disputes={{ count: 1, amount: 120 }} />
              <Health rows={[{ label: 'Dispatched on time', value: '97%', meter: 97, tone: 'good', hint: 'Last 30 days' }, { label: 'Returned to origin', value: '6.9%', meter: 17, tone: 'good', hint: '2 of 29 parcels, last 30 days' }]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A non-interactive picture of the Hub. Screen readers get the caption instead. */
export function ProductStage({ className }: { className?: string }) {
  return (
    <div className={cn('lp-frame', className)} role="img" aria-label="The SeeCen Hub: a two-sentence summary of the day, a ranked list of orders, deliveries and cash that need attention, and a panel showing cash owed by couriers.">
      <div aria-hidden="true" inert className="pointer-events-none select-none" style={{ containerType: 'inline-size' }}>
        <Scaled width={STAGE_WIDTH} height={STAGE_HEIGHT}><Workspace /></Scaled>
      </div>
    </div>
  );
}
