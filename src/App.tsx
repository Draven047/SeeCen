import { Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useParams, useLocation } from "react-router-dom";
import { FirstRunWizard } from "@/components/onboarding/FirstRunWizard";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { StoreProvider } from "@/contexts/StoreContext";
import { AICoachChatBubble } from "./components/ai-coach/AICoachChatBubble";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PageLoading } from "@/components/ui/page-loading";
import { HubSkeleton } from "@/components/hub/HubSkeleton";
import { getLoadingLayout } from "@/lib/loadingLayouts";
import { WorkspaceShell } from "@/components/layout/SellerOSLayout";
import { can, pageTitle } from "@/config/navigation";
import { brand } from "@/config/brand";
import { Pages, preloadCommonPages } from "@/routes/pages";

const HOME_TITLE = typeof document !== "undefined" ? document.title : "";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const {
  Landing, Auth, PendingApproval, NotFound, Hub, Orders, CreateOrder, OrderDetail, Catalogue, AddProduct,
  ProductDetail, Inventory, Customers, Customer360, Fulfillment, Shipping, Ndr, Returns, Finance, Analytics,
  Growth, Feedback, AICoachPage, SalesCoach, Employees, AdminPanel, Approvals, Channels, SettingsPage,
  OperationsPanel, UIKit,
} = Pages;

/** Shown inside the shell while a page's code arrives for the first time. */
function PageFallback() {
  const { pathname } = useLocation();
  const layout = getLoadingLayout(pathname);
  // The Hub has a skeleton that matches it block for block.
  if (layout === "hub") return <HubSkeleton />;
  return <PageLoading label="Loading page" variant={layout} />;
}

function FullScreenLoading({ label }: { label: string }) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-dvh bg-background px-5 py-6 text-foreground">
      <div className="mx-auto w-full max-w-6xl"><PageLoading label={label} variant={getLoadingLayout(pathname)} /></div>
    </div>
  );
}

/**
 * The workspace: one shell for every /demo page. The sidebar and header mount
 * once here; only the routed page inside <Outlet> changes.
 */
function Workspace() {
  const { user, loading, role, isApproved } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => { if (user && isApproved) preloadCommonPages(); }, [user, isApproved]);

  // Each page starts at the top and names itself in the browser tab.
  useEffect(() => {
    window.scrollTo(0, 0);
    const title = pageTitle(pathname);
    document.title = title ? `${title} · ${brand.name}` : brand.name;
    return () => { document.title = HOME_TITLE; };
  }, [pathname]);

  if (loading) return <FullScreenLoading label="Checking access" />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!isApproved) return <Navigate to="/pending-approval" replace />;
  if (role && !can(role, pathname)) return <Navigate to="/demo/dashboard" replace />;

  return (
    <WorkspaceShell>
      <Suspense fallback={<PageFallback />}>
        <Outlet />
      </Suspense>
    </WorkspaceShell>
  );
}

function LegacyRedirect({ to }: { to: string }) {
  const params = useParams();
  const path = Object.entries(params).reduce(
    (next, [key, value]) => next.replace(`:${key}`, value || ''),
    to,
  );
  return <Navigate to={path} replace />;
}

const LEGACY_PATHS = [
  'dashboard', 'orders', 'orders/new', 'inventory', 'feedback', 'finance', 'growth', 'fulfillment', 'shipping',
  'catalogue', 'catalogue/add', 'returns', 'customers', 'employees', 'analytics', 'admin', 'admin/approvals',
  'channels', 'settings', 'operations', 'sales-coach', 'ai-coach', 'ui-kit',
];

function AppRoutes() {
  const { user, isApproved, role } = useAuth();
  const location = useLocation();
  const showChatBubble = user && isApproved && role === 'sales';
  const isDemoRoute = location.pathname.startsWith('/demo');

  return (
    <>
      <Suspense fallback={<FullScreenLoading label="Preparing your workspace" />}>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/pending-approval" element={<PendingApproval />} />
          <Route path="/" element={<Landing />} />

          <Route path="/demo" element={<Workspace />}>
            <Route index element={<Navigate to="/demo/dashboard" replace />} />
            <Route path="dashboard" element={<Hub />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/new" element={<CreateOrder />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="catalogue" element={<Catalogue />} />
            <Route path="catalogue/add" element={<AddProduct />} />
            <Route path="catalogue/:id" element={<ProductDetail />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="customers" element={<Customers />} />
            <Route path="customers/:id" element={<Customer360 />} />
            <Route path="fulfillment" element={<Fulfillment />} />
            <Route path="shipping" element={<Shipping />} />
            <Route path="ndr" element={<Ndr />} />
            <Route path="returns" element={<Returns />} />
            <Route path="finance" element={<Finance />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="growth" element={<Growth />} />
            <Route path="feedback" element={<Feedback />} />
            <Route path="ai-coach" element={<AICoachPage />} />
            <Route path="sales-coach" element={<SalesCoach />} />
            <Route path="employees" element={<Employees />} />
            <Route path="admin" element={<AdminPanel />} />
            <Route path="admin/approvals" element={<Approvals />} />
            <Route path="channels" element={<Channels />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="operations" element={<OperationsPanel />} />
            <Route path="ui-kit" element={<UIKit />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Legacy app paths redirect to the open demo namespace. */}
          {LEGACY_PATHS.map(path => <Route key={path} path={`/${path}`} element={<Navigate to={`/demo/${path}`} replace />} />)}
          <Route path="/orders/:id" element={<LegacyRedirect to="/demo/orders/:id" />} />
          <Route path="/catalogue/:id" element={<LegacyRedirect to="/demo/catalogue/:id" />} />
          <Route path="/customers/:id" element={<LegacyRedirect to="/demo/customers/:id" />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {showChatBubble && <AICoachChatBubble />}
      {isDemoRoute && <FirstRunWizard />}
    </>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="seecen-theme" disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <Toaster />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ErrorBoundary>
            <AuthProvider>
              <StoreProvider>
                <AppRoutes />
              </StoreProvider>
            </AuthProvider>
          </ErrorBoundary>
        </BrowserRouter>
      </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
