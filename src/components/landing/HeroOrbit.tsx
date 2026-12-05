// The hero's ring of floating cards: small, real pieces of SeeCen drawn with
// the product's own type and tokens, turning slowly around the visitor.

import type { ComponentType } from 'react';
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion';
import {
  ChartLineUp, CheckCircle, CurrencyInr, Package, ShieldWarning, Stack, Timer, Translate, WarningDiamond, WhatsappLogo, Receipt, Sparkle,
} from '@phosphor-icons/react';
import { formatCurrency } from '@/config/brand';
import { smoothPath } from '@/components/hub/Sparkline';
import { cn } from '@/lib/utils';

const SALES = [18, 22, 19, 27, 24, 31, 29, 36, 33, 41, 38, 46];

function Chart() {
  const w = 180, h = 64;
  const max = Math.max(...SALES), min = Math.min(...SALES);
  const pts = SALES.map((v, i) => [i * (w / (SALES.length - 1)), h - 4 - ((v - min) / (max - min)) * (h - 10)] as [number, number]);
  const d = smoothPath(pts);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-16 w-full overflow-visible" aria-hidden="true">
      <defs><linearGradient id="orbit-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6b55f0" stopOpacity="0.3" /><stop offset="1" stopColor="#6b55f0" stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="url(#orbit-fill)" />
      <path d={d} fill="none" stroke="#6b55f0" strokeWidth="2" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3.5" fill="#6b55f0" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

const Label = ({ icon: Icon, children, tone = 'text-[#6b6b76]' }: { icon: ComponentType<{ className?: string; weight?: 'duotone' | 'fill' | 'bold' }>; children: string; tone?: string }) => (
  <p className={cn('flex items-center gap-1.5 text-[11px] font-medium', tone)}><Icon className="h-3.5 w-3.5" weight="duotone" />{children}</p>
);

const CARDS: { tone: 'white' | 'ink' | 'signal' | 'violet'; body: ComponentType }[] = [
  { tone: 'white', body: () => (<><Label icon={Package}>New order · Instagram</Label><p className="mt-2 font-mono text-[11px] text-[#8b8b95]">SC-1223</p><p className="text-[15px] font-semibold">Meera Joshi</p><p className="mt-3 text-[22px] font-semibold tracking-[-0.03em]">{formatCurrency(9870)}</p><p className="mt-1 text-[11px] text-[#8b8b95]">Cash on delivery · 2 items</p></>) },
  { tone: 'white', body: () => (<><Label icon={ChartLineUp}>Sales this week</Label><p className="mt-1.5 text-[22px] font-semibold tracking-[-0.03em]">{formatCurrency(58402)}</p><Chart /></>) },
  { tone: 'ink', body: () => (<><Label icon={ShieldWarning} tone="text-white/60">Return risk</Label><p className="mt-2 text-[24px] font-semibold tracking-[-0.03em] text-white">High</p><ul className="mt-2 space-y-1 text-[11.5px] text-white/70"><li>· Cash on delivery</li><li>· First order from buyer</li><li>· High order value</li></ul></>) },
  { tone: 'white', body: () => (<><Label icon={WhatsappLogo} tone="text-[#1f9d55]">WhatsApp · Meera</Label><p className="mt-2.5 rounded-xl rounded-tl-sm bg-[#f2f2f4] p-2.5 text-[11.5px] leading-snug text-[#3a3a42]">Confirming your COD order SC-1223. Reply YES and we ship today.</p><p className="ml-auto mt-2 w-fit rounded-xl rounded-br-sm bg-[#dcf8c6] px-3 py-1.5 text-[12px] font-medium text-[#0b3d1f]">YES 👍</p></>) },
  { tone: 'signal', body: () => (<><Label icon={CheckCircle} tone="text-[#2b3a06]">Dispatched on time</Label><p className="mt-3 text-[40px] font-semibold leading-none tracking-[-0.05em] text-[#14190a]">97%</p><p className="mt-2 text-[11.5px] text-[#2b3a06]/80">Last 30 days</p></>) },
  { tone: 'white', body: () => (<><Label icon={WarningDiamond} tone="text-[#d23b2f]">Failed delivery</Label><p className="mt-2 text-[14px] font-semibold">Aditya Nair</p><p className="text-[11.5px] text-[#8b8b95]">Customer unavailable</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#f0f0f2]"><div className="h-full w-[54%] rounded-full bg-[#e5484d]" /></div><p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#d23b2f]"><Timer className="h-3 w-3" weight="bold" />11h left to act</p></>) },
  { tone: 'violet', body: () => (<><Label icon={CurrencyInr} tone="text-white/70">COD with couriers</Label><p className="mt-2 text-[24px] font-semibold tracking-[-0.03em] text-white">{formatCurrency(42194)}</p><div className="mt-3 flex h-1.5 gap-1"><span className="w-[58%] rounded-full bg-white/70" /><span className="w-[26%] rounded-full bg-amber-300" /><span className="w-[16%] rounded-full bg-rose-300" /></div><p className="mt-2 text-[11px] text-white/65">{formatCurrency(6190)} over 15 days late</p></>) },
  { tone: 'white', body: () => (<><Label icon={Sparkle}>Today</Label><p className="mt-1 text-[13px] font-semibold">7 things need you</p><ul className="mt-2.5 space-y-1.5 text-[11.5px]">{[['Hand to courier', 'bg-[#111]'], ['Confirm COD', 'bg-[#6b55f0]'], ['Reattempt', 'bg-[#e5484d]']].map(([t, c]) => <li key={t} className="flex items-center gap-2"><span className={cn('h-1.5 w-1.5 rounded-full', c)} />{t}</li>)}</ul></>) },
  { tone: 'white', body: () => (<><Label icon={Receipt}>Tax invoice</Label><p className="mt-1.5 font-mono text-[11px] text-[#8b8b95]">SC-DEL-0412</p><dl className="mt-2.5 space-y-1 text-[11.5px]"><div className="flex justify-between"><dt className="text-[#8b8b95]">CGST 9%</dt><dd>{formatCurrency(753)}</dd></div><div className="flex justify-between"><dt className="text-[#8b8b95]">SGST 9%</dt><dd>{formatCurrency(753)}</dd></div><div className="flex justify-between border-t border-[#eee] pt-1 font-semibold"><dt>Total</dt><dd>{formatCurrency(9870)}</dd></div></dl></>) },
  { tone: 'ink', body: () => (<><Label icon={Stack} tone="text-white/60">Stock watch</Label><p className="mt-2 text-[14px] font-semibold text-white">Court Sneaker</p><p className="mt-2.5 text-[30px] font-semibold leading-none tracking-[-0.04em] text-white">4 <span className="text-[13px] font-normal text-white/55">left</span></p><p className="mt-2 text-[11px] text-amber-300">Reorder before Saturday</p></>) },
  { tone: 'white', body: () => (<><Label icon={Translate}>Your language</Label><div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[12px]">{['English', 'हिन्दी', 'தமிழ்', 'తెలుగు', 'বাংলা', 'मराठी'].map((l, i) => <span key={l} className={cn('rounded-lg px-2 py-1 text-center', i === 1 ? 'bg-[#111] text-white' : 'bg-[#f2f2f4]')}>{l}</span>)}</div></>) },
  { tone: 'white', body: () => (<><Label icon={CurrencyInr} tone="text-[#1f9d55]">You kept</Label><p className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-[#167a43]">{formatCurrency(3946)}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#f0f0f2]"><div className="h-full w-[40%] rounded-full bg-[#2fa56a]" /></div><p className="mt-1.5 text-[11px] text-[#8b8b95]">40% margin after fees</p></>) },
];

const TONE = {
  white: 'bg-white/95 text-[#101014] ring-1 ring-black/5',
  ink: 'bg-[linear-gradient(160deg,#232329,#0c0c0f)] text-white ring-1 ring-white/10',
  signal: 'bg-[#cdf56a] text-[#14190a] ring-1 ring-black/5',
  violet: 'bg-[linear-gradient(160deg,#7a66ff,#4a36cf)] text-white ring-1 ring-white/15',
};

function Ring({ still, tilt }: { still: boolean; tilt: MotionValue<number> }) {
  const n = CARDS.length;
  return (
    <motion.div className="lp-ring-tilt" style={{ rotateX: tilt }}>
      <div className="lp-ring" data-still={still || undefined}>
        {CARDS.map(({ tone, body: Body }, index) => (
          <div key={index} className="lp-orbit-card" style={{ '--i': index, '--n': n } as React.CSSProperties}>
            <div className={cn('light-scope h-full w-full rounded-[20px] p-4 text-left shadow-[0_24px_50px_-20px_rgba(20,10,60,0.55)]', TONE[tone])}><Body /></div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

/** The ring. Leans toward the pointer and pauses while hovered. */
export function HeroOrbit({ still, scrollTilt }: { still: boolean; scrollTilt: MotionValue<number> }) {
  const px = useSpring(useMotionValue(0), { stiffness: 80, damping: 20 });
  const tilt = useTransform([scrollTilt, px] as MotionValue<number>[], ([s, p]: number[]) => s + p);
  return (
    <div
      className="lp-orbit"
      aria-hidden="true"
      onPointerMove={event => { if (still || event.pointerType !== 'mouse') return; const box = event.currentTarget.getBoundingClientRect(); px.set(((event.clientY - box.top) / box.height - 0.5) * -6); }}
      onPointerLeave={() => px.set(0)}
    >
      <Ring still={still} tilt={tilt} />
    </div>
  );
}
