import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { brand, formatCurrency } from '@/config/brand';
import type { PulseMetric, SeriesPoint } from '@/lib/hubInsights';

const compact = (value: number) => new Intl.NumberFormat(brand.locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
const PREV: Record<PulseMetric, keyof SeriesPoint> = { value: 'prevValue', orders: 'prevOrders', average: 'prevAverage', customers: 'prevCustomers' };
const isMoney = (metric: PulseMetric) => metric === 'value' || metric === 'average';

function TooltipCard({ active, payload, metric, comparison }: { active?: boolean; payload?: { payload: SeriesPoint }[]; metric: PulseMetric; comparison: string | null }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const format = (value: number) => (isMoney(metric) ? formatCurrency(Math.round(value)) : String(value));
  const before = point[PREV[metric]] as number | null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-[13px] shadow-lg">
      <p className="text-muted-foreground">{point.fullLabel}</p>
      <p className="num mt-1 flex items-center gap-2 font-medium text-foreground"><span className="h-2 w-2 rounded-sm bg-primary" />{format(point[metric] as number)}</p>
      {before !== null && comparison && <p className="num mt-0.5 flex items-center gap-2 text-muted-foreground"><span className="h-2 w-2 rounded-sm bg-chart-ghost" />{format(before)} <span className="text-subtle">{comparison}</span></p>}
    </div>
  );
}

/**
 * One bar per day (or hour, or month). Each bar is a real total; nothing is
 * drawn between them. The wider, fainter bar behind is the same slot in the
 * previous period.
 */
export function SalesChart({ series, metric, comparison, height = 240 }: { series: SeriesPoint[]; metric: PulseMetric; comparison: string | null; height?: number }) {
  const hasPrevious = series.some(point => point[PREV[metric]] !== null);
  const dense = series.length > 14;
  const tickEvery = series.length > 20 ? Math.ceil(series.length / 8) : series.length > 10 ? 2 : 1;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap={dense ? '18%' : '28%'}>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="0" />
          <XAxis xAxisId="now" dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--subtle-foreground))', fontSize: 11.5 }} tickMargin={10} interval={tickEvery - 1} minTickGap={4} />
          <XAxis xAxisId="before" dataKey="label" hide />
          <YAxis width={44} tickLine={false} axisLine={false} tickCount={4} allowDecimals={false} tick={{ fill: 'hsl(var(--subtle-foreground))', fontSize: 11.5 }} tickFormatter={value => compact(Number(value))} />
          <Tooltip cursor={{ fill: 'hsl(var(--muted))', opacity: 0.6 }} content={<TooltipCard metric={metric} comparison={comparison} />} isAnimationActive={false} />
          {hasPrevious && <Bar xAxisId="before" dataKey={PREV[metric] as string} fill="hsl(var(--chart-ghost))" radius={[3, 3, 0, 0]} maxBarSize={dense ? 14 : 34} isAnimationActive={false} />}
          <Bar xAxisId="now" dataKey={metric} fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} maxBarSize={dense ? 7 : 16} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
