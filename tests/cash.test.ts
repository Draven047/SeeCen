import { describe, expect, it } from 'bun:test';
import { ageBucket, codAgeDays, codOutstanding, codTotals, courierLedger, type CodRow } from '../src/lib/cash';

const now = new Date(2026, 11, 5, 12, 0, 0);
const DAY = 86_400_000;
const ago = (days: number) => new Date(now.getTime() - days * DAY).toISOString();

function row(overrides: Partial<CodRow> = {}): CodRow {
  return { id: 'c', courier: 'Delhivery Demo', expected_amount: 1000, collected_amount: 0, status: 'pending', delivered_at: ago(3), ...overrides };
}

describe('COD ageing', () => {
  it('puts the boundaries at 8 and 15 days', () => {
    expect(ageBucket(0)).toBe('current');
    expect(ageBucket(7)).toBe('current');
    expect(ageBucket(8)).toBe('late');
    expect(ageBucket(14)).toBe('late');
    expect(ageBucket(15)).toBe('overdue');
    expect(ageBucket(60)).toBe('overdue');
  });

  it('measures age from delivery, falling back to when the row was created', () => {
    expect(codAgeDays(row({ delivered_at: ago(9) }), now)).toBe(9);
    expect(codAgeDays(row({ delivered_at: ago(9.9) }), now)).toBe(9);
    expect(codAgeDays(row({ delivered_at: null, created_at: ago(4) }), now)).toBe(4);
    expect(codAgeDays(row({ delivered_at: null, created_at: null }), now)).toBe(0);
    expect(codAgeDays(row({ delivered_at: new Date(now.getTime() + DAY).toISOString() }), now)).toBe(0);
  });

  it('counts only pending money that has not arrived', () => {
    expect(codOutstanding(row({ expected_amount: 1000, collected_amount: 400 }))).toBe(600);
    expect(codOutstanding(row({ expected_amount: '2500', collected_amount: null }))).toBe(2500);
    expect(codOutstanding(row({ expected_amount: 1000, collected_amount: 1200 }))).toBe(0);
    expect(codOutstanding(row({ status: 'reconciled', collected_amount: 0 }))).toBe(0);
    expect(codOutstanding(row({ expected_amount: 'abc' as unknown as number }))).toBe(0);
  });
});

describe('courier ledger', () => {
  const rows = [
    row({ id: 'a', courier: 'Shiprocket Demo', expected_amount: 5000, delivered_at: ago(9) }),
    row({ id: 'b', courier: 'Shiprocket Demo', expected_amount: 8000, delivered_at: ago(16) }),
    row({ id: 'c', courier: 'Shiprocket Demo', expected_amount: 3000, collected_amount: 3000, status: 'reconciled', delivered_at: ago(20) }),
    row({ id: 'd', courier: 'BlueDart Demo', expected_amount: 2000, collected_amount: 500, delivered_at: ago(2) }),
    row({ id: 'e', courier: null, expected_amount: 700, collected_amount: 700, status: 'reconciled', delivered_at: ago(5) }),
  ];

  it('gives one row per courier with what was expected, received and is still owed', () => {
    const ledger = courierLedger(rows, now);
    expect(ledger.map(entry => entry.courier)).toEqual(['Shiprocket Demo', 'BlueDart Demo', 'Unassigned courier']);
    expect(ledger[0]).toEqual({ courier: 'Shiprocket Demo', expected: 16000, received: 3000, outstanding: 13000, orders: 3, oldestDays: 16, buckets: { current: 0, late: 5000, overdue: 8000 } });
    expect(ledger[1]).toEqual({ courier: 'BlueDart Demo', expected: 2000, received: 500, outstanding: 1500, orders: 1, oldestDays: 2, buckets: { current: 1500, late: 0, overdue: 0 } });
    expect(ledger[2]).toMatchObject({ outstanding: 0, oldestDays: 0, received: 700 });
  });

  it('never reports more received than was expected', () => {
    const [entry] = courierLedger([row({ expected_amount: 1000, collected_amount: 1400, status: 'reconciled' })], now);
    expect(entry.received).toBe(1000);
    expect(entry.outstanding).toBe(0);
  });

  it('totals the store by age and matches the sum of the couriers', () => {
    const totals = codTotals(rows, now);
    expect(totals).toEqual({ outstanding: 14500, buckets: { current: 1500, late: 5000, overdue: 8000 }, oldestDays: 16, lateAmount: 13000 });
    expect(courierLedger(rows, now).reduce((sum, entry) => sum + entry.outstanding, 0)).toBe(totals.outstanding);
  });

  it('is zero for a store with no COD', () => {
    expect(courierLedger([], now)).toEqual([]);
    expect(codTotals([], now)).toEqual({ outstanding: 0, buckets: { current: 0, late: 0, overdue: 0 }, oldestDays: 0, lateAmount: 0 });
  });
});
