import { RouteLink, VanLink } from '~/components/RecordLink/RecordLink';
import { readDemo, useDemoRevision } from '~/demo/demo-store';
import { routeOfOrder, vanOfOrder } from '~/demo/fleet';

/** Demo: which van carries an order and on which route, linked. */
export function OrderOnVan({ orderId }: { orderId: number }) {
  useDemoRevision();
  const s = readDemo();
  const vanId = vanOfOrder(s, orderId);
  const van = s.vans.find((v) => v.id === vanId);
  const route = routeOfOrder(s, orderId);
  if (!van) return <>Not on a van yet</>;
  return <><VanLink id={van.id}>{van.name}</VanLink>{route && <> · <RouteLink id={route.id}>Route {route.id}</RouteLink></>}</>;
}
