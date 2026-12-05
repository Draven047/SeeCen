// The six moments of the order story, drawn with the product's own design
// system and components. Sample data; nothing here calls a server.

import type { ComponentType, ReactNode } from 'react';
import { Check, CheckCheck, CircleCheck, Clock3, MessageCircle, Package, ShieldAlert, TriangleAlert } from 'lucide-react';
import { QueueRow } from '@/components/hub/QueueRow';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import type { ChapterId } from './content';
import { sampleTasks } from './fixtures';

function Panel({ title, meta, children, className }: { title: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('light-scope w-full overflow-hidden rounded-2xl border border-border bg-card text-foreground', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
        {meta}
      </div>
      {children}
    </div>
  );
}

const Row = ({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'minus' | 'good' }) => (
  <div className="flex items-baseline justify-between gap-4 py-2 text-[14px]">
    <dt className={strong ? 'font-medium text-foreground' : 'text-muted-foreground'}>{label}</dt>
    <dd className={cn('num', strong ? 'text-[17px] font-semibold' : 'font-medium', tone === 'good' ? 'text-success' : tone === 'minus' ? 'text-muted-foreground' : 'text-foreground')}>{value}</dd>
  </div>
);

function Placed() {
  return (
    <Panel title="New order" meta={<span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground"><Clock3 className="h-3.5 w-3.5" strokeWidth={1.7} />Dispatch in 43h</span>}>
      <div className="px-5 pb-5 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[13px] text-muted-foreground">SC-1223</p>
            <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">Meera Joshi</p>
            <p className="mt-0.5 text-[14px] text-muted-foreground">Koramangala, Bengaluru</p>
          </div>
          <p className="num text-[22px] font-semibold tracking-[-0.02em]">{formatCurrency(9870)}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-[13px]">
          <span className="rounded-md bg-muted px-2 py-1 text-foreground">Instagram</span>
          <span className="rounded-md bg-muted px-2 py-1 text-foreground">Cash on delivery</span>
          <span className="rounded-md bg-muted px-2 py-1 text-foreground">2 items</span>
        </div>
        <ul className="mt-4 divide-y divide-border border-t border-border text-[14px]">
          <li className="flex justify-between gap-4 py-2.5"><span>Washed Denim Jacket <span className="text-muted-foreground">× 1</span></span><span className="num text-muted-foreground">{formatCurrency(3190)}</span></li>
          <li className="flex justify-between gap-4 py-2.5"><span>Everyday Court Sneaker <span className="text-muted-foreground">× 2</span></span><span className="num text-muted-foreground">{formatCurrency(6680)}</span></li>
        </ul>
      </div>
    </Panel>
  );
}

function Checked() {
  return (
    <Panel title="Return risk · SC-1223" meta={<span className="inline-flex items-center gap-1.5 rounded-md bg-destructive/10 px-2 py-0.5 text-[13px] font-medium text-destructive"><ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.8} />High</span>}>
      <div className="px-5 pb-5 pt-4">
        <ul className="space-y-2 text-[14px] text-foreground">
          {['Cash on delivery, no upfront commitment', 'High order value', 'First order from this buyer', 'Placed from an impulse-prone channel'].map(reason => (
            <li key={reason} className="flex items-start gap-2.5"><span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />{reason}</li>
          ))}
        </ul>
        <div className="mt-5 rounded-xl bg-muted p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><MessageCircle className="h-3.5 w-3.5" strokeWidth={1.7} />WhatsApp to Meera</p>
          <p className="mt-2 text-[14px] leading-relaxed text-foreground">Hi Meera! This is SeeCen Delhi confirming your cash-on-delivery order SC-1223 for {formatCurrency(9870)}. Reply YES and we'll ship it today.</p>
          <p className="mt-3 ml-auto w-fit rounded-lg bg-success/15 px-3 py-1.5 text-[14px] font-medium text-success">YES 👍</p>
        </div>
        <p className="mt-4 flex items-center gap-2 text-[14px] font-medium text-success"><CheckCheck className="h-4 w-4" strokeWidth={1.8} />Confirmed by the buyer. Safe to ship.</p>
      </div>
    </Panel>
  );
}

function Dispatched() {
  const rows = sampleTasks.filter(task => task.kind === 'dispatch').slice(0, 2);
  return (
    <Panel title="Today · Dispatch" meta={<span className="num text-[13px] text-muted-foreground">3 to pack</span>}>
      <ul className="divide-y divide-border">
        {rows.map(task => <QueueRow key={task.id} task={task} inert />)}
        <li className="grid grid-cols-[20px_minmax(0,1fr)_auto_auto] items-center gap-x-4 px-5 py-3.5">
          <Package className="h-4 w-4 text-muted-foreground" strokeWidth={1.7} aria-hidden="true" />
          <div className="min-w-0">
            <p className="flex items-baseline gap-2"><span className="font-mono text-[12.5px] text-muted-foreground">SC-1223</span><span className="truncate text-[14px] font-medium">Meera Joshi</span></p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">Confirmed, ready to pack <span aria-hidden="true" className="mx-1.5 text-border-strong">·</span><span className="font-medium">Dispatch in 41h</span></p>
          </div>
          <p className="num text-[14px] font-medium">{formatCurrency(9870)}</p>
          <span className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground">Mark packed</span>
        </li>
      </ul>
    </Panel>
  );
}

function Rescued() {
  return (
    <Panel title="Failed delivery · SC-1223" meta={<span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-destructive"><TriangleAlert className="h-3.5 w-3.5" strokeWidth={1.8} />11h left to act</span>}>
      <div className="px-5 pb-5 pt-4">
        <p className="text-[15px] font-medium">Customer unavailable at address</p>
        <p className="mt-1 text-[14px] text-muted-foreground">Courier remark: “Consignee not available, call attempted.” Attempt 1 of 3.</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label="13 of 24 hours used">
          <div className="h-full w-[54%] rounded-full bg-destructive" />
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted-foreground"><span>Attempt failed 13h ago</span><span>Returns to you in 11h</span></div>
        <div className="mt-5 flex flex-wrap gap-2">
          <span className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-[14px] font-medium text-primary-foreground">Reattempt tomorrow</span>
          <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3.5 text-[14px] font-medium"><MessageCircle className="h-4 w-4" strokeWidth={1.7} />Ask the buyer</span>
        </div>
        <p className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-[14px] font-medium text-success"><CircleCheck className="h-4 w-4" strokeWidth={1.8} />Delivered on the second attempt</p>
      </div>
    </Panel>
  );
}

const LEDGER = [
  { courier: 'Metro Express', expected: 61240, received: 36179, oldest: 3, tone: 'bg-foreground/25', late: false },
  { courier: 'Northline', expected: 42810, received: 29429, oldest: 16, tone: 'bg-destructive', late: true },
  { courier: 'Swiftbee', expected: 18400, received: 14648, oldest: 9, tone: 'bg-warning', late: true },
];

function Reconciled() {
  return (
    <Panel title="COD by courier" meta={<span className="num text-[13px] text-muted-foreground">{formatCurrency(42194)} outstanding</span>}>
      <div className="px-5 pb-4 pt-2">
        <ul className="divide-y divide-border">
          {LEDGER.map(row => {
            const owed = row.expected - row.received;
            return (
              <li key={row.courier} className="py-3.5">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-[14px] font-medium">{row.courier}</p>
                  <p className="num text-[14px] font-semibold">{formatCurrency(owed)}</p>
                </div>
                <div className="mt-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                  <span className="h-full rounded-full bg-success/70" style={{ width: `${row.received / row.expected * 100}%` }} />
                  <span className={cn('h-full flex-1 rounded-full', row.tone)} />
                </div>
                <p className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                  <span className="num">{formatCurrency(row.received)} of {formatCurrency(row.expected)} received</span>
                  <span className={row.late ? 'font-medium text-foreground' : ''}>Oldest {row.oldest} days</span>
                </p>
              </li>
            );
          })}
        </ul>
        <p className="flex items-center gap-2 border-t border-border pt-3.5 text-[14px] font-medium text-success"><Check className="h-4 w-4" strokeWidth={2} />SC-1223 · {formatCurrency(9870)} matched to Metro Express payout</p>
      </div>
    </Panel>
  );
}

function Profit() {
  return (
    <Panel title="Profit on SC-1223" meta={<span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">Estimate</span>}>
      <dl className="px-5 pb-5 pt-3">
        <Row label="Order value" value={formatCurrency(9870)} />
        <Row label="Product cost" value={`− ${formatCurrency(5430)}`} tone="minus" />
        <Row label="Shipping" value={`− ${formatCurrency(149)}`} tone="minus" />
        <Row label="Payment and COD fees" value={`− ${formatCurrency(345)}`} tone="minus" />
        <div className="mt-2 border-t border-border pt-2"><Row label="You kept" value={formatCurrency(3946)} strong tone="good" /></div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label="40% margin"><div className="h-full w-[40%] rounded-full bg-success" /></div>
        <p className="mt-1.5 text-xs text-muted-foreground">40% margin. If it had come back: a loss of about {formatCurrency(300)} in shipping both ways.</p>
      </dl>
    </Panel>
  );
}

const PANELS: Record<ChapterId, ComponentType> = { placed: Placed, checked: Checked, dispatched: Dispatched, rescued: Rescued, reconciled: Reconciled, profit: Profit };

export function StoryPanel({ id }: { id: ChapterId }) {
  const Component = PANELS[id];
  return <Component />;
}
