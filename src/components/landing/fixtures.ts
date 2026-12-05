// A small, fixed store used to render the real product on the landing page.
// The tasks and the brief come out of the same engine the Hub uses.

import { dailyBrief } from '@/lib/dailyBrief';
import { buildWorkQueue, type WorkspaceSnapshot } from '@/lib/workQueue';
import type { AgeBucket } from '@/lib/cash';

const NOW = new Date('2026-12-05T11:30:00+05:30');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const ahead = (ms: number) => new Date(NOW.getTime() + ms).toISOString();
const buyer = (name: string) => ({ name, phone: null });
const base = { status: 'pending', is_voided: false, fulfillment_type: 'self_ship', shipped_at: null, order_items: [] };

const snapshot: WorkspaceSnapshot = {
  orders: [
    { ...base, id: 'o1', order_number: 'SC-1193', total: 8280, fulfillment_status: 'packed', payment_type: 'prepaid', created_at: ago(2 * DAY), sla_deadline: ago(14 * HOUR), channel: 'website', customer_id: 'c1', shipping_address: 'GK II, New Delhi 110048', cod_confirmed_at: null, customer: buyer('Nisha Iyer') },
    { ...base, id: 'o2', order_number: 'SC-1223', total: 9870, fulfillment_status: 'new', payment_type: 'cod', created_at: ago(5 * HOUR), sla_deadline: ahead(43 * HOUR), channel: 'instagram', customer_id: 'c2', shipping_address: 'Koramangala 5th Block, Bengaluru 560095', cod_confirmed_at: null, customer: buyer('Meera Joshi') },
    { ...base, id: 'o3', order_number: 'SC-1222', total: 4480, fulfillment_status: 'failed_delivery', payment_type: 'cod', created_at: ago(3 * DAY), sla_deadline: ago(DAY), channel: 'website', customer_id: 'c3', shipping_address: 'Dwarka Sector 12, New Delhi 110078', cod_confirmed_at: ago(3 * DAY), customer: buyer('Aditya Nair') },
    { ...base, id: 'o4', order_number: 'SC-1218', total: 8470, fulfillment_status: 'accepted', payment_type: 'prepaid', created_at: ago(26 * HOUR), sla_deadline: ahead(5 * HOUR), channel: 'amazon', customer_id: 'c4', shipping_address: 'Juhu Tara Road, Mumbai 400049', cod_confirmed_at: null, customer: buyer('Priya Desai') },
    { ...base, id: 'o5', order_number: 'SC-1220', total: 2190, fulfillment_status: 'accepted', payment_type: 'prepaid', created_at: ago(8 * HOUR), sla_deadline: ahead(40 * HOUR), channel: 'website', customer_id: 'c5', shipping_address: 'Powai, Mumbai 400076', cod_confirmed_at: null, customer: buyer('Rohan Kapoor') },
  ],
  stock: [
    { id: 's1', product_id: 'p1', quantity: 4, min_stock_level: 7, product: { name: 'Everyday Court Sneaker' } },
  ],
  ndr: [
    { id: 'n1', order_id: 'o3', reason: 'Customer unavailable at address', attempts: 1, status: 'action_required', created_at: ago(13 * HOUR) },
  ],
  returns: [],
  cod: [
    { id: 'k1', courier: 'Northline', expected_amount: 6190, collected_amount: 0, status: 'pending', delivered_at: ago(16 * DAY) },
    { id: 'k2', courier: 'Northline', expected_amount: 7191, collected_amount: 0, status: 'pending', delivered_at: ago(11 * DAY) },
    { id: 'k3', courier: 'Swiftbee', expected_amount: 3752, collected_amount: 0, status: 'pending', delivered_at: ago(9 * DAY) },
    { id: 'k4', courier: 'Metro Express', expected_amount: 25061, collected_amount: 0, status: 'pending', delivered_at: ago(3 * DAY) },
  ],
  disputes: [],
};

export const sampleTasks = buildWorkQueue(snapshot, NOW);
export const sampleBrief = dailyBrief(sampleTasks);
export const sampleCash: { outstanding: number; buckets: Record<AgeBucket, number> } = {
  outstanding: 42194,
  buckets: { current: 25061, late: 10943, overdue: 6190 },
};
export const sampleDate = 'Saturday, 5 December';
export const sampleStore = 'SeeCen Delhi';
