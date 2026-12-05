// The brief at the top of the Hub: the day in two sentences, written from the
// same task list the queue shows, so the words can never disagree with the page.

import { formatCurrency } from '@/config/brand';
import { summariseQueue, type WorkTask } from './workQueue';

export interface BriefPart {
  text: string;
  /** Emphasised parts carry the numbers. */
  strong?: boolean;
  tone?: 'critical' | 'warning';
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function dailyBrief(tasks: WorkTask[]): BriefPart[] {
  const summary = summariseQueue(tasks);
  if (tasks.length === 0) {
    return [
      { text: 'Nothing needs you right now.', strong: true },
      { text: ' Orders are on schedule, deliveries are moving, and cash is arriving on time.' },
    ];
  }

  const parts: BriefPart[] = [];
  const clauses: BriefPart[][] = [];

  const ndr = tasks.filter(task => task.kind === 'ndr');
  const soonestNdr = ndr.reduce<WorkTask | null>((best, task) => (task.dueAt !== null && (!best || best.dueAt === null || task.dueAt < best.dueAt) ? task : best), null);

  if (summary.overdueDispatch > 0) {
    clauses.push([{ text: plural(summary.overdueDispatch, 'order'), strong: true, tone: 'critical' }, { text: ` ${summary.overdueDispatch === 1 ? 'is' : 'are'} past dispatch time` }]);
  }
  if (ndr.length > 0) {
    const left = soonestNdr?.due && soonestNdr.due.includes('left') ? soonestNdr.due.replace(' left to act', '') : null;
    const window = !left ? '' : ndr.length === 1 ? `, with ${left} left` : `, the first within ${left}`;
    clauses.push([{ text: plural(ndr.length, 'failed delivery', 'failed deliveries'), strong: true, tone: 'critical' }, { text: ` can still be rescued${window}` }]);
  }
  if (summary.byKind.cod_confirm > 0) {
    clauses.push([{ text: plural(summary.byKind.cod_confirm, 'risky COD order'), strong: true, tone: 'warning' }, { text: ` ${summary.byKind.cod_confirm === 1 ? 'needs' : 'need'} confirming before shipping` }]);
  }

  const second: BriefPart[][] = [];
  const lateCash = tasks.filter(task => task.kind === 'cod_late').reduce((sum, task) => sum + (task.amount || 0), 0);
  if (lateCash > 0) {
    second.push([{ text: formatCurrency(lateCash), strong: true, tone: 'warning' }, { text: ' of COD is late from couriers' }]);
  }
  if (summary.byKind.stock > 0) {
    second.push([{ text: plural(summary.byKind.stock, 'product'), strong: true }, { text: ` ${summary.byKind.stock === 1 ? 'is' : 'are'} running low` }]);
  }
  if (summary.byKind.return > 0) {
    second.push([{ text: plural(summary.byKind.return, 'return'), strong: true }, { text: ` ${summary.byKind.return === 1 ? 'is' : 'are'} waiting for a decision` }]);
  }
  if (summary.byKind.dispute > 0 && second.length < 2) {
    second.push([{ text: plural(summary.byKind.dispute, 'courier dispute'), strong: true }, { text: ` ${summary.byKind.dispute === 1 ? 'is' : 'are'} still open` }]);
  }

  const join = (list: BriefPart[][]) => {
    const out: BriefPart[] = [];
    list.forEach((clause, index) => {
      if (index > 0) out.push({ text: index === list.length - 1 ? (list.length > 2 ? ', and ' : ' and ') : ', ' });
      out.push(...clause);
    });
    return out;
  };

  // Two sentences, two facts each at most: the most urgent work first, then
  // money and stock. Anything beyond that is in the queue below.
  const ordered = [...clauses, ...second];
  const first = ordered.slice(0, 2);
  const rest = ordered.slice(2, 4);
  const sentence = (list: BriefPart[][]) => {
    const out = join(list);
    if (out.length) out[0] = { ...out[0], text: out[0].text.charAt(0).toUpperCase() + out[0].text.slice(1) };
    return out;
  };
  const one = sentence(first);
  if (one.length) parts.push(...one, { text: '.' });
  const two = sentence(rest);
  if (two.length) parts.push({ text: ' ' }, ...two, { text: '.' });
  const left = ordered.length - first.length - rest.length;
  if (left > 0) parts.push({ text: ` ${left} more below.` });
  return parts;
}

export function briefText(parts: BriefPart[]) {
  return parts.map(part => part.text).join('');
}
