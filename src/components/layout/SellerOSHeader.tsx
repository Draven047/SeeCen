import { useStore } from '@/contexts/StoreContext';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { NotificationsDropdown } from './NotificationsDropdown';
import { DemoModeControl } from './DemoModeControl';
import { CommandPalette } from './CommandPalette';
import { HelpSheet } from './HelpSheet';
import { brand } from '@/config/brand';
import { BrandMark } from '@/components/BrandMark';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { Menu, ShoppingBag } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { SellerOSMoreMenu } from './SellerOSMoreMenu';
import { StoreStatusDrawer } from './StoreStatusDrawer';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Hub',
  '/orders': 'Orders',
  '/inventory': 'Inventory',
  '/feedback': 'Feedback',
  '/finance': 'Finance',
  '/growth': 'Growth',
  '/catalogue': 'Catalogue',
  '/customers': 'Customers',
  '/employees': 'Employees',
  '/analytics': 'Analytics',
  '/channels': 'Channels',
  '/settings': 'Settings',
  '/admin': 'Admin',
  '/shipping': 'Shipping',
  '/ndr': 'NDR',
  '/fulfillment': 'Fulfillment',
  '/returns': 'Returns',
  '/ai-coach': 'AI Coach',
  '/admin/approvals': 'Approvals',
};

export function SellerOSHeader() {
  const { t } = useTranslation();
  const { currentStore } = useStore();
  const isMobile = useIsMobile();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [storeStatusOpen, setStoreStatusOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingOrders, setPendingOrders] = useState(0);

  // Listen for pending order count from IncomingOrderAlert
  useEffect(() => {
    const handler = (e: Event) => {
      setPendingOrders((e as CustomEvent).detail as number);
    };
    window.addEventListener('seecen-pending-orders', handler);
    return () => window.removeEventListener('seecen-pending-orders', handler);
  }, []);

  const pagePath = location.pathname.replace(/^\/demo/, '') || '/dashboard';
  const pageTitle = pageTitles[pagePath] || pageTitles[`/${pagePath.split('/')[1]}`] || '';

  return (
    <header className="workspace-header sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-white/95 px-3 backdrop-blur-md md:px-7">
      {/* Left: Store info */}
      <div className="flex flex-1 items-center gap-2 min-w-0 pr-2">
        {isMobile ? (
          <button
            type="button"
            onClick={() => setStoreStatusOpen(true)}
            aria-label="Open store status"
            className="flex min-h-11 min-w-0 items-center gap-2 rounded-md bg-white pr-2"
          >
            <BrandMark className="h-8 w-8 min-w-8" />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={cn(
                'w-2 h-2 rounded-full shrink-0',
                isOnline ? 'bg-[#563ed5]' : 'bg-[#9aa0a8]'
              )} />
              <span className="max-w-[140px] truncate text-sm font-bold text-[#17191c]">
                {currentStore?.name || brand.name}
              </span>
            </div>
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setStoreStatusOpen(true)}
              aria-label="Open store status"
              className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm transition-colors hover:bg-muted"
            >
              <span className={cn(
                'w-2 h-2 rounded-full shrink-0',
                isOnline ? 'bg-[#563ed5]' : 'bg-[#9aa0a8]'
              )} />
              <span className="text-sm font-medium text-foreground">
                {currentStore?.name || brand.name}
              </span>
              <span className={cn(
                'rounded px-1.5 py-0.5 text-[10px] font-medium',
                isOnline
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-[#f0f2f0] text-[#777e87]'
              )}>
                {isOnline ? t('Online') : t('Offline')}
              </span>
            </button>
            {pageTitle && (
              <span className="text-sm text-muted-foreground">
                / {t(pageTitle)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Right: actions */}
      <div className="flex shrink-0 items-center gap-1.5">
        {/* Pending orders badge */}
        {pendingOrders > 0 && !isMobile && (
          <div className="relative flex h-11 w-11 animate-pulse items-center justify-center rounded-full bg-white text-[#17191c] shadow-[0_14px_36px_-30px_rgba(15,23,42,0.65)]">
            <ShoppingBag className="h-5 w-5" />
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#563ed5] text-[10px] font-bold text-white">
              {pendingOrders}
            </span>
          </div>
        )}
        {!isMobile && <CommandPalette />}
        {!isMobile && <HelpSheet />}
        <DemoModeControl compact={isMobile} />
        <NotificationsDropdown />

        {/* More menu — mobile only */}
        {isMobile && (
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Open more navigation" className="relative flex h-11 w-11 items-center justify-center rounded-md text-foreground hover:bg-muted">
                <Menu className="h-5 w-5" />
                {pendingOrders > 0 && <span className="absolute right-0 top-0 rounded-full bg-primary px-1 text-[10px] text-white">{pendingOrders}<span className="sr-only"> pending orders</span></span>}
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="max-h-[min(520px,calc(100dvh-6rem))] w-[280px] p-0">
              <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
              <SheetDescription className="sr-only">Switch stores or open a workspace page.</SheetDescription>
              <SellerOSMoreMenu onClose={() => setMoreOpen(false)} />
            </SheetContent>
          </Sheet>
        )}
      </div>

      {/* Store Status Drawer */}
      <StoreStatusDrawer
        open={storeStatusOpen}
        onOpenChange={setStoreStatusOpen}
        isOnline={isOnline}
        onToggleOnline={() => setIsOnline(!isOnline)}
      />
    </header>
  );
}
