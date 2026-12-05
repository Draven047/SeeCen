import * as React from "react";
import { cn } from "@/lib/utils";
import { Delta } from "@/components/hub/Delta";
import { Sparkline } from "@/components/hub/Sparkline";

interface StatCardProps {
  title: string;
  value: string | number;
  /** Percentage change against the comparison period. */
  change?: number | null;
  changeLabel?: string;
  /** Set when a fall is good news, e.g. return rate. */
  invert?: boolean;
  /** Recent values, drawn as a small trend line. */
  trend?: number[];
  /** Kept for existing callers; no longer drawn, the number is the point. */
  icon?: React.ReactNode;
  variant?: "default" | "primary";
  index?: number;
  className?: string;
}

/** One headline number with its change and trend. */
export function StatCard({ title, value, change, changeLabel, invert, trend, variant = "default", className }: StatCardProps) {
  const tone = change == null || Math.abs(change) < 0.05 ? "neutral" : (invert ? change < 0 : change > 0) ? "up" : "down";
  return (
    <div className={cn("min-w-0 rounded-xl border border-border bg-card p-5", variant === "primary" && "border-primary/25", className)}>
      <p className="text-[13px] text-muted-foreground">{title}</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="num truncate text-[26px] font-semibold leading-none tracking-[-0.03em] text-foreground">{value}</p>
        {trend && trend.length > 1 && <Sparkline values={trend} tone={tone} className="hidden shrink-0 sm:block" />}
      </div>
      {change !== undefined && (
        <p className="mt-2.5 flex items-center gap-1.5">
          <Delta value={change} invert={invert} />
          {changeLabel && change !== null && <span className="truncate text-xs text-subtle">{changeLabel}</span>}
        </p>
      )}
    </div>
  );
}
