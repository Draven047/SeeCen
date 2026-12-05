import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { StoreSwitcher } from './StoreSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { DemoModeControl } from './DemoModeControl';
import { cn } from '@/lib/utils';
import { NAV_GROUPS, can, isActivePath } from '@/config/navigation';
import { useWorkspace } from '@/hooks/useWorkspace';
import { EASE_OUT } from '@/components/motion/primitives';

/** Every page as a grid of app-style tiles, opened from the bottom of the screen. */
export function SellerOSMoreMenu({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const location = useLocation();
  const { role } = useAuth();
  const { summary } = useWorkspace();
  let tileIndex = 0;

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 px-4 pb-3 pt-2">
        <div className="min-w-0 flex-1"><StoreSwitcher collapsed={false} /></div>
        <ThemeToggle className="h-11 w-11 justify-center rounded-full bg-muted px-0" />
        <DemoModeControl compact />
      </div>
      <nav aria-label="All pages" className="px-4 pb-5">
        {NAV_GROUPS.map((group) => {
          const visible = group.items.filter(item => can(role, item.path));
          if (visible.length === 0) return null;
          return (
            <div key={group.label} className="mt-3">
              <p className="px-1 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-subtle">{t(group.label)}</p>
              <div className="grid grid-cols-3 gap-2">
                {visible.map((item) => {
                  const active = isActivePath(item, location.pathname);
                  const count = item.badge?.group ? summary.byGroup[item.badge.group] : (item.badge?.kinds || []).reduce((sum, kind) => sum + summary.byKind[kind], 0);
                  const delay = 0.03 * tileIndex++;
                  return (
                    <motion.div key={item.path} initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, delay, ease: EASE_OUT }}>
                      <NavLink
                        to={item.path}
                        end={item.exact}
                        onClick={onClose}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'press relative flex aspect-[1.05] flex-col items-start justify-between rounded-2xl p-3 text-[13px] font-medium',
                          active ? 'bg-nav text-nav-foreground' : 'bg-muted text-foreground active:bg-accent',
                        )}
                      >
                        <item.icon className="h-6 w-6" weight={active ? 'fill' : 'duotone'} />
                        <span className="leading-tight">{t(item.label)}</span>
                        {count > 0 && <span className={cn('num absolute right-2.5 top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold', active ? 'bg-white/20' : 'bg-card text-foreground shadow-card')}>{count}</span>}
                      </NavLink>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </div>
  );
}
