// Small live pieces of the product for the feature grid.

import { ArrowElbowDownLeft as CornerDownLeft, Receipt as FileText, Package, MagnifyingGlass as Search, ShoppingCartSimple as ShoppingCart, Sparkle as Sparkles, UsersThree as Users, Lightning as Zap } from '@phosphor-icons/react';
import { TodayQueue } from '@/components/hub/TodayQueue';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import { sampleTasks } from './fixtures';

export function QueueTile() {
  return <div className="light-scope"><TodayQueue tasks={sampleTasks.slice(0, 4)} inert limit={4} className="rounded-b-none" /></div>;
}

export function CommandTile() {
  const rows = [
    { icon: Zap, label: 'Hand to courier', hint: 'SC-1193 Nisha Iyer', active: true },
    { icon: ShoppingCart, label: 'SC-1223', hint: formatCurrency(9870) },
    { icon: Users, label: 'Meera Joshi', hint: '+91 90000 10014' },
    { icon: Package, label: 'Washed Denim Jacket', hint: 'NS-DNM-JKT' },
  ];
  return (
    <div className="light-scope overflow-hidden rounded-t-xl border border-b-0 border-border bg-popover text-foreground shadow-lg">
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3 text-[14px]"><Search className="h-4 w-4 text-muted-foreground" /><span>sc-12</span><span className="lp-caret" /></div>
      <ul className="p-1.5">
        {rows.map(row => (
          <li key={row.label} className={cn('flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px]', row.active && 'bg-muted')}>
            <row.icon className={cn('h-4 w-4', row.active ? 'text-brand' : 'text-muted-foreground')} weight={row.active ? 'fill' : 'regular'} />
            <span className="flex-1 truncate">{row.label}</span>
            <span className="num truncate text-xs text-muted-foreground">{row.hint}</span>
            {row.active && <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

const LANGUAGES = [['English', 'Orders'], ['हिन्दी', 'ऑर्डर'], ['தமிழ்', 'ஆர்டர்கள்'], ['తెలుగు', 'ఆర్డర్లు'], ['বাংলা', 'অর্ডার'], ['मराठी', 'ऑर्डर']];

export function LanguageTile() {
  return (
    <ul className="grid grid-cols-2 gap-2" lang="mul">
      {LANGUAGES.map(([name, word], index) => (
        <li key={name} className={cn('lp-lang', index === 1 && 'lp-lang-active')}>
          <span>{name}</span><span>{word}</span>
        </li>
      ))}
    </ul>
  );
}

export function InvoiceTile() {
  return (
    <div className="light-scope rounded-t-2xl bg-card shadow-[0_0_0_1px_hsl(var(--border))] px-5 pb-6 pt-4 text-foreground">
      <div className="flex items-start justify-between gap-4">
        <div><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><FileText className="h-3.5 w-3.5" weight="duotone" />Tax invoice</p><p className="mt-1 font-mono text-[13px]">SC-DEL-0412</p></div>
        <p className="text-right text-xs text-muted-foreground">GSTIN 07AAECS1234F1Z5<br />Place of supply: Delhi (07)</p>
      </div>
      <dl className="mt-4 space-y-1.5 border-t border-border pt-3 text-[13px]">
        <div className="flex justify-between"><dt className="text-muted-foreground">Taxable value</dt><dd className="num">{formatCurrency(8364)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">CGST 9%</dt><dd className="num">{formatCurrency(753)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">SGST 9%</dt><dd className="num">{formatCurrency(753)}</dd></div>
        <div className="flex justify-between border-t border-border pt-2 font-semibold"><dt>Total</dt><dd className="num">{formatCurrency(9870)}</dd></div>
      </dl>
    </div>
  );
}

export function CounterTile() {
  const items = [['Oxford Cotton Shirt', 1890], ['Silk Print Scarf', 1290]] as const;
  return (
    <div className="light-scope rounded-t-2xl bg-card shadow-[0_0_0_1px_hsl(var(--border))] px-5 pb-6 pt-4 text-foreground">
      <p className="text-xs text-muted-foreground">Counter sale</p>
      <ul className="mt-2 divide-y divide-border text-[13.5px]">
        {items.map(([name, price]) => <li key={name} className="flex justify-between py-2"><span>{name}</span><span className="num text-muted-foreground">{formatCurrency(price)}</span></li>)}
      </ul>
      <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
        <span className="num text-[18px] font-semibold">{formatCurrency(3180)}</span>
        <span className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-[13.5px] font-medium text-primary-foreground">Take payment</span>
      </div>
    </div>
  );
}

export function CoachTile() {
  return (
    <div className="lp-coach">
      <p><Sparkles weight="fill" aria-hidden="true" />Today's suggestion</p>
      <p>Your Everyday Court Sneaker sells about two a week and four are left. Reorder before the weekend so Saturday's orders are not lost.</p>
    </div>
  );
}
