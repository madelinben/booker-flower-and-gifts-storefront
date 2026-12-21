import { describe, expect, it } from 'vitest';
import { buildDemoSeed, demoLocate, demoSampleCsv } from '~/demo/demo-seed';
import { isDeliverablePostcode } from '~/domain/delivery/delivery-rules';
import { parseOrdersCsv } from '~/domain/order/csv-orders';
import { summariseDay } from '~/domain/order/order-dashboard';
import { replanLayout } from '~/domain/route/replan-route';

describe('demo test data', () => {
  const seed = buildDemoSeed('2026-12-21');
  it('is clearly fake: reserved .test emails, TEST refs, fictional phone range', () => {
    for (const o of seed.orders) {
      expect(o.customerEmail.endsWith('.test')).toBe(true);
      expect(o.externalRef.startsWith('TEST-')).toBe(true);
      expect(o.recipientPhone.startsWith('0151 496 0')).toBe(true);
      expect(isDeliverablePostcode(o.postcode), o.postcode).toBe(true);
    }
  });
  it('has ready orders for today so the driver portal has something to load', () => {
    expect(seed.orders.filter((o) => o.deliveryDate === '2026-12-21' && o.status === 'READY').length).toBeGreaterThan(2);
  });
  it('ships a sample CSV the importer accepts', () => {
    expect(parseOrdersCsv(demoSampleCsv('2026-12-21')).errors).toEqual([]);
  });
  it('places addresses by district and stays stable', () => {
    expect(demoLocate(18, 'TEST-1')).toEqual(demoLocate(18, 'TEST-1'));
    expect(demoLocate(99, 'x')).toBeNull();
  });
});

describe('day summary', () => {
  it('counts statuses for one date and leaves refunds out of revenue', () => {
    const s = summariseDay([
      { status: 'PAID', deliveryDate: 'd', slot: 'morning', totalPence: 100 },
      { status: 'REFUNDED', deliveryDate: 'd', slot: 'standard', totalPence: 500 },
      { status: 'READY', deliveryDate: 'other', slot: 'standard', totalPence: 900 },
    ], 'd');
    expect(s.orders).toBe(2);
    expect(s.revenuePence).toBe(100);
    expect(s.counts.PAID).toBe(1);
    expect(s.morning).toBe(1);
  });
});

describe('replan', () => {
  it('keeps completed stops first and splits pending stops into sections', () => {
    const p = (id: number, status: 'PENDING' | 'DELIVERED', lng: number) => ({ id, status, lat: 53.4, lng });
    const items = replanLayout({ lat: 53.4, lng: -3 }, { lat: 53.4, lng: -3 }, [p(1, 'DELIVERED', -2.9), p(2, 'PENDING', -2.8), p(3, 'PENDING', -2.7)], 2);
    expect(items[0]).toEqual({ type: 'stop', id: 1 });
    expect(items.filter((i) => i.type === 'break')).toHaveLength(1);
  });
});
