import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import type { RouteStatus } from '~/demo/demo-seed';
import { readDemo, useDemoRevision } from '~/demo/demo-store';
import { assignOrder, autoAssign, dayBoard, office, planVanRoute, pointOf, setVanDriver } from '~/demo/fleet';
import { SLOT_LABEL } from '~/domain/delivery/delivery-rules';
import { VEHICLE_CLASS_LABEL } from '~/domain/route/driver-hours';
import { todayIso } from '~/features/format';
import { StatusPill } from '~/features/order-dashboard/StatusPill/StatusPill';
import { OsmMap, type MapMarker } from '~/features/route-planner/OsmMap/OsmMap';
import { BUTTON, FIELD, LABEL, NOTICE, PRIMARY } from '~/features/ui-classes';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { OrderLink, VanLink } from '~/components/RecordLink/RecordLink';
import { evaluateCheck } from '~/domain/route/vehicle-check';

const ROUTE_LABEL: Record<RouteStatus, string> = { planned: 'Route Planned', started: 'On The Road', finished: 'Finished' };

/** Demo driver home: put ready orders on vans, drivers on vans, then plan each van's route. */
export function DayBoard() {
  useDemoRevision();
  const navigate = useNavigate();
  const [date, setDate] = useState(todayIso());
  const [message, setMessage] = useState('');
  const s = readDemo();
  const board = dayBoard(date);
  const drivers = s.staff.filter((m) => m.role === 'driver' && m.active);
  const base = office(s);
  const vanNumber = new Map(board.vans.map((v, i) => [v.van.id, i + 1]));

  const markers: MapMarker[] = [
    { id: 'office', point: base, label: 'HQ', title: base.label, tone: 'place' },
    ...board.vans.flatMap((v) => v.orders.map((o): MapMarker => ({ id: `o${o.id}`, point: pointOf(s, o), label: `V${vanNumber.get(v.van.id)}`, title: `${o.recipientName}: ${v.van.name}`, tone: o.status === 'DELIVERED' ? 'done' : o.status === 'FAILED' ? 'failed' : 'stop' }))),
    ...board.unassigned.map((o): MapMarker => ({ id: `o${o.id}`, point: pointOf(s, o), label: '?', title: `${o.recipientName}: not on a van`, tone: 'break' })),
  ];

  async function plan(vanId: number) {
    const result = planVanRoute(vanId, date);
    if ('error' in result) setMessage(result.error);
    else await navigate({ to: '/driver/route/$id', params: { id: String(result.routeId) } });
  }

  return (
    <section className="mt-6 space-y-6">
      <PageHeader title="Vans For The Day">
        <label className={LABEL} htmlFor="board-date">Delivery Date
          <input id="board-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={FIELD} />
        </label>
      </PageHeader>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {board.notReady.length > 0 && <p className="text-sm">{board.notReady.length} more order(s) for this day are still being made. <Link to="/admin/orders" search={{ date }} className="underline">Mark them ready</Link> to put them on a van.</p>}

      <OsmMap markers={markers} paths={[]} height={320} label={`Map of ${markers.length - 1} orders for ${date} by van`} />
      <p className="text-xs">Pins show which van (V1, V2…) carries each order. “?” means not on a van yet. HQ is the main office.</p>

      <section aria-labelledby="unassigned-title" className="border-2 border-foreground p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="unassigned-title" className="text-xl uppercase">Not On A Van ({board.unassigned.length})</h2>
          <button type="button" className={PRIMARY} disabled={!board.unassigned.length} onClick={() => setMessage(`${autoAssign(date)} order(s) shared between vans by neighbourhood.`)}>Auto-assign By Area</button>
        </div>
        {board.unassigned.length === 0 ? <p className="mt-2 text-sm">Every ready order is on a van.</p> : (
          <ul className="mt-3 divide-y-2 divide-foreground">
            {board.unassigned.map((o) => (
              <li key={o.id} className="flex flex-wrap items-end justify-between gap-2 py-2 text-sm">
                <span className="min-w-0"><OrderLink id={o.id}><strong>{o.recipientName}</strong></OrderLink> · {o.postcode} · {SLOT_LABEL[o.slot]}</span>
                <label className="text-xs font-bold uppercase" htmlFor={`assign-${o.id}`}>Put On Van
                  <select id={`assign-${o.id}`} className={FIELD} value="" onChange={(e) => setMessage(assignOrder(o.id, Number(e.target.value)) ?? '')}>
                    <option value="" disabled>Choose a van…</option>
                    {board.vans.map((v) => <option key={v.van.id} value={v.van.id}>{v.van.name} ({v.orders.length}/{v.van.capacity})</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {board.vans.map(({ van, orders, route }) => {
          const full = orders.length > van.capacity;
          const locked = route?.status === 'started' || route?.status === 'finished';
          return (
            <section key={van.id} aria-labelledby={`van-${van.id}`} className="flex flex-col border-2 border-foreground">
              <header className="border-b-2 border-foreground bg-primary p-3 text-primary-foreground">
                <h2 id={`van-${van.id}`} className="text-xl uppercase">V{vanNumber.get(van.id)} · <VanLink id={van.id}>{van.name}</VanLink></h2>
                <p className="text-xs"><span translate="no">{van.registration}</span> · {VEHICLE_CLASS_LABEL[van.vehicleClass]}</p>
              </header>
              <div className="flex-1 space-y-3 p-3 text-sm">
                <label className="block text-xs font-bold uppercase" htmlFor={`driver-${van.id}`}>Driver
                  <select id={`driver-${van.id}`} className={FIELD} disabled={route?.status === 'started'} value={van.driverEmail ?? ''} onChange={(e) => setMessage(setVanDriver(van.id, e.target.value || null, date) ?? '')}>
                    <option value="">No driver yet</option>
                    {drivers.map((d) => <option key={d.email} value={d.email}>{d.email}</option>)}
                  </select>
                </label>
                {!van.driverEmail && <p className="font-bold text-accent">Needs a driver before it can set off.</p>}
                <p className={full ? 'font-bold text-accent' : ''}>{orders.length} of {van.capacity} stops{full ? ': over capacity' : ''}</p>
                <ul className="divide-y-2 divide-foreground border-y-2 border-foreground">
                  {orders.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                      <span className="min-w-0 break-words"><OrderLink id={o.id}>{o.recipientName}</OrderLink> · {o.postcode}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        <StatusPill status={o.status} />
                        {!locked && <button type="button" className="min-h-10 px-2 text-xs underline" onClick={() => setMessage(assignOrder(o.id, null) ?? '')}>Unassign<span className="sr-only"> {o.recipientName}</span></button>}
                      </span>
                    </li>
                  ))}
                  {orders.length === 0 && <li className="py-2">No orders yet. Assign some above.</li>}
                </ul>
              </div>
              <footer className="flex flex-wrap gap-2 border-t-2 border-foreground p-3">
                {route && <span className="border-2 border-foreground bg-blush px-2 py-1 text-xs font-bold uppercase">{ROUTE_LABEL[route.status]}</span>}
                {route && route.status === 'planned' && <CheckBadge state={evaluateCheck(van.vehicleClass, route.vehicleCheck).state} />}
                {route && <Link to="/driver/route/$id" params={{ id: String(route.id) }} className={PRIMARY}>Open Route</Link>}
                {!locked && <button type="button" className={route ? BUTTON : PRIMARY} disabled={!orders.length} onClick={() => void plan(van.id)}>{route ? 'Re-plan From Scratch' : 'Plan Route'}</button>}
                {!orders.length && !route && <span className="text-xs">Assign orders to plan a route.</span>}
              </footer>
            </section>
          );
        })}
      </div>
      <p className="text-sm">Vans, drivers and saved places are managed in <Link to="/admin/fleet" className="underline">Fleet</Link>.</p>
    </section>
  );
}

const CHECK_BADGE = {
  missing: ['bg-blush', 'Check needed'],
  incomplete: ['bg-blush', 'Check unfinished'],
  defects: ['bg-accent text-white', 'Defect: cannot leave'],
  passed: ['bg-primary text-primary-foreground', 'Check passed'],
} as const;

/** Vehicle walkaround status for a planned route, so the board shows which vans can set off. */
function CheckBadge({ state }: { state: keyof typeof CHECK_BADGE }) {
  const [tone, label] = CHECK_BADGE[state];
  return <span className={`border-2 border-foreground px-2 py-1 text-xs font-bold uppercase ${tone}`}>{label}</span>;
}
