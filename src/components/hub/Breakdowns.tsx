import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { EASE_OUT } from '@/components/motion/primitives';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import type { ChannelRow } from '@/lib/hubInsights';

const SHADES = ['bg-brand', 'bg-foreground', 'bg-foreground/55', 'bg-foreground/30', 'bg-foreground/15'];

/** Channel share as one segmented bar, then the detail. */
export function ChannelMix({ rows, labelFor, className }: { rows: ChannelRow[]; labelFor: (name: string) => string; className?: string }) {
  const top = rows.slice(0, 5);
  return (
    <section aria-labelledby="hub-channels" className={cn('surface min-w-0 p-5', className)}>
      <h3 id="hub-channels" className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">Channels</h3>
      {top.length === 0 ? <p className="mt-3 text-[13px] text-muted-foreground">No sales in this period.</p> : (
        <>
          <div className="mt-5 flex h-3 gap-1" role="img" aria-label={top.map(row => `${labelFor(row.name)} ${row.share.toFixed(0)}%`).join(', ')}>
            {top.map((row, index) => <motion.span key={row.name} className={cn('h-full rounded-full', SHADES[index])} initial={{ width: 0 }} whileInView={{ width: `${Math.max(3, row.share)}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: index * 0.08, ease: EASE_OUT }} />)}
          </div>
          <ul className="mt-5 space-y-3">
            {top.map((row, index) => (
              <li key={row.name} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-1 text-[13px] transition-colors hover:bg-raised">
                <span aria-hidden="true" className={cn('h-2.5 w-2.5 shrink-0 rounded-full', SHADES[index])} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-foreground">{labelFor(row.name)}</span>
                  {row.failed > 0 && <span className="block text-xs text-warning">{row.failed} of {row.orders} failed delivery</span>}
                </span>
                <span className="num text-muted-foreground">{row.share.toFixed(0)}%</span>
                <span className="num w-20 text-right font-medium text-foreground">{formatCurrency(row.value)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export interface TopProduct { id: string; name: string; image: string | null; value: number; units: number; stock: number | null; coverDays: number | null }

export function TopProducts({ rows, inert, className }: { rows: TopProduct[]; inert?: boolean; className?: string }) {
  const max = Math.max(1, ...rows.map(row => row.value));
  return (
    <section aria-labelledby="hub-products" className={cn('surface min-w-0 overflow-hidden', className)}>
      <h3 id="hub-products" className="px-5 pt-5 text-[15px] font-semibold tracking-[-0.01em] text-foreground">Top products</h3>
      {rows.length === 0 ? <p className="px-5 pb-5 pt-3 text-[13px] text-muted-foreground">No products sold in this period.</p> : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-[13px]">
            <thead>
              <tr className="text-left text-xs text-subtle">
                <th scope="col" className="w-[44%] px-5 py-2 font-normal">Product</th>
                <th scope="col" className="px-3 py-2 font-normal">Share of sales</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">Sales</th>
                <th scope="col" className="px-5 py-2 text-right font-normal">Stock left</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {rows.map(row => {
                const low = row.coverDays !== null && row.coverDays <= 7;
                const name = (
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-muted">{row.image && <img src={row.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />}</span>
                    <span className="min-w-0"><span className="block truncate font-medium text-foreground">{row.name}</span><span className="num text-xs text-muted-foreground">{row.units} sold</span></span>
                  </span>
                );
                return (
                  <tr key={row.id} className="group transition-colors hover:bg-raised">
                    <td className="px-5 py-3">{inert ? name : <Link to={`/demo/catalogue/${row.id}`} className="block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{name}</Link>}</td>
                    <td className="px-3 py-3"><span className="block h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-muted" aria-hidden="true"><motion.span className="block h-full rounded-full bg-foreground/80" initial={{ width: 0 }} whileInView={{ width: `${row.value / max * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE_OUT }} /></span></td>
                    <td className="num px-3 py-3 text-right font-semibold text-foreground">{formatCurrency(row.value)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <span className={cn('num inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium', row.stock === 0 ? 'bg-destructive/10 text-destructive' : low ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground')}>
                        {row.stock === null ? '—' : row.stock === 0 ? 'Out of stock' : row.coverDays === null ? `${row.stock} units` : `${row.stock} · ${Math.max(1, Math.round(row.coverDays))} days`}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** The same products as a stacked list, for narrow screens. */
export function TopProductsList({ rows, className }: { rows: TopProduct[]; className?: string }) {
  return (
    <section aria-labelledby="hub-products-m" className={cn('surface min-w-0 p-4', className)}>
      <h3 id="hub-products-m" className="px-1 text-[15px] font-semibold tracking-[-0.01em] text-foreground">Top products</h3>
      {rows.length === 0 ? <p className="mt-2 px-1 text-[13px] text-muted-foreground">No products sold in this period.</p> : (
        <ul className="mt-3 space-y-1">
          {rows.map((row, index) => {
            const low = row.coverDays !== null && row.coverDays <= 7;
            return (
              <li key={row.id}>
                <Link to={`/demo/catalogue/${row.id}`} className="press flex items-center gap-3 rounded-2xl p-2 active:bg-raised">
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {row.image && <img src={row.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
                    <span className="num absolute left-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-black/60 px-1 text-[10px] font-semibold text-white">{index + 1}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-foreground">{row.name}</span>
                    <span className={cn('num text-xs', row.stock === 0 ? 'text-destructive' : low ? 'text-warning' : 'text-muted-foreground')}>
                      {row.units} sold · {row.stock === null ? 'stock unknown' : row.stock === 0 ? 'out of stock' : `${row.stock} left`}
                    </span>
                  </span>
                  <span className="num text-[14px] font-semibold text-foreground">{formatCurrency(row.value)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
