// Cash-on-delivery money that couriers have collected but not yet paid out.

export interface CodRow {
  id: string;
  order_id?: string | null;
  order_number?: string | null;
  courier?: string | null;
  expected_amount: number | string | null;
  collected_amount: number | string | null;
  status: string | null;
  delivered_at?: string | null;
  expected_at?: string | null;
  remitted_at?: string | null;
  created_at?: string | null;
}

export type AgeBucket = 'current' | 'late' | 'overdue';

export const AGE_BUCKETS: { key: AgeBucket; label: string; hint: string }[] = [
  { key: 'current', label: '0–7 days', hint: 'Within the normal remittance cycle' },
  { key: 'late', label: '8–14 days', hint: 'Past the weekly cycle — chase it' },
  { key: 'overdue', label: '15+ days', hint: 'Escalate with the courier' },
];

const DAY = 86_400_000;

export function codOutstanding(row: CodRow) {
  if (row.status !== 'pending') return 0;
  const gap = Number(row.expected_amount || 0) - Number(row.collected_amount || 0);
  return Number.isFinite(gap) ? Math.max(0, gap) : 0;
}

export function codAgeDays(row: CodRow, now = new Date()) {
  const since = new Date(row.delivered_at || row.created_at || '').getTime();
  if (!Number.isFinite(since)) return 0;
  return Math.max(0, Math.floor((now.getTime() - since) / DAY));
}

export function ageBucket(days: number): AgeBucket {
  return days >= 15 ? 'overdue' : days >= 8 ? 'late' : 'current';
}

export interface CourierLedger {
  courier: string;
  expected: number;
  received: number;
  outstanding: number;
  orders: number;
  oldestDays: number;
  buckets: Record<AgeBucket, number>;
}

/** One row per courier: what they owed, what arrived, and how old the gap is. */
export function courierLedger(rows: CodRow[], now = new Date()): CourierLedger[] {
  const map = new Map<string, CourierLedger>();
  for (const row of rows) {
    const courier = row.courier || 'Unassigned courier';
    const entry = map.get(courier) || { courier, expected: 0, received: 0, outstanding: 0, orders: 0, oldestDays: 0, buckets: { current: 0, late: 0, overdue: 0 } };
    const expected = Number(row.expected_amount || 0) || 0;
    const received = Number(row.collected_amount || 0) || 0;
    const outstanding = codOutstanding(row);
    entry.expected += expected;
    entry.received += Math.min(expected, received);
    entry.orders += 1;
    if (outstanding > 0) {
      const days = codAgeDays(row, now);
      entry.outstanding += outstanding;
      entry.oldestDays = Math.max(entry.oldestDays, days);
      entry.buckets[ageBucket(days)] += outstanding;
    }
    map.set(courier, entry);
  }
  return [...map.values()].sort((a, b) => b.outstanding - a.outstanding || a.courier.localeCompare(b.courier));
}

export function codTotals(rows: CodRow[], now = new Date()) {
  const buckets: Record<AgeBucket, number> = { current: 0, late: 0, overdue: 0 };
  let outstanding = 0;
  let oldestDays = 0;
  for (const row of rows) {
    const gap = codOutstanding(row);
    if (gap <= 0) continue;
    const days = codAgeDays(row, now);
    outstanding += gap;
    oldestDays = Math.max(oldestDays, days);
    buckets[ageBucket(days)] += gap;
  }
  return { outstanding, buckets, oldestDays, lateAmount: buckets.late + buckets.overdue };
}
