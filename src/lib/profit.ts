// What one order actually earns once the product, the channel and the courier
// are paid. The Finance profit view and the order page share this maths, so a
// single order's numbers always add up to the store's totals.

/** Share of the order value each channel keeps. Mirrors the seeded settlement economics. */
export const CHANNEL_FEE_RATES: Record<string, number> = {
  website: 0.02, amazon: 0.08, instagram: 0.08,
};

/** Flat courier cost for every parcel the store ships itself. */
export const SHIPPING_COST_PER_PARCEL = 65;

/** Used when a product has no cost price on file, so margins stay plausible instead of showing 100%. */
export const FALLBACK_COST_RATIO = 0.6;

export interface ProfitOrder {
  total: number | string | null;
  channel?: string | null;
  fulfillment_type?: string | null;
  order_items?: { product_id?: string | null; quantity: number | string | null; unit_price: number | string | null }[] | null;
}

export interface OrderProfit {
  revenue: number;
  productCost: number;
  channelFees: number;
  shipping: number;
  net: number;
  /** Net as a percentage of revenue; 0 when there is no revenue. */
  margin: number;
  /** True when at least one line used the fallback cost ratio. */
  costEstimated: boolean;
}

const num = (value: number | string | null | undefined) => {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n : 0;
};

/** Cost of one unit: the product's cost price, or 60% of the selling price when none is recorded. */
export function unitCost(costPrice: number | string | null | undefined, unitPrice: number | string | null | undefined): number {
  const cost = Number(costPrice);
  return Number.isFinite(cost) && cost > 0 ? cost : Math.round(num(unitPrice) * FALLBACK_COST_RATIO);
}

export function channelFee(order: Pick<ProfitOrder, 'total' | 'channel'>): number {
  return Math.round(num(order.total) * (CHANNEL_FEE_RATES[order.channel || ''] || 0));
}

export function shippingCost(order: Pick<ProfitOrder, 'fulfillment_type'>): number {
  return order.fulfillment_type === 'self_ship' ? SHIPPING_COST_PER_PARCEL : 0;
}

/**
 * Profit on a single order. `costPriceOf` returns the recorded cost price for
 * a product id (or nothing when unknown).
 */
export function orderProfit(order: ProfitOrder, costPriceOf: (productId: string) => number | string | null | undefined = () => undefined): OrderProfit {
  const revenue = num(order.total);
  let productCost = 0;
  let costEstimated = false;
  for (const item of order.order_items || []) {
    const recorded = Number(item.product_id ? costPriceOf(item.product_id) : undefined);
    if (!(Number.isFinite(recorded) && recorded > 0)) costEstimated = true;
    productCost += unitCost(recorded, item.unit_price) * num(item.quantity);
  }
  const channelFees = channelFee(order);
  const shipping = shippingCost(order);
  const net = revenue - productCost - channelFees - shipping;
  return { revenue, productCost, channelFees, shipping, net, margin: revenue > 0 ? (net / revenue) * 100 : 0, costEstimated };
}
