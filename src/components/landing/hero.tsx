// The landing hero's moving parts: a headline that behaves like a type
// tester, a live feed of what SeeCen is doing, a fanned hand of product
// cards, and a gradient field that follows the pointer.

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, CurrencyInr, Package, ShieldCheck, Timer, Truck, WhatsappLogo, WarningDiamond, type Icon } from '@phosphor-icons/react';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import { ProductChip } from './productChips';

/* ---------------------------------------------------------------- Headline */

export interface TypeLine { text: string; base: number; className?: string }

const MIN = 120, MAX = 800, RADIUS = 300;

/**
 * Each letter is its own weight. Letters near the pointer swell toward Bold
 * (heavy words thin out instead), the way a variable-font tester behaves.
 * With no pointer, a slow scan sweeps across the line every few seconds.
 */
export function TypeTester({ lines, still, label, className }: { lines: TypeLine[]; still: boolean; label: string; className?: string }) {
  const root = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const node = root.current;
    if (!node || still) return;
    const letters = Array.from(node.querySelectorAll<HTMLSpanElement>('[data-w]'));
    const base = letters.map(el => Number(el.dataset.w));
    const current = [...base];
    let pointer: { x: number; y: number } | null = null;
    let lastMove = 0;
    let frame = 0;
    let sweepStart = performance.now() - 4200; // first scan shortly after load

    const onMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      lastMove = performance.now();
    };
    const onLeave = () => { pointer = null; };

    // Only work while the headline is on screen.
    let onScreen = true;
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
    observer.observe(node);

    const tick = (now: number) => {
      if (!onScreen || document.hidden) { frame = requestAnimationFrame(tick); return; }
      const box = node.getBoundingClientRect();
      let target: { x: number; y: number } | null = pointer;
      // Idle: a vertical scanline travels across the headline.
      if (!pointer || now - lastMove > 2600) {
        const t = (now - sweepStart) / 2600;
        if (t > 2.6) sweepStart = now;
        target = t >= 0 && t <= 1 ? { x: box.left - 120 + t * (box.width + 240), y: Number.NaN } : null;
      }
      let moving = false;
      letters.forEach((el, i) => {
        let goal = base[i];
        if (target) {
          const r = el.getBoundingClientRect();
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const d = Number.isNaN(target.y) ? Math.abs(target.x - cx) * 1.4 : Math.hypot(target.x - cx, (target.y - cy) * 1.25);
          const k = Math.max(0, 1 - d / RADIUS);
          const pull = k * k * (3 - 2 * k);
          goal = base[i] + ((base[i] < 520 ? MAX : MIN) - base[i]) * pull;
        }
        const next = current[i] + (goal - current[i]) * 0.16;
        if (Math.abs(next - current[i]) > 0.4) moving = true;
        current[i] = next;
        el.style.fontWeight = String(Math.round(next));
      });
      // Settled and nothing to chase: skip a few frames to save work.
      frame = !moving && !target ? window.setTimeout(() => { frame = requestAnimationFrame(tick); }, 120) as unknown as number : requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener('pointermove', onMove, { passive: true });
    node.closest('section')?.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', onMove);
      node.closest('section')?.removeEventListener('pointerleave', onLeave);
      letters.forEach((el, i) => { el.style.fontWeight = String(base[i]); });
    };
  }, [still, lines]);

  return (
    <h1 ref={root} aria-label={label} className={className}>
      {lines.map((line, li) => (
        <motion.span
          key={li}
          aria-hidden="true"
          className={cn('lp-type-line', line.className)}
          initial={still ? false : { opacity: 0, y: '0.35em', filter: 'blur(14px)' }}
          animate={{ opacity: 1, y: '0em', filter: 'blur(0px)' }}
          transition={{ duration: 1.1, delay: 0.15 + li * 0.14, ease: [0.16, 1, 0.3, 1] }}
        >
          {Array.from(line.text).map((char, ci) => (
            <span key={ci} data-w={line.base} style={{ fontWeight: line.base }} className="lp-type-char">{char === ' ' ? ' ' : char}</span>
          ))}
        </motion.span>
      ))}
    </h1>
  );
}

/* --------------------------------------------------------------- Live feed */

interface FeedEvent { icon: Icon; tone: 'orange' | 'indigo' | 'paper' | 'green'; title: string; meta: string; amount?: number }

const EVENTS: FeedEvent[] = [
  { icon: Package, tone: 'paper', title: 'New order from Instagram', meta: 'SC-1223 · Meera Joshi · COD', amount: 9870 },
  { icon: ShieldCheck, tone: 'indigo', title: 'Risky COD order flagged', meta: 'First order, high value. Confirming on WhatsApp' },
  { icon: WhatsappLogo, tone: 'green', title: 'Buyer confirmed', meta: '“YES” from Meera. Safe to ship' },
  { icon: Truck, tone: 'paper', title: 'Handed to courier', meta: 'SC-1223 · dispatched 41h before the promise' },
  { icon: WarningDiamond, tone: 'orange', title: 'Delivery failed', meta: 'Customer unavailable. 24h window started' },
  { icon: Timer, tone: 'indigo', title: 'Reattempt booked', meta: 'Tomorrow, 10am to 2pm' },
  { icon: CheckCircle, tone: 'green', title: 'Delivered', meta: 'Second attempt · SC-1223' },
  { icon: CurrencyInr, tone: 'orange', title: 'Cash matched', meta: 'Metro Express payout reconciled', amount: 9870 },
];

const FEED_TONE = {
  orange: 'bg-[#ff4d00] text-black',
  indigo: 'bg-[#4607CD] text-white',
  paper: 'bg-[#dddddd] text-black',
  green: 'bg-[#1f9d55] text-white',
};

/** One order's journey, arriving as live notifications that stack and settle. */
export function LiveFeed({ still, className }: { still: boolean; className?: string }) {
  const [count, setCount] = useState(still ? 3 : 1);
  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setCount(c => c + 1), 2400);
    return () => window.clearInterval(id);
  }, [still]);
  const visible = Array.from({ length: Math.min(3, count) }, (_, i) => count - 1 - i);

  return (
    <div className={cn('lp-feed', className)} aria-hidden="true">
      <p className="lp-feed-head"><span className="lp-live" />Live order · SC-1223</p>
      <ul>
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((n, depth) => {
            const event = EVENTS[n % EVENTS.length];
            const Glyph = event.icon;
            return (
              <motion.li
                key={n}
                layout
                initial={{ opacity: 0, y: -28, scale: 0.92, filter: 'blur(6px)' }}
                animate={{ opacity: 1 - depth * 0.28, y: 0, scale: 1 - depth * 0.035, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: 24, scale: 0.9, filter: 'blur(6px)' }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="lp-feed-item"
              >
                <span className={cn('lp-feed-icon', FEED_TONE[event.tone])}><Glyph weight="fill" /></span>
                <span className="lp-feed-text"><b>{event.title}</b><span>{event.meta}</span></span>
                <span className="lp-feed-side">{event.amount ? <b>{formatCurrency(event.amount)}</b> : null}<span>{depth === 0 ? 'now' : `${depth * 2}m`}</span></span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- Card fan */

/** A hand of product cards that fans open when the pointer reaches it. */
export function CardFan({ cards, still, className }: { cards: number[]; still: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const spread = open ? 1 : 0;
  return (
    <div className={cn('lp-fan', className)} aria-hidden="true" onPointerEnter={() => setOpen(true)} onPointerLeave={() => setOpen(false)}>
      {cards.map((card, i) => {
        const offset = i - (cards.length - 1) / 2;
        return (
          <motion.div
            key={card}
            className="lp-fan-card"
            style={{ zIndex: 10 - Math.abs(offset) }}
            animate={still ? { rotate: offset * 8, x: offset * 60 } : {
              rotate: offset * (7 + spread * 7),
              x: offset * (46 + spread * 92),
              y: Math.abs(offset) * (10 + spread * 16) - (offset === 0 ? spread * 14 : 0),
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          >
            <motion.div animate={still ? undefined : { y: [0, -8, 0] }} transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.6 }}>
              <ProductChip index={card} />
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ----------------------------------------------------------- Gradient field */

/** The brand gradient as a living field. A soft light follows the pointer. */
export function GradientField({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (!node || event.pointerType !== 'mouse') return;
    const box = node.getBoundingClientRect();
    node.style.setProperty('--px', `${((event.clientX - box.left) / box.width) * 100}%`);
    node.style.setProperty('--py', `${((event.clientY - box.top) / box.height) * 100}%`);
  };
  return (
    <div ref={ref} onPointerMove={move} className={cn('lp-field', className)}>
      <div className="lp-field-bg" aria-hidden="true"><span className="lp-blob lp-blob-a" /><span className="lp-blob lp-blob-b" /><span className="lp-blob lp-blob-c" /><span className="lp-glow" /><span className="lp-grain" /></div>
      {children}
    </div>
  );
}
