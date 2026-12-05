// Heuristic RTO (return-to-origin) risk for orders that haven't shipped yet.
// Mirrors the signals courier aggregators weigh: COD exposure, ticket size,
// address quality, channel behaviour, and what we already know about the buyer.

export interface RtoRiskInput {
  payment_type?: string | null;
  total?: number | string | null;
  shipping_address?: string | null;
  channel?: string | null;
  fulfillment_type?: string | null;
  /** Set once the buyer has confirmed a cash-on-delivery order. */
  cod_confirmed_at?: string | null;
}

/** What the store already knows about this buyer from earlier orders. */
export interface BuyerHistory {
  delivered: number;
  failed: number;
}

export interface RtoRisk {
  score: number;
  level: 'low' | 'medium' | 'high';
  reasons: string[];
}

export function rtoRisk(order: RtoRiskInput, history?: BuyerHistory): RtoRisk {
  // Pickup / counter sales can't RTO.
  if (order.fulfillment_type === 'pickup' || order.channel === 'in_store' || order.channel === 'walk_in') {
    return { score: 0, level: 'low', reasons: [] };
  }

  let score = 0;
  const reasons: string[] = [];

  if (order.payment_type === 'cod') {
    score += 40;
    reasons.push('COD payment — no upfront commitment');
  }
  if (Number(order.total || 0) >= 5000) {
    score += 20;
    reasons.push('High ticket value');
  }
  const address = (order.shipping_address || '').trim();
  if (address.length < 20) {
    score += 25;
    reasons.push(address ? 'Short / possibly incomplete address' : 'No shipping address on file');
  }
  if (order.channel === 'instagram' || order.channel === 'ondc') {
    score += 15;
    reasons.push('Impulse-prone channel');
  }

  if (history) {
    if (history.failed > 0) {
      score += Math.min(30, history.failed * 15);
      reasons.push(history.failed === 1 ? 'One earlier delivery to this buyer failed' : `${history.failed} earlier deliveries to this buyer failed`);
    }
    if (history.delivered >= 2 && history.failed === 0) {
      score -= 25;
      reasons.push(`Repeat buyer — ${history.delivered} orders delivered`);
    } else if (history.delivered === 0 && history.failed === 0 && order.payment_type === 'cod') {
      score += 10;
      reasons.push('First order from this buyer');
    }
  }

  if (order.payment_type === 'cod' && order.cod_confirmed_at) {
    score -= 30;
    reasons.push('Buyer confirmed the order');
  }

  score = Math.max(0, Math.min(100, score));
  const level = score >= 60 ? 'high' : score >= 35 ? 'medium' : 'low';
  return { score, level, reasons };
}

/** Delivered and failed counts per customer, from every order except the one being scored. */
export function buyerHistories(orders: { id: string; customer_id?: string | null; fulfillment_status?: string | null }[]) {
  const map = new Map<string, { delivered: Set<string>; failed: Set<string> }>();
  for (const order of orders) {
    if (!order.customer_id) continue;
    const entry = map.get(order.customer_id) || { delivered: new Set<string>(), failed: new Set<string>() };
    if (['delivered', 'fulfilled'].includes(order.fulfillment_status || '')) entry.delivered.add(order.id);
    if (['failed_delivery', 'rto', 'rto_initiated', 'returned'].includes(order.fulfillment_status || '')) entry.failed.add(order.id);
    map.set(order.customer_id, entry);
  }
  return (order: { id: string; customer_id?: string | null }): BuyerHistory => {
    const entry = order.customer_id ? map.get(order.customer_id) : undefined;
    if (!entry) return { delivered: 0, failed: 0 };
    return {
      delivered: entry.delivered.size - (entry.delivered.has(order.id) ? 1 : 0),
      failed: entry.failed.size - (entry.failed.has(order.id) ? 1 : 0),
    };
  };
}
