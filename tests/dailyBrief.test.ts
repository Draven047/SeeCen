import { describe, expect, it } from 'bun:test';
import { briefText, dailyBrief } from '../src/lib/dailyBrief';
import type { TaskGroup, TaskKind, WorkTask } from '../src/lib/workQueue';

const GROUP: Record<TaskKind, TaskGroup> = { dispatch: 'dispatch', cod_confirm: 'dispatch', ndr: 'deliveries', return: 'deliveries', cod_late: 'cash', dispute: 'cash', stock: 'stock' };
let seq = 0;
function task(kind: TaskKind, overrides: Partial<WorkTask> = {}): WorkTask {
  seq += 1;
  return {
    id: `${kind}:${seq}`, kind, group: GROUP[kind], severity: 'warning', score: 1000, ref: null, title: 'Task', reason: '', due: null, dueAt: null,
    amount: null, href: '/demo/dashboard', action: { type: 'link', label: 'Open' }, ...overrides,
  };
}
const overdue = () => task('dispatch', { due: '14h overdue', dueAt: 1, severity: 'critical' });
const ndr = (due: string, dueAt: number) => task('ndr', { due, dueAt });

describe('daily brief', () => {
  it('says so when nothing needs attention', () => {
    const parts = dailyBrief([]);
    expect(briefText(parts)).toBe('Nothing needs you right now. Orders are on schedule, deliveries are moving, and cash is arriving on time.');
    expect(parts[0].strong).toBe(true);
  });

  it('leads with urgent work, then money, two facts to a sentence', () => {
    const parts = dailyBrief([
      overdue(),
      ndr('21h left to act', 2000), ndr('11h left to act', 1000),
      task('cod_late', { amount: 13381 }),
    ]);
    expect(briefText(parts)).toBe('1 order is past dispatch time and 2 failed deliveries can still be rescued, the first within 11h. ₹13,381 of COD is late from couriers.');
    // the numbers are the emphasised parts
    expect(parts.filter(part => part.strong).map(part => part.text)).toEqual(['1 order', '2 failed deliveries', '₹13,381']);
  });

  it('uses singular and plural forms correctly', () => {
    expect(briefText(dailyBrief([overdue(), overdue(), ndr('5h left to act', 1)])))
      .toBe('2 orders are past dispatch time and 1 failed delivery can still be rescued, with 5h left.');
    expect(briefText(dailyBrief([task('cod_confirm'), task('stock'), task('stock')])))
      .toBe('1 risky COD order needs confirming before shipping and 2 products are running low.');
    expect(briefText(dailyBrief([task('return')]))).toBe('1 return is waiting for a decision.');
  });

  it('leaves the window out once it has closed', () => {
    expect(briefText(dailyBrief([ndr('Window closed — act now', 1)]))).toBe('1 failed delivery can still be rescued.');
  });

  it('counts a dispatch task as overdue only when it is', () => {
    expect(briefText(dailyBrief([task('dispatch', { due: 'Dispatch in 3h', dueAt: 1 }), task('stock')]))).toBe('1 product is running low.');
  });

  it('caps the brief at four facts and points to the rest', () => {
    const parts = dailyBrief([
      overdue(), ndr('11h left to act', 1), task('cod_confirm'), task('cod_late', { amount: 5000 }), task('stock'), task('return'),
    ]);
    expect(briefText(parts)).toBe('1 order is past dispatch time and 1 failed delivery can still be rescued, with 11h left. 1 risky COD order needs confirming before shipping and ₹5,000 of COD is late from couriers. 2 more below.');
  });

  it('mentions open disputes only when there is room for them', () => {
    expect(briefText(dailyBrief([task('dispute'), task('dispute')]))).toBe('2 courier disputes are still open.');
    const crowded = briefText(dailyBrief([task('cod_late', { amount: 900 }), task('stock'), task('dispute')]));
    expect(crowded).toBe('₹900 of COD is late from couriers and 1 product is running low.');
  });

  it('joins the parts back into the same sentence', () => {
    const parts = dailyBrief([overdue(), task('stock')]);
    expect(briefText(parts)).toBe(parts.map(part => part.text).join(''));
    expect(briefText([])).toBe('');
  });
});
