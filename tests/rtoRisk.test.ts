import { describe, expect, it } from 'bun:test';
import { buyerHistories, rtoRisk, type RtoRiskInput } from '../src/lib/rtoRisk';

const base: RtoRiskInput = { payment_type: 'prepaid', total: 1500, shipping_address: 'Flat 4, Hauz Khas Village, New Delhi 110016', channel: 'website', fulfillment_type: 'self_ship' };

describe('return risk', () => {
  it('is zero for pickup and counter sales, whatever else is true', () => {
    for (const order of [{ fulfillment_type: 'pickup' }, { channel: 'in_store' }, { channel: 'walk_in' }]) {
      expect(rtoRisk({ ...base, payment_type: 'cod', total: 9000, shipping_address: '', ...order }, { delivered: 0, failed: 3 })).toEqual({ score: 0, level: 'low', reasons: [] });
    }
  });

  it('is low for a prepaid order to a full address', () => {
    expect(rtoRisk(base)).toEqual({ score: 0, level: 'low', reasons: [] });
  });

  it('adds COD, ticket size, address quality and channel', () => {
    expect(rtoRisk({ ...base, payment_type: 'cod' })).toMatchObject({ score: 40, level: 'medium' });
    expect(rtoRisk({ ...base, payment_type: 'cod', total: 5000 })).toMatchObject({ score: 60, level: 'high' });
    expect(rtoRisk({ ...base, shipping_address: 'Saket, Delhi' })).toMatchObject({ score: 25, level: 'low', reasons: ['Short / possibly incomplete address'] });
    expect(rtoRisk({ ...base, shipping_address: '  ' }).reasons).toEqual(['No shipping address on file']);
    expect(rtoRisk({ ...base, channel: 'instagram' })).toMatchObject({ score: 15 });
    expect(rtoRisk({ ...base, payment_type: 'cod', total: 6180, channel: 'ondc', shipping_address: 'Delhi' })).toMatchObject({ score: 100, level: 'high' });
  });

  it('raises the score for a buyer whose earlier deliveries failed', () => {
    const cod = { ...base, payment_type: 'cod' };
    expect(rtoRisk(cod, { delivered: 0, failed: 1 })).toMatchObject({ score: 55, level: 'medium' });
    expect(rtoRisk(cod, { delivered: 0, failed: 2 })).toMatchObject({ score: 70, level: 'high' });
    // capped, however many failed
    expect(rtoRisk(cod, { delivered: 0, failed: 9 }).score).toBe(70);
    expect(rtoRisk(cod, { delivered: 4, failed: 1 }).reasons).toContain('One earlier delivery to this buyer failed');
  });

  it('lowers the score for a repeat buyer and nudges it up for a first COD order', () => {
    const cod = { ...base, payment_type: 'cod', total: 5000 };
    expect(rtoRisk(cod, { delivered: 3, failed: 0 })).toMatchObject({ score: 35, level: 'medium' });
    expect(rtoRisk(cod, { delivered: 3, failed: 0 }).reasons).toContain('Repeat buyer — 3 orders delivered');
    expect(rtoRisk(cod, { delivered: 0, failed: 0 })).toMatchObject({ score: 70, level: 'high' });
    expect(rtoRisk(cod, { delivered: 0, failed: 0 }).reasons).toContain('First order from this buyer');
    // a first prepaid order carries no penalty
    expect(rtoRisk(base, { delivered: 0, failed: 0 }).score).toBe(0);
    // one delivered order is neither a repeat buyer nor a first order
    expect(rtoRisk(cod, { delivered: 1, failed: 0 }).score).toBe(60);
  });

  it('drops once the buyer has confirmed a COD order', () => {
    const cod = { ...base, payment_type: 'cod', total: 5000 };
    const before = rtoRisk(cod);
    const after = rtoRisk({ ...cod, cod_confirmed_at: '2026-12-05T06:00:00.000Z' });
    expect(before).toMatchObject({ score: 60, level: 'high' });
    expect(after).toMatchObject({ score: 30, level: 'low' });
    expect(after.reasons).toContain('Buyer confirmed the order');
    // confirmation means nothing on a prepaid order
    expect(rtoRisk({ ...base, cod_confirmed_at: '2026-12-05T06:00:00.000Z' }).score).toBe(0);
  });

  it('keeps the score between 0 and 100', () => {
    expect(rtoRisk({ ...base, cod_confirmed_at: 'x', payment_type: 'cod' }, { delivered: 5, failed: 0 }).score).toBe(0);
    expect(rtoRisk({ ...base, payment_type: 'cod', total: 9000, channel: 'instagram', shipping_address: '' }, { delivered: 0, failed: 4 }).score).toBe(100);
  });
});

describe('buyer history', () => {
  const orders = [
    { id: 'a', customer_id: 'c1', fulfillment_status: 'delivered' },
    { id: 'b', customer_id: 'c1', fulfillment_status: 'fulfilled' },
    { id: 'c', customer_id: 'c1', fulfillment_status: 'failed_delivery' },
    { id: 'd', customer_id: 'c1', fulfillment_status: 'new' },
    { id: 'e', customer_id: 'c2', fulfillment_status: 'rto' },
    { id: 'f', customer_id: null, fulfillment_status: 'delivered' },
  ];
  const historyOf = buyerHistories(orders);

  it('counts delivered and failed orders per customer', () => {
    expect(historyOf({ id: 'd', customer_id: 'c1' })).toEqual({ delivered: 2, failed: 1 });
    expect(historyOf({ id: 'new', customer_id: 'c2' })).toEqual({ delivered: 0, failed: 1 });
  });

  it('leaves the order being scored out of its own history', () => {
    expect(historyOf({ id: 'a', customer_id: 'c1' })).toEqual({ delivered: 1, failed: 1 });
    expect(historyOf({ id: 'c', customer_id: 'c1' })).toEqual({ delivered: 2, failed: 0 });
    expect(historyOf({ id: 'e', customer_id: 'c2' })).toEqual({ delivered: 0, failed: 0 });
  });

  it('is empty for unknown buyers and walk-ins', () => {
    expect(historyOf({ id: 'x', customer_id: 'nobody' })).toEqual({ delivered: 0, failed: 0 });
    expect(historyOf({ id: 'f', customer_id: null })).toEqual({ delivered: 0, failed: 0 });
  });
});
