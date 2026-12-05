export type LoadingLayout =
  | "hub"
  | "orders"
  | "order-queue"
  | "order-detail"
  | "create-order"
  | "catalogue"
  | "product-picker"
  | "product"
  | "inventory"
  | "inventory-rows"
  | "customers"
  | "customer-detail"
  | "analytics"
  | "finance"
  | "fulfillment"
  | "shipping"
  | "returns"
  | "feedback"
  | "growth"
  | "employees"
  | "channels"
  | "settings"
  | "admin"
  | "approvals"
  | "ai"
  | "auth"
  | "landing"
  | "table"
  | "form";

const routeLayouts: Record<string, LoadingLayout> = {
  dashboard: "hub",
  orders: "orders",
  inventory: "inventory",
  catalogue: "catalogue",
  customers: "customers",
  analytics: "analytics",
  finance: "finance",
  fulfillment: "fulfillment",
  shipping: "shipping",
  ndr: "shipping",
  returns: "returns",
  feedback: "feedback",
  growth: "growth",
  employees: "employees",
  channels: "channels",
  settings: "settings",
  operations: "settings",
  admin: "admin",
  "ai-coach": "ai",
  "sales-coach": "ai",
};

export function getLoadingLayout(pathname: string): LoadingLayout {
  const path = pathname.split(/[?#]/)[0].replace(/^\/demo(?=\/|$)/, "");
  const [page, detail] = path.split("/").filter(Boolean);
  if (!page) return "landing";
  if (page === "orders" && detail)
    return detail === "new" ? "create-order" : "order-detail";
  if (page === "catalogue" && detail)
    return detail === "add" ? "form" : "product";
  if (page === "customers" && detail) return "customer-detail";
  if (page === "admin" && detail === "approvals") return "approvals";
  if (page === "auth" || page === "pending-approval") return "auth";
  return routeLayouts[page] || "table";
}
