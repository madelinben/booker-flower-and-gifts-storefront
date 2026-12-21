import { RouteLink, VanLink } from '~/components/RecordLink/RecordLink';
import { readDemo, useDemoRevision } from '~/demo/demo-store';

/** Demo: the van a driver is on and that van's routes, linked. */
export function DriverVan({ email }: { email: string }) {
  useDemoRevision();
  const s = readDemo();
  const van = s.vans.find((v) => v.driverEmail === email);
  if (!van) return <>Not on a van. Put them on one from the day board.</>;
  const routes = s.routes.filter((r) => r.vanId === van.id).sort((a, b) => b.routeDate.localeCompare(a.routeDate));
  return (
    <>
      <VanLink id={van.id}>{van.name}</VanLink>
      {routes.map((r) => <span key={r.id}> · <RouteLink id={r.id}>Route {r.id} ({r.routeDate})</RouteLink></span>)}
    </>
  );
}
