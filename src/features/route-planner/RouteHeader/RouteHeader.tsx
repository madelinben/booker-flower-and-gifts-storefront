import { Link } from '@tanstack/react-router';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { PlaceLink, StaffLink, VanLink } from '~/components/RecordLink/RecordLink';
import type { PlanView } from '~/demo/fleet';
import { VEHICLE_CLASS_LABEL } from '~/domain/route/driver-hours';
import { ROUTE_STATUS_LABEL } from '~/features/route-planner/route-labels';

/** Title, linked van/driver/start, and the switch between step-by-step and all-on-one-page. */
export function RouteHeader({ plan, view }: { plan: PlanView; view: 'steps' | 'planner' }) {
  const { route, van } = plan;
  return (
    <>
      <PageHeader title={<>{van.name} · {route.routeDate}</>} back={{ to: '/driver', label: 'Day Board' }}>
        <p className="border-2 border-foreground bg-blush px-3 py-1 text-sm font-bold uppercase">{ROUTE_STATUS_LABEL[route.status]}</p>
      </PageHeader>
      <p className="text-sm break-words">
        Route {route.id} · <VanLink id={van.id}>{van.name}</VanLink> · <span translate="no">{van.registration}</span> · {VEHICLE_CLASS_LABEL[van.vehicleClass]} · Driver: {van.driverEmail ? <StaffLink email={van.driverEmail} /> : 'none assigned'} · From <PlaceLink id={plan.start.id}>{plan.start.label}</PlaceLink>
      </p>
      <p className="text-sm">
        {view === 'steps'
          ? <Link to="/driver/route/$id" params={{ id: String(route.id) }} search={{ view: 'planner' }} className="inline-flex min-h-10 items-center font-bold underline underline-offset-4">See Everything On One Page</Link>
          : <Link to="/driver/route/$id" params={{ id: String(route.id) }} search={{}} className="inline-flex min-h-10 items-center font-bold underline underline-offset-4">Go Step By Step</Link>}
      </p>
    </>
  );
}
