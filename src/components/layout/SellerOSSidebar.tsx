import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { StoreSwitcher } from './StoreSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/integrations/supabase/client';
import { brand } from '@/config/brand';
import { BrandMark } from '@/components/BrandMark';
import { IconSearch, IconSidebar } from '@/components/icons';
import { NAV_GROUPS, can, isActivePath, type NavEntry } from '@/config/navigation';
import { useWorkspace } from '@/hooks/useWorkspace';
import { preloadPage } from '@/routes/pages';
import { commandKey, openCommandBar } from '@/lib/commandBar';
import type { QueueSummary } from '@/lib/workQueue';

function badgeCount(item: NavEntry, summary: QueueSummary) {
  if (!item.badge) return 0;
  if (item.badge.group) return summary.byGroup[item.badge.group];
  return (item.badge.kinds || []).reduce((sum, kind) => sum + summary.byKind[kind], 0);
}

export const SIDEBAR_WIDE = 248;
export const SIDEBAR_NARROW = 76;

export function SellerOSSidebar() {
  const { t } = useTranslation();
  const location = useLocation();
  const { role, user } = useAuth();
  const { collapsed, toggle } = useSidebar();
  const { summary } = useWorkspace();
  const reduced = useReducedMotion();

  const { data: pendingApprovals = 0 } = useQuery({
    queryKey: ['pending-approvals'],
    enabled: role === 'admin',
    staleTime: 60_000,
    queryFn: async () => {
      const { count } = await supabase.from('user_roles').select('*', { count: 'exact', head: true }).eq('is_approved', false);
      return count || 0;
    },
  });

  const renderItem = (item: NavEntry) => {
    const active = isActivePath(item, location.pathname);
    const count = item.path === '/demo/admin/approvals' ? pendingApprovals : badgeCount(item, summary);
    const Icon = item.icon;
    const link = (
      <NavLink
        to={item.path}
        end={item.exact}
        aria-label={count > 0 ? `${t(item.label)}, ${count} ${count === 1 ? 'needs' : 'need'} attention` : t(item.label)}
        aria-current={active ? 'page' : undefined}
        onMouseEnter={() => preloadPage(item.path)}
        onFocus={() => preloadPage(item.path)}
        className={cn(
          'nav-item press group relative isolate flex items-center rounded-xl text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active ? 'font-medium text-nav-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
          collapsed ? 'mx-auto h-11 w-11 justify-center' : 'h-10 gap-3 px-3',
        )}
      >
        {active && (
          <motion.span
            aria-hidden="true"
            layoutId="nav-active"
            className="absolute inset-0 -z-10 rounded-xl bg-nav shadow-[inset_0_1px_0_hsl(0_0%_100%/0.12),0_6px_16px_-8px_hsl(240_10%_10%/0.5)] dark:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.06)]"
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 480, damping: 38 }}
          />
        )}
        <Icon className="h-5 w-5 shrink-0" weight={active ? 'fill' : 'regular'} />
        {!collapsed && <span className="min-w-0 flex-1 truncate">{t(item.label)}</span>}
        {count > 0 && (collapsed ? (
          <span aria-hidden="true" className="num absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-card px-1 text-[10.5px] font-semibold text-foreground shadow-[0_0_0_1px_hsl(var(--border)),0_2px_6px_hsl(240_10%_10%/0.15)]">{count > 9 ? '9+' : count}</span>
        ) : (
          <span aria-hidden="true" className={cn('num flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold', active ? 'bg-white/15 text-nav-foreground' : 'bg-muted text-muted-foreground group-hover:bg-card')}>{count > 99 ? '99+' : count}</span>
        ))}
      </NavLink>
    );
    if (!collapsed) return <div key={item.path}>{link}</div>;
    return (
      <Tooltip key={item.path} delayDuration={120}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={12} className="rounded-xl px-3 py-1.5 text-[13px]">{t(item.label)}{count > 0 ? ` · ${count}` : ''}</TooltipContent>
      </Tooltip>
    );
  };

  const initials = (user?.email || 'Demo').slice(0, 1).toUpperCase();

  return (
    <aside
      className="fixed bottom-3 left-3 top-3 z-40 flex flex-col overflow-hidden whitespace-nowrap rounded-[22px] bg-sidebar shadow-card transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none dark:border dark:border-sidebar-border dark:shadow-none"
      style={{ width: collapsed ? SIDEBAR_NARROW : SIDEBAR_WIDE }}
    >
      <div className={cn('flex h-16 shrink-0 items-center', collapsed ? 'justify-center' : 'justify-between pl-5 pr-3')}>
        {!collapsed && (
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-7 w-7 rounded-[9px]" />
            <span className="truncate text-[16px] font-semibold tracking-[-0.02em] text-foreground">{brand.name}</span>
          </div>
        )}
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <button type="button" onClick={toggle} aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <IconSidebar className={cn('h-[18px] w-[18px] transition-transform', collapsed && 'rotate-180')} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">{collapsed ? 'Expand' : 'Collapse'}</TooltipContent>
        </Tooltip>
      </div>

      <div className="shrink-0 space-y-2 px-3 pb-4">
        <StoreSwitcher collapsed={collapsed} />
        <button type="button" onClick={openCommandBar} aria-label={`Search (${commandKey}+K)`}
          className={cn('flex h-10 w-full items-center rounded-xl bg-muted text-[13.5px] text-sidebar-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', collapsed ? 'mx-auto w-11 justify-center' : 'gap-2.5 px-3')}>
          <IconSearch className="h-[17px] w-[17px] shrink-0" />
          {!collapsed && <><span className="flex-1 text-left">Search…</span><span className="flex gap-0.5"><kbd className="flex h-5 min-w-5 items-center justify-center rounded-md bg-card px-1 font-sans text-[11px] text-muted-foreground shadow-[0_0_0_1px_hsl(var(--border))]">{commandKey}</kbd><kbd className="flex h-5 w-5 items-center justify-center rounded-md bg-card font-sans text-[11px] text-muted-foreground shadow-[0_0_0_1px_hsl(var(--border))]">K</kbd></span></>}
        </button>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 scrollbar-none">
        {NAV_GROUPS.map((group, index) => {
          const visible = group.items.filter(item => can(role, item.path));
          if (visible.length === 0) return null;
          return (
            <div key={group.label}>
              {collapsed
                ? index > 0 && <div className="mx-auto mb-3 h-px w-6 bg-sidebar-border" />
                : <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-subtle">{t(group.label)}</p>}
              <div className="space-y-0.5">{visible.map(renderItem)}</div>
            </div>
          );
        })}
      </nav>

      <div className={cn('shrink-0 p-3', collapsed && 'px-2')}>
        <div className={cn('flex items-center rounded-2xl bg-muted', collapsed ? 'flex-col gap-1 py-1.5' : 'gap-2.5 p-2')}>
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(140deg,hsl(var(--brand)),hsl(280_70%_62%))] text-[13px] font-semibold text-white">{initials}</span>
          {!collapsed && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-medium text-foreground">Demo admin</p>
              <p className="truncate text-[12px] capitalize text-muted-foreground">{t(role || 'Workspace')}</p>
            </div>
          )}
          <ThemeToggle className="h-9 w-9 justify-center px-0 hover:bg-card" />
        </div>
      </div>
    </aside>
  );
}
