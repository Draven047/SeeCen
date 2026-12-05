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
        "inline-flex min-w-0 gap-0.5 rounded-full bg-muted p-1",
        className,
      )}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className="relative isolate flex min-h-8 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground data-[state=checked]:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {option.value === value && (
            <motion.span
              aria-hidden="true"
              layoutId={`segment-${id}`}
              className="absolute inset-0 -z-10 rounded-full bg-card shadow-[0_1px_2px_hsl(240_10%_10%/0.08),0_0_0_1px_hsl(240_10%_10%/0.04)] dark:bg-white/10"
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }}
            />
          )}
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
