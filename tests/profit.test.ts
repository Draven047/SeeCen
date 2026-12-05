import { describe, expect, it } from 'bun:test';
import { SHIPPING_COST_PER_PARCEL, channelFee, orderProfit, shippingCost, unitCost } from '../src/lib/profit';

describe('order profit', () => {
  const costs: Record<string, number> = { p1: 1800, p2: 700 };
  const costOf = (id: string) => costs[id];

  it('subtracts product cost, the channel fee and shipping from revenue', () => {
    const result = orderProfit({
      total: 6180, channel: 'instagram', fulfillment_type: 'self_ship',
      order_items: [{ product_id: 'p1', quantity: 1, unit_price: 3190 }, { product_id: 'p2', quantity: 2, unit_price: 1290 }],
    }, costOf);
    expect(result.revenue).toBe(6180);
    expect(result.productCost).toBe(1800 + 2 * 700);
    expect(result.channelFees).toBe(Math.round(6180 * 0.08));
    expect(result.shipping).toBe(SHIPPING_COST_PER_PARCEL);
    expect(result.net).toBe(6180 - 3200 - 494 - 65);
    expect(result.margin).toBeCloseTo((2421 / 6180) * 100, 6);
    expect(result.costEstimated).toBe(false);
  });

  it('charges no fee on channels without a rate and no shipping on pickup orders', () => {
    const result = orderProfit({ total: 2000, channel: 'in_store', fulfillment_type: 'pickup', order_items: [{ product_id: 'p2', quantity: 1, unit_price: 2000 }] }, costOf);
    expect(result).toMatchObject({ channelFees: 0, shipping: 0, productCost: 700, net: 1300, margin: 65 });
    expect(channelFee({ total: 1000, channel: 'website' })).toBe(20);
    expect(channelFee({ total: 1000, channel: 'amazon' })).toBe(80);
    expect(channelFee({ total: 1000, channel: null })).toBe(0);
    expect(shippingCost({ fulfillment_type: 'self_ship' })).toBe(65);
    expect(shippingCost({ fulfillment_type: 'marketplace_logistics' })).toBe(0);
  });

  it('estimates cost at 60% of the selling price when none is recorded, and says so', () => {
    const result = orderProfit({ total: 1000, channel: 'website', fulfillment_type: 'self_ship', order_items: [{ product_id: 'unknown', quantity: 2, unit_price: 500 }] }, costOf);
    expect(result.productCost).toBe(600);
    expect(result.costEstimated).toBe(true);
    expect(unitCost(undefined, 500)).toBe(300);
    expect(unitCost(0, 500)).toBe(300);
    expect(unitCost('abc', 333)).toBe(200);
    expect(unitCost(420, 500)).toBe(420);
  });

  it('can go negative, and has no margin without revenue', () => {
    const loss = orderProfit({ total: 500, channel: 'amazon', fulfillment_type: 'self_ship', order_items: [{ product_id: 'p1', quantity: 1, unit_price: 500 }] }, costOf);
    expect(loss.net).toBe(500 - 1800 - 40 - 65);
    expect(loss.margin).toBeLessThan(0);
    expect(orderProfit({ total: 0, channel: 'website', fulfillment_type: 'pickup', order_items: [] })).toEqual({ revenue: 0, productCost: 0, channelFees: 0, shipping: 0, net: 0, margin: 0, costEstimated: false });
    expect(orderProfit({ total: null }).net).toBe(0);
  });
});
