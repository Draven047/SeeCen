import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { StoreSwitcher } from './StoreSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { cn } from '@/lib/utils';
import { NAV_GROUPS, can, isActivePath } from '@/config/navigation';
import { useWorkspace } from '@/hooks/useWorkspace';

export function SellerOSMoreMenu({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const location = useLocation();
  const { role } = useAuth();
  const { summary } = useWorkspace();

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="border-b border-border p-4 pr-14">
        <StoreSwitcher collapsed={false} />
      </div>
      <nav aria-label="All pages" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {NAV_GROUPS.map((group) => {
          const visible = group.items.filter(item => can(role, item.path));
          if (visible.length === 0) return null;
          return (
            <div key={group.label} className="mb-3">
              <p className="px-3 pb-1 pt-2 text-[11.5px] font-medium text-subtle">{t(group.label)}</p>
              {visible.map((item) => {
                const active = isActivePath(item, location.pathname);
                const count = item.badge?.group ? summary.byGroup[item.badge.group] : (item.badge?.kinds || []).reduce((sum, kind) => sum + summary.byKind[kind], 0);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.exact}
                    onClick={onClose}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] transition-colors',
                      active ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <item.icon className={cn('h-[18px] w-[18px] shrink-0', active && 'text-primary')} strokeWidth={1.6} />
                    <span className="flex-1">{t(item.label)}</span>
                    {count > 0 && <span className="num text-xs text-muted-foreground">{count}</span>}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-2">
        <span className="text-xs capitalize text-muted-foreground">{t(role || 'Workspace')}</span>
        <ThemeToggle showLabel className="hover:bg-muted" />
      </div>
    </div>
  );
}
