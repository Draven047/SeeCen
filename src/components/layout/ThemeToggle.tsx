import { useTheme } from 'next-themes';
import { IconMoon, IconSun } from '@/components/icons';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className, showLabel = false }: { className?: string; showLabel?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === 'dark';
  const Icon = dark ? IconSun : IconMoon;
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={cn('inline-flex h-9 items-center gap-2 rounded-full px-2.5 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
    >
      <Icon className="h-[18px] w-[18px]" weight="regular" />
      {showLabel && <span>{dark ? 'Light theme' : 'Dark theme'}</span>}
    </button>
  );
}
