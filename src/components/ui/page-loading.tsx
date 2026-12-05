import { cn } from "@/lib/utils";
import type { LoadingLayout } from "@/lib/loadingLayouts";
import "@/components/orders/order-queue.css";

function Block({ className }: { className?: string }) {
  return (
    <div className={cn("loading-block h-3 max-w-full rounded bg-muted", className)} />
  );
}

function Lines({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }, (_, i) => (
        <Block key={i} className={i % 2 ? "w-2/3" : "w-full"} />
      ))}
    </div>
  );
}

function Metrics({ count = 4 }: { count?: number }) {
  return (
    <div
      className={cn(
        "grid divide-x divide-border border-y bg-card",
        count === 3 ? "grid-cols-3" : "grid-cols-2 lg:grid-cols-4",
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-4 p-4">
          <Block className="w-20" />
          <Block className="h-7 w-24 max-w-full" />
          <Block className="h-2 w-16" />
        </div>
      ))}
    </div>
  );
}

function Rows({
  count = 6,
  image = false,
}: {
  count?: number;
  image?: boolean;
}) {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex min-h-20 items-center gap-4 py-4">
          {image && <Block className="h-12 w-12 shrink-0" />}
          <div className="min-w-0 flex-1 space-y-3">
            <Block className="w-36 max-w-full" />
            <Block className="h-2 w-24 max-w-full" />
          </div>
          <Block className="hidden w-20 sm:block" />
          <Block className="h-6 w-16 shrink-0" />
        </div>
      ))}
    </div>
  );
}

function OrderRows({ count, columns = false }: { count: number; columns?: boolean }) {
  return <div className="order-queue divide-y bg-card">
    {columns && <div className="order-columns"><Block className="w-24" /><Block className="w-20" /><Block className="ml-auto w-12" /><Block className="ml-auto w-16" /></div>}
    {Array.from({ length: count }, (_, i) => <div key={i} className="order-row border-l-transparent">
      <div className="order-identity min-w-0 space-y-3"><Block className="w-24" /><Block className="w-32" /><Block className="h-2 w-20" /></div>
      <div className="order-stage space-y-3"><Block className="w-16" /><Block className="h-2 w-12" /></div>
      <div className="order-amount space-y-3"><Block className="ml-auto h-4 w-16" /><Block className="ml-auto h-2 w-12" /></div>
      <div className="order-action"><Block className="ml-auto h-11 w-28" /></div>
    </div>)}
  </div>;
}

function Chart({ compact = false }: { compact?: boolean }) {
  return (
    <div className="space-y-6 rounded-lg border bg-card p-5">
      <div className="flex justify-between gap-4">
        <Block className="h-4 w-32" />
        <Block className="w-16" />
      </div>
      <div
        className={cn(
          "flex items-end gap-3 border-b border-l px-3 pt-4",
          compact ? "h-36" : "h-60",
        )}
      >
        {[32, 48, 38, 62, 50, 74, 65, 82, 72, 92, 76, 88].map((height, i) => (
          <div
            key={i}
            className="loading-block min-w-0 flex-1 rounded-t bg-muted"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
      <div className="flex justify-between">
        <Block className="h-2 w-12" />
        <Block className="h-2 w-12" />
        <Block className="h-2 w-12" />
      </div>
    </div>
  );
}

function ProductGrid({
  count = 6,
  picker = false,
}: {
  count?: number;
  picker?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid gap-4",
        picker
          ? "grid-cols-2 md:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="min-w-0 overflow-hidden rounded-lg border bg-card"
        >
          <Block className="aspect-[4/3] h-auto rounded-none" />
          <div className="space-y-3 p-4">
            <Block className="w-4/5" />
            <Block className="h-2 w-1/2" />
            <Block className="h-5 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Form() {
  return (
    <div className="space-y-6 rounded-lg border bg-card p-5">
      <Block className="h-5 w-36" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="space-y-2">
          <Block className="w-24" />
          <Block className="h-11 w-full" />
        </div>
      ))}
      <Block className="h-11 w-28" />
    </div>
  );
}

function Detail({ product = false }: { product?: boolean }) {
  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-5 rounded-lg border bg-card p-5">
        {product ? (
          <Block className="aspect-[4/3] h-auto w-full" />
        ) : (
          <>
            <Block className="h-6 w-44" />
            <Rows count={4} image />
          </>
        )}
        <Lines />
      </div>
      <div className="space-y-5">
        <Form />
        <div className="rounded-lg border bg-card p-5">
          <Lines count={4} />
        </div>
      </div>
    </div>
  );
}

function Content({ variant, rows }: { variant: LoadingLayout; rows: number }) {
  switch (variant) {
    case "order-queue":
      return <OrderRows count={rows} />;
    case "inventory-rows":
      return <Rows count={rows} image />;
    case "orders":
      return (
        <>
          <Block className="h-11 w-full" />
          <div className="flex gap-5 border-b pb-3">
            <Block className="w-20" />
            <Block className="w-20" />
            <Block className="w-20" />
          </div>
          <div className="overflow-hidden rounded-lg border bg-card">
            <OrderRows count={rows} columns />
          </div>
        </>
      );
    case "catalogue":
      return <ProductGrid count={rows} />;
    case "product-picker":
      return <ProductGrid count={rows} picker />;
    case "create-order":
      return (
        <>
          <div className="flex justify-between border-b py-3">
            <Block className="w-16" />
            <Block className="w-16" />
            <Block className="w-16" />
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <Block className="h-11 w-full" />
              <ProductGrid count={4} picker />
            </div>
            <Form />
          </div>
        </>
      );
    case "product":
      return <Detail product />;
    case "order-detail":
    case "customer-detail":
      return <Detail />;
    case "hub":
      return (
        <>
          <Metrics />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <Chart />
            <div className="rounded-lg border bg-card p-5">
              <Block className="h-4 w-32" />
              <Rows count={3} />
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Rows count={3} />
            <Rows count={3} image />
          </div>
        </>
      );
    case "analytics":
      return (
        <>
          <Metrics />
          <Chart />
          <div className="grid gap-5 md:grid-cols-2">
            <Chart compact />
            <Chart compact />
          </div>
        </>
      );
    case "finance":
      return (
        <>
          <Block className="h-4 w-28" />
          <Metrics count={3} />
          <Metrics />
          <div className="flex gap-5 border-b py-3">
            <Block className="w-20" />
            <Block className="w-20" />
            <Block className="w-20" />
          </div>
          <Rows count={4} />
        </>
      );
    case "inventory":
      return (
        <>
          <Metrics count={3} />
          <Block className="h-11 w-full" />
          <Rows count={rows} image />
        </>
      );
    case "customers":
      return (
        <>
          <Metrics />
          <Block className="h-11 w-full" />
          <Rows count={rows} image />
        </>
      );
    case "fulfillment":
      return (
        <>
          <Metrics count={3} />
          <div className="flex gap-5 border-b py-3">
            <Block className="w-20" />
            <Block className="w-20" />
            <Block className="w-20" />
          </div>
          <Rows count={rows} />
        </>
      );
    case "shipping":
    case "returns":
      return (
        <>
          <Metrics count={3} />
          <Rows count={rows} />
        </>
      );
    case "feedback":
      return (
        <div className="space-y-4">
          {Array.from({ length: Math.min(rows, 4) }, (_, i) => (
            <div key={i} className="space-y-4 border-b py-5">
              <div className="flex gap-3">
                <Block className="h-9 w-9 rounded-full" />
                <Block className="mt-2 w-32" />
              </div>
              <Lines />
              <Block className="h-2 w-24" />
            </div>
          ))}
        </div>
      );
    case "growth":
      return (
        <>
          <Metrics />
          <div className="grid gap-5 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-6 rounded-lg border bg-card p-5">
                <Block className="h-24 w-full" />
                <Lines />
                <Block className="h-10 w-24" />
              </div>
            ))}
          </div>
        </>
      );
    case "channels":
      return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="space-y-5 rounded-lg border bg-card p-5">
              <div className="flex items-center gap-3">
                <Block className="h-10 w-10" />
                <Block className="w-28" />
              </div>
              <Lines count={2} />
              <div className="flex justify-between">
                <Block className="h-6 w-20" />
                <Block className="h-9 w-24" />
              </div>
            </div>
          ))}
        </div>
      );
    case "admin":
      return (
        <>
          <Metrics />
          <div className="grid gap-5 md:grid-cols-2">
            <Form />
            <Form />
          </div>
        </>
      );
    case "settings":
      return (
        <div className="grid items-start gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
          <div className="space-y-5 border-b pb-4 md:border-b-0">
            <Lines count={5} />
          </div>
          <div className="space-y-6">
            <Form />
            <Form />
          </div>
        </div>
      );
    case "ai":
      return (
        <div className="grid gap-5 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-6 rounded-lg border bg-card p-5">
              <Block className="h-5 w-28" />
              <Lines count={4} />
              <Block className="h-20 w-full" />
              <Lines count={3} />
            </div>
          ))}
        </div>
      );
    case "auth":
      return (
        <div className="mx-auto w-full max-w-sm py-12">
          <Form />
        </div>
      );
    case "form":
      return (
        <div className="mx-auto max-w-3xl">
          <Form />
        </div>
      );
    case "landing":
      return (
        <div className="min-h-[70vh] space-y-10 bg-neutral-950 px-6 py-12">
          <Block className="mx-auto h-16 w-48 bg-white/10" />
          <Block className="mx-auto h-6 w-72 max-w-full bg-white/10" />
          <Block className="mx-auto aspect-video h-auto w-full max-w-4xl bg-white/10" />
        </div>
      );
    default:
      return <Rows count={rows} />;
  }
}

interface PageLoadingProps {
  label?: string;
  variant?: LoadingLayout;
  header?: boolean;
  rows?: number;
  className?: string;
}

export function PageLoading({
  label = "Loading workspace",
  variant = "table",
  header = true,
  rows = 6,
  className,
}: PageLoadingProps) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      data-loading-layout={variant}
      className={cn("page-skeleton w-full min-w-0", className)}
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-5">
        {header && (
          <div className="flex min-h-16 items-start justify-between gap-4 py-2">
            <div className="space-y-3">
              <Block className="h-7 w-32" />
              <Block className="w-44 max-w-full" />
            </div>
            <Block className="h-10 w-24 shrink-0" />
          </div>
        )}
        <Content variant={variant} rows={rows} />
      </div>
    </div>
  );
}

/** Valid table markup keeps column widths stable while records are arriving. */
export function TableRowsLoading({
  columns,
  rows = 5,
  label = "Loading records",
}: {
  columns: number;
  rows?: number;
  label?: string;
}) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <tr key={row} className="page-skeleton border-b">
          {Array.from({ length: columns }, (_, col) => (
            <td key={col} className="h-16 px-4 py-3">
              {row === 0 && col === 0 && (
                <span role="status" className="sr-only">
                  {label}
                </span>
              )}
              <div aria-hidden="true">
                <Block
                  className={col === 0 ? "w-28 max-w-full" : "w-16 max-w-full"}
                />
              </div>
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
