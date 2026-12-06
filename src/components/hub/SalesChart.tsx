import { useId, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { brand, formatCurrency } from '@/config/brand';
import type { PulseMetric, SeriesPoint } from '@/lib/hubInsights';

const compact = (value: number) => new Intl.NumberFormat(brand.locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
const PREV: Record<PulseMetric, keyof SeriesPoint> = { value: 'prevValue', orders: 'prevOrders', average: 'prevAverage', customers: 'prevCustomers' };
const isMoney = (metric: PulseMetric) => metric === 'value' || metric === 'average';
const LABEL: Record<PulseMetric, string> = { value: 'Sales', orders: 'Orders', average: 'Average order', customers: 'Customers' };

function TooltipCard({ active, payload, metric, comparison }: { active?: boolean; payload?: { payload: SeriesPoint }[]; metric: PulseMetric; comparison: string | null }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const format = (value: number) => (isMoney(metric) ? formatCurrency(Math.round(value)) : String(Math.round(value)));
  const before = point[PREV[metric]] as number | null;
  return (
    <div className="min-w-[168px] rounded-2xl bg-[#050505] px-3.5 py-3 text-[13px] text-white shadow-[0_16px_40px_-12px_rgba(0,0,0,0.5)] ring-1 ring-white/10">
      <p className="text-[12px] text-white/55">{point.fullLabel}</p>
      <p className="mt-2 flex items-center justify-between gap-6"><span className="flex items-center gap-2 text-white/80"><span className="h-2 w-2 rounded-full bg-[hsl(var(--signal))] ring-2 ring-[hsl(var(--signal)/0.3)]" />{LABEL[metric]}</span><span className="num font-semibold">{format(point[metric] as number)}</span></p>
      {before !== null && comparison && <p className="mt-1.5 flex items-center justify-between gap-6 text-white/55"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-white/35" />Previous</span><span className="num">{format(before)}</span></p>}
    </div>
  );
}

/** A tick that becomes a solid pill under the point being inspected. */
function DateTick({ x, y, payload, active }: { x?: number; y?: number; payload?: { value: string }; active: string | null }) {
  if (x === undefined || y === undefined || !payload) return null;
  const on = payload.value === active;
  const width = Math.max(44, payload.value.length * 7 + 18);
  return (
    <g transform={`translate(${x},${y})`}>
      {on && <rect x={-width / 2} y={2} width={width} height={24} rx={12} fill="hsl(var(--foreground))" />}
      <text x={0} y={18} textAnchor="middle" fontSize={11.5} fontWeight={on ? 600 : 400} fill={on ? 'hsl(var(--background))' : 'hsl(var(--subtle-foreground))'}>{payload.value}</text>
    </g>
  );
}

/**
 * The period as a smooth area (monotone, so the curve never invents peaks
 * between real points), with the previous period as a dashed line behind it.
 */
export function SalesChart({ series, metric, comparison, height = 260 }: { series: SeriesPoint[]; metric: PulseMetric; comparison: string | null; height?: number }) {
  const id = useId().replace(/:/g, '');
  const [active, setActive] = useState<string | null>(null);
  const hasPrevious = series.some(point => point[PREV[metric]] !== null);
  const tickEvery = series.length > 20 ? Math.ceil(series.length / 7) : series.length > 10 ? 2 : 1;
  return (
    <div style={{ height }} className="w-full" onMouseLeave={() => setActive(null)}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={series}
          margin={{ top: 10, right: 22, bottom: 4, left: 0 }}
          onMouseMove={(state: { activeLabel?: string }) => setActive(state?.activeLabel ?? null)}
        >
          <defs>
            {/* The brand gradient: indigo at the line, warming to orange as it fades. */}
            <linearGradient id={`fill-${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--brand))" stopOpacity={0.32} />
              <stop offset="55%" stopColor="hsl(var(--signal))" stopOpacity={0.1} />
              <stop offset="100%" stopColor="hsl(var(--signal))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id={`line-${id}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="hsl(var(--brand))" />
              <stop offset="75%" stopColor="hsl(var(--brand))" />
              <stop offset="100%" stopColor="hsl(var(--signal))" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 6" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} height={34} interval={tickEvery - 1} tick={<DateTick active={active} />} />
          <YAxis width={46} tickLine={false} axisLine={false} tickCount={5} allowDecimals={false} tick={{ fill: 'hsl(var(--subtle-foreground))', fontSize: 11.5 }} tickFormatter={value => compact(Number(value))} />
          <Tooltip
            cursor={{ stroke: 'hsl(var(--foreground))', strokeWidth: 1, strokeDasharray: '0' }}
            content={<TooltipCard metric={metric} comparison={comparison} />}
            isAnimationActive={false}
            offset={18}
          />
          {hasPrevious && <Line type="monotone" dataKey={PREV[metric] as string} stroke="hsl(var(--subtle-foreground))" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="4 5" dot={false} activeDot={false} isAnimationActive={false} />}
          <Area
            type="monotone"
            dataKey={metric}
            stroke={`url(#line-${id})`}
            strokeWidth={2.5}
            fill={`url(#fill-${id})`}
            dot={false}
            activeDot={{ r: 5.5, strokeWidth: 3, stroke: 'hsl(var(--card))', fill: 'hsl(var(--signal))' }}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
