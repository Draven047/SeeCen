import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { IconPlus } from '@/components/icons';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { MOBILE_PRIMARY, NAV_ITEMS, can, isActivePath, type NavEntry } from '@/config/navigation';
import { useWorkspace } from '@/hooks/useWorkspace';

/** Short labels for the bottom bar, where "NDR" means nothing at a glance. */
const SHORT: Record<string, string> = { '/demo/ndr': 'Deliveries', '/demo/inventory': 'Stock' };

export function SellerOSBottomNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const { role } = useAuth();
  const { summary } = useWorkspace();
  const canCreate = can(role, '/demo/orders/new');

  // Up to four destinations this role can open, with "new order" in the middle.
  const items = MOBILE_PRIMARY
    .map(path => NAV_ITEMS.find(item => item.path === path))
    .filter((item): item is NavEntry => !!item && can(role, item.path))
    .slice(0, canCreate ? 4 : 5);
  const split = canCreate ? Math.ceil(items.length / 2) : items.length;

  const link = (item: NavEntry) => {
    const active = isActivePath(item, location.pathname);
    const count = item.badge?.group ? summary.byGroup[item.badge.group] : (item.badge?.kinds || []).reduce((sum, kind) => sum + summary.byKind[kind], 0);
    const label = SHORT[item.path] || item.label;
    return (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.exact}
        aria-label={count > 0 ? `${t(label)}, ${count} ${count === 1 ? 'needs' : 'need'} attention` : t(label)}
        aria-current={active ? 'page' : undefined}
        className="press group relative isolate flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {active && <motion.span aria-hidden="true" layoutId="bottom-nav-active" className="absolute inset-x-1 inset-y-1.5 -z-10 rounded-[18px] bg-muted" transition={{ type: 'spring', stiffness: 520, damping: 38 }} />}
        <motion.span className="relative" animate={active ? { y: [0, -3, 0] } : { y: 0 }} transition={{ duration: 0.35 }}>
          <item.icon className={cn('h-[22px] w-[22px]', active ? 'text-foreground' : 'text-muted-foreground')} weight={active ? 'fill' : 'regular'} />
          {count > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full border-2 border-card bg-signal" />}
        </motion.span>
        <span className={cn('max-w-full truncate text-[10.5px] leading-4', active ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{t(label)}</span>
      </NavLink>
    );
  };

  return (
    <nav aria-label="Primary" className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 rounded-[26px] bg-card/80 shadow-[0_0_0_1px_hsl(var(--border)),0_18px_40px_-14px_hsl(240_10%_10%/0.35)] backdrop-blur-2xl backdrop-saturate-150 md:hidden">
      <div className="flex h-[64px] items-stretch px-1.5">
        {items.slice(0, split).map(link)}
        {canCreate && (
          <NavLink to="/demo/orders/new" aria-label={t('New order')} className="flex w-16 shrink-0 items-center justify-center focus-visible:outline-none">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[linear-gradient(180deg,hsl(var(--primary)/0.82),hsl(var(--primary)))] text-primary-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.18),0_8px_20px_-8px_hsl(240_10%_10%/0.6)] transition-transform duration-200 active:scale-90 active:rotate-90">
              <IconPlus className="h-5 w-5" weight="bold" />
            </span>
          </NavLink>
        )}
        {items.slice(split).map(link)}
      </div>
    </nav>
  );
}
