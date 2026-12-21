import type { DeliverySlot } from '~/domain/delivery/delivery-rules';
import { ORDER_STATUSES, type OrderStatus } from '~/domain/order/order-status';

export interface DashboardOrder { status: OrderStatus; deliveryDate: string; slot: DeliverySlot; totalPence: number }
export interface DaySummary {
  date: string;
  orders: number;
  /** Excludes refunded orders. */
  revenuePence: number;
  counts: Record<OrderStatus, number>;
  morning: number;
  sameDay: number;
}

/** One delivery day at a glance: how many orders sit in each status, and what they are worth. */
export function summariseDay(orders: DashboardOrder[], date: string): DaySummary {
  const day = orders.filter((o) => o.deliveryDate === date);
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const o of day) counts[o.status]++;
  return {
    date,
    orders: day.length,
    revenuePence: day.filter((o) => o.status !== 'REFUNDED').reduce((sum, o) => sum + o.totalPence, 0),
    counts,
    morning: day.filter((o) => o.slot === 'morning' && o.status !== 'REFUNDED').length,
    sameDay: day.filter((o) => o.slot === 'same_day' && o.status !== 'REFUNDED').length,
  };
}
