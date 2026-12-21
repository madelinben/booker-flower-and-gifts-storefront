import { ORDER_STATUS_LABEL, type OrderStatus } from '~/domain/order/order-status';
import { ORDER_STATUS_TONE } from '~/features/order-dashboard/order-status-tone';

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`inline-block border-2 border-foreground px-2 py-0.5 text-xs font-bold tracking-wide uppercase ${ORDER_STATUS_TONE[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
}
