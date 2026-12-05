import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  PageLoading,
  TableRowsLoading,
} from "../src/components/ui/page-loading";
import {
  getLoadingLayout,
  type LoadingLayout,
} from "../src/lib/loadingLayouts";
import {
  ProductCard,
  type Product,
} from "../src/components/catalogue/ProductCard";

describe("Layout-aware loading", () => {
  const routes: Record<string, LoadingLayout> = {
    "/demo/dashboard": "hub",
    "/demo/orders": "orders",
    "/demo/orders/new": "create-order",
    "/demo/orders/abc": "order-detail",
    "/demo/catalogue": "catalogue",
    "/demo/catalogue/add": "form",
    "/demo/catalogue/abc": "product",
    "/demo/inventory": "inventory",
    "/demo/customers": "customers",
    "/demo/customers/abc": "customer-detail",
    "/demo/finance": "finance",
    "/demo/analytics": "analytics",
    "/demo/fulfillment": "fulfillment",
    "/demo/shipping": "shipping",
    "/demo/returns": "returns",
    "/demo/ndr": "shipping",
    "/demo/feedback": "feedback",
    "/demo/growth": "growth",
    "/demo/employees": "employees",
    "/demo/channels": "channels",
    "/demo/settings": "settings",
    "/demo/operations": "settings",
    "/demo/admin": "admin",
    "/demo/admin/approvals": "approvals",
    "/demo/ai-coach": "ai",
    "/demo/sales-coach": "ai",
    "/auth": "auth",
    "/": "landing",
  };

  test("selects the destination layout, including details and legacy URLs", () => {
    for (const [route, layout] of Object.entries(routes)) {
      expect(getLoadingLayout(route)).toBe(layout);
      expect(getLoadingLayout(`${route}/?view=recent#details`)).toBe(layout);
      if (route.startsWith("/demo/"))
        expect(getLoadingLayout(route.slice(5))).toBe(layout);
    }
  });

  test("announces once and keeps placeholder content out of the accessibility tree", () => {
    for (const variant of new Set(Object.values(routes))) {
      const html = renderToStaticMarkup(
        <PageLoading variant={variant} label="Loading test records" />,
      );
      expect(html.match(/role="status"/g)).toHaveLength(1);
      expect(html).toContain('aria-busy="true"');
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain(`data-loading-layout="${variant}"`);
      expect(html).not.toContain("<button");
      expect(html).not.toContain('tabindex="0"');
    }
  });

  test("uses different structural compositions rather than identical card loaders", () => {
    const layouts: LoadingLayout[] = [
      "orders",
      "catalogue",
      "hub",
      "finance",
      "analytics",
      "settings",
      "feedback",
    ];
    const bodies = layouts.map((variant) =>
      renderToStaticMarkup(
        <PageLoading variant={variant} header={false} />,
      ).replace(/data-loading-layout="[^"]*"/, ""),
    );
    expect(new Set(bodies).size).toBe(layouts.length);
  });

  test("table placeholders render actual rows and cells without nested page headers", () => {
    const html = renderToStaticMarkup(
      <table>
        <tbody>
          <TableRowsLoading columns={4} rows={3} />
        </tbody>
      </table>,
    );
    expect(html.match(/<tr /g)).toHaveLength(3);
    expect(html.match(/<td /g)).toHaveLength(12);
    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).not.toContain("<h1");
  });
});

describe("Catalogue presentation", () => {
  const product: Product = {
    id: "synthetic",
    name: "Everyday Court Sneaker",
    brand: "SeeCen Studio",
    category: "Footwear",
    hsn_code: null,
    base_price: 3490,
    mrp: null,
    description: null,
    image_urls: null,
    is_active: true,
    created_at: "2026-10-20",
    updated_at: "2026-10-20",
  };
  const render = (stock?: number, canManage = true) =>
    renderToStaticMarkup(
      <ProductCard
        product={product}
        variantCount={2}
        totalStock={stock}
        canManage={canManage}
        onView={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
        formatCurrency={String}
      />,
    );
  test("does not invent stock levels when inventory was not queried", () => {
    expect(render()).not.toContain("Out of Stock");
    expect(render()).not.toContain("0 units");
    expect(render(0)).toContain("Out of Stock");
    expect(render(25)).toContain("25 units");
  });
  test("retains named editing actions only for management roles", () => {
    expect(render()).toContain('aria-label="Edit Everyday Court Sneaker"');
    expect(render(undefined, false)).not.toContain(
      'aria-label="Edit Everyday Court Sneaker"',
    );
    expect(render()).toContain('aria-label="View Everyday Court Sneaker"');
  });
});
