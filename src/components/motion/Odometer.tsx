import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * A number whose digits roll into place, like a mechanical counter.
 * The full value is always in the DOM for screen readers and copy-paste.
 */
export function Odometer({ value, className }: { value: string; className?: string }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; setShown(value); return; }
    setShown(value);
  }, [value]);

  if (reduced) return <span className={cn('num', className)}>{value}</span>;
  return (
    <span className={cn('num relative inline-flex overflow-hidden', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        {shown.split('').map((char, index) => (
          /\d/.test(char)
            ? <Digit key={`${shown.length}-${index}`} digit={Number(char)} delay={index * 28} />
            : <span key={`${shown.length}-${index}`}>{char}</span>
        ))}
      </span>
    </span>
  );
}

function Digit({ digit, delay }: { digit: number; delay: number }) {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setCurrent(digit), 30 + delay);
    return () => window.clearTimeout(id);
  }, [digit, delay]);
  return (
    <span className="relative inline-block h-[1em] overflow-hidden leading-none" style={{ width: '0.62em' }}>
      <span
        className="absolute inset-x-0 top-0 flex flex-col items-center transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translateY(-${current}em)` }}
      >
        {Array.from({ length: 10 }, (_, n) => <span key={n} className="block h-[1em] leading-none">{n}</span>)}
      </span>
    </span>
  );
}
