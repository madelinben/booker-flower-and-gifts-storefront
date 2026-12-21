import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useDemoRevision } from '~/demo/demo-store';
import { routePlan, updateRouteSettings } from '~/demo/fleet';
import { HoursPanel } from '~/features/route-planner/HoursPanel/HoursPanel';
import { PlanList } from '~/features/route-planner/PlanList/PlanList';
import { RouteHeader } from '~/features/route-planner/RouteHeader/RouteHeader';
import { RouteMap } from '~/features/route-planner/RouteMap/RouteMap';
import { RouteMessages, useRouteMessages } from '~/features/route-planner/RouteMessages/RouteMessages';
import { RouteSettings } from '~/features/route-planner/RouteSettings/RouteSettings';
import { RouteSummary } from '~/features/route-planner/RouteSummary/RouteSummary';
import { StartPanel } from '~/features/route-planner/StartPanel/StartPanel';
import { VehicleCheckPanel } from '~/features/route-planner/VehicleCheckPanel/VehicleCheckPanel';

/** Everything on one page, for planners at a desk. Drivers get the step-by-step RouteWizard by default. */
export function RoutePlanner({ routeId }: { routeId: number }) {
  useDemoRevision();
  const plan = routePlan(routeId);
  const [selected, setSelected] = useState<number | null>(null);
  const messages = useRouteMessages();
  if (!plan) return <p className="mt-6">This route no longer exists. <Link to="/driver" className="underline">Back To The Day Board</Link></p>;
  const { route, van } = plan;

  return (
    <section className="mt-6 space-y-6">
      <RouteHeader plan={plan} view="planner" />
      <RouteMessages error={messages.error} notice={messages.notice} />
      {plan.estimatedStops > 0 && <p className="border-2 border-foreground bg-blush px-4 py-2 text-sm">{plan.estimatedStops} address(es) are placed by postcode district until they are geocoded, so their pins and times are approximate.</p>}
      <RouteSettings plan={plan} onChange={(v) => messages.run(updateRouteSettings(route.id, v))} />
      <RouteMap plan={plan} selected={selected} onSelect={setSelected} />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <PlanList plan={plan} run={messages.run} selected={selected} onSelect={setSelected} tools={{ replan: true, breaks: true }} editBreaks />
        </div>
        <aside className="min-w-0 space-y-4 lg:col-span-2" aria-label="Route summary">
          <RouteSummary plan={plan} />
          <HoursPanel checks={plan.checks} />
          <VehicleCheckPanel key={`${route.id}-${route.vehicleCheck?.completedAt ?? 'none'}`} route={route} van={van} run={messages.run} />
          <StartPanel plan={plan} run={messages.run} />
        </aside>
      </div>
    </section>
  );
}
