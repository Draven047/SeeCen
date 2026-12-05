import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Renders children at a fixed design size and scales the result to the width
 * available, so the live product looks the same on every screen.
 */
export function Scaled({ width, height, children, className }: { width: number; height: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setScale(node.clientWidth / width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div ref={ref} className={className} style={{ aspectRatio: `${width} / ${height}`, position: 'relative', overflow: 'hidden' }}>
      <div
        style={{
          width, height, position: 'absolute', top: 0, left: 0, transformOrigin: '0 0',
          // Before measuring, size by container units so the first paint is already right.
          transform: scale === null ? `scale(calc(100cqw / ${width}px))` : `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
