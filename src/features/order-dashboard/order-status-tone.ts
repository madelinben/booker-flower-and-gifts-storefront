import type { OrderStatus } from '~/domain/order/order-status';

/** One colour block per status so the shop can read the board from across the room. */
export const ORDER_STATUS_TONE: Record<OrderStatus, string> = {
  PAID: 'bg-background text-foreground',
  PREPARING: 'bg-blush text-foreground',
  READY: 'bg-primary text-primary-foreground',
  OUT_FOR_DELIVERY: 'bg-foreground text-background',
  DELIVERED: 'bg-background text-primary',
  FAILED: 'bg-accent text-white',
  REFUNDED: 'bg-border text-foreground',
};
