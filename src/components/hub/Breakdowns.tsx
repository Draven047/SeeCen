import { Link } from 'react-router-dom';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import type { ChannelRow } from '@/lib/hubInsights';

export function ChannelMix({ rows, labelFor, className }: { rows: ChannelRow[]; labelFor: (name: string) => string; className?: string }) {
  const top = rows.slice(0, 5);
  return (
    <section aria-labelledby="hub-channels" className={cn('min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5', className)}>
      <h3 id="hub-channels" className="text-[15px] font-semibold text-foreground">Channels</h3>
      {top.length === 0 ? <p className="mt-3 text-[13px] text-muted-foreground">No sales in this period.</p> : (
        <ul className="mt-4 space-y-3.5">
          {top.map(row => (
            <li key={row.name}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="truncate text-foreground">{labelFor(row.name)}</span>
                <span className="num shrink-0 text-muted-foreground"><span className="font-medium text-foreground">{formatCurrency(row.value)}</span> · {row.share.toFixed(0)}%</span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-foreground/70" style={{ width: `${row.share}%` }} /></div>
              {row.failed > 0 && <p className="mt-1 text-xs text-warning">{row.failed} of {row.orders} order{row.orders === 1 ? '' : 's'} failed delivery</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export interface TopProduct { id: string; name: string; image: string | null; value: number; units: number; stock: number | null; coverDays: number | null }

export function TopProducts({ rows, inert, className }: { rows: TopProduct[]; inert?: boolean; className?: string }) {
  return (
    <section aria-labelledby="hub-products" className={cn('min-w-0 overflow-hidden rounded-xl border border-border bg-card', className)}>
      <h3 id="hub-products" className="px-4 pt-4 text-[15px] font-semibold text-foreground sm:px-5 sm:pt-5">Top products</h3>
      {rows.length === 0 ? <p className="px-4 pb-5 pt-3 text-[13px] text-muted-foreground sm:px-5">No products sold in this period.</p> : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px] text-[13px]">
            <thead>
              <tr className="text-left text-xs text-subtle">
                <th scope="col" className="w-[46%] px-4 py-2 font-normal sm:px-5">Product</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">Units</th>
                <th scope="col" className="px-3 py-2 text-right font-normal">Sales</th>
                <th scope="col" className="px-4 py-2 text-right font-normal sm:px-5">Stock left</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {rows.map(row => {
                const low = row.coverDays !== null && row.coverDays <= 7;
                const name = (
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="h-8 w-8 shrink-0 overflow-hidden rounded-md bg-muted">{row.image && <img src={row.image} alt="" loading="lazy" className="h-full w-full object-cover" />}</span>
                    <span className="truncate font-medium text-foreground">{row.name}</span>
                  </span>
                );
                return (
                  <tr key={row.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-2.5 sm:px-5">{inert ? name : <Link to={`/demo/catalogue/${row.id}`} className="block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{name}</Link>}</td>
                    <td className="num px-3 py-2.5 text-right text-muted-foreground">{row.units}</td>
                    <td className="num px-3 py-2.5 text-right font-medium text-foreground">{formatCurrency(row.value)}</td>
                    <td className={cn('num whitespace-nowrap px-4 py-2.5 text-right sm:px-5', row.stock === 0 ? 'text-destructive' : low ? 'text-warning' : 'text-muted-foreground')}>
                      {row.stock === null ? '—' : row.stock === 0 ? 'Out of stock' : row.coverDays === null ? `${row.stock} units` : `${row.stock} units · ${Math.max(1, Math.round(row.coverDays))} days`}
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
