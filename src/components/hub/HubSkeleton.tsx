/** Mirrors the Hub's real layout block for block, so nothing moves when data lands. */
export function HubSkeleton() {
  const row = (key: number) => (
    <div key={key} className="flex items-center gap-4 px-5 py-3.5">
      <div className="sk h-4 w-4" />
      <div className="min-w-0 flex-1 space-y-2"><div className="sk h-3.5 w-2/5" /><div className="sk h-3 w-3/5" /></div>
      <div className="sk h-3.5 w-14" />
      <div className="sk hidden h-8 w-24 sm:block" />
    </div>
  );
  return (
    <div className="page-skeleton mx-auto max-w-[1240px]" role="status" aria-label="Loading the Hub">
      <div className="pb-9 pt-1">
        <div className="sk h-3.5 w-48" />
        <div className="mt-4 space-y-2.5"><div className="sk h-7 w-[min(560px,90%)]" /><div className="sk h-7 w-[min(420px,70%)]" /></div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-8">
          <div className="border-b border-border px-5 py-4"><div className="sk h-4 w-16" /><div className="sk mt-2 h-3 w-56" /></div>
          <div className="divide-y divide-border">{[0, 1, 2, 3, 4, 5].map(row)}</div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <div className="rounded-xl border border-border bg-card p-5"><div className="sk h-4 w-12" /><div className="sk mt-5 h-3 w-28" /><div className="sk mt-2 h-7 w-32" /><div className="sk mt-5 h-1.5 w-full" /><div className="mt-4 space-y-2.5"><div className="sk h-3 w-full" /><div className="sk h-3 w-full" /><div className="sk h-3 w-full" /></div></div>
          <div className="rounded-xl border border-border bg-card p-5"><div className="sk h-4 w-24" /><div className="mt-5 space-y-5"><div className="sk h-3.5 w-full" /><div className="sk h-3.5 w-full" /><div className="sk h-3.5 w-full" /></div></div>
        </div>
      </div>
    </div>
  );
}
