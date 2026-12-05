import { useId, type ReactNode } from "react";
import * as RadioGroup from "@radix-ui/react-radio-group";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onValueChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onValueChange,
  className,
}: SegmentedControlProps<T>) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <RadioGroup.Root
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) onValueChange(option.value);
      }}
      orientation="horizontal"
      className={cn(
        "inline-flex min-w-0 gap-1 rounded-lg border border-border bg-muted/70 p-1",
        className,
      )}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className="relative isolate flex min-h-9 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-md px-3 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground data-[state=checked]:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {option.value === value && (
            <motion.span
              aria-hidden="true"
              layoutId={`segment-${id}`}
              className="absolute inset-0 -z-10 rounded-md border border-black/5 bg-white shadow-sm"
              transition={{
                duration: reduced ? 0 : 0.22,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          )}
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
