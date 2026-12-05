import { ReactNode } from 'react';
import { SellerOSSidebar } from './SellerOSSidebar';
import { SellerOSHeader } from './SellerOSHeader';
import { SellerOSBottomNav } from './SellerOSBottomNav';
import { WarningBannerSystem } from './WarningBannerSystem';
import { PageTransition } from './PageTransition';
import { IncomingOrderAlert } from '@/components/orders/IncomingOrderAlert';
import { KeyboardShortcutsDialog } from './KeyboardShortcutsDialog';
import { NewOrderFAB } from './NewOrderFAB';
import { SidebarProvider, useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { useLocation } from 'react-router-dom';

function SellerOSContent({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar();
  const isMobile = useIsMobile();
  const { pathname } = useLocation();

  return (
    <div className="workspace min-h-screen bg-background">
      <a href="#workspace-main" className="sr-only fixed left-4 top-3 z-[100] rounded-md bg-foreground px-4 py-3 text-sm text-background focus:not-sr-only">Skip to content</a>
      {/* Desktop sidebar */}
      {!isMobile && <SellerOSSidebar />}

      <div className={cn(
        'min-h-screen min-w-0 flex flex-col',
        isMobile ? 'ml-0' : collapsed ? 'ml-[76px]' : 'ml-60'
      )}>
        <SellerOSHeader />
        <WarningBannerSystem />
        <main id="workspace-main" tabIndex={-1} className={cn(
          'workspace-main min-w-0 flex-1 outline-none',
          isMobile ? 'px-4 pt-5 pb-[calc(88px+env(safe-area-inset-bottom))]' : 'px-7 py-7 xl:px-9'
        )}>
          <div className="workspace-content"><PageTransition>{children}</PageTransition></div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      {isMobile && <SellerOSBottomNav />}

      {/* Mock order popup for testing */}
      <IncomingOrderAlert />
      {pathname.replace(/\/$/, '') !== '/demo/orders' && <NewOrderFAB />}
      <KeyboardShortcutsDialog />
    </div>
  );
}

export function SellerOSLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <SellerOSContent>{children}</SellerOSContent>
    </SidebarProvider>
  );
}
