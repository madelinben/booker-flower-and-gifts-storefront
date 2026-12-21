import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { OrderLink, PlaceLink, StaffLink, VanLink } from '~/components/RecordLink/RecordLink';
import type { RouteStatus } from '~/demo/demo-seed';
import { readDemo, useDemoRevision } from '~/demo/demo-store';
import { addBreak, completeStop, deleteRoute, moveItem, optimiseRoute, removeItem, reorderItems, routePlan, startRoute, updateBreak, updateRouteSettings, type PlanView } from '~/demo/fleet';
import { BREAK_KINDS, clockLabel, durationLabel, type BreakKind, type PlanItem, type TimelineEntry } from '~/domain/route/day-plan';
import { blockingChecks, VEHICLE_CLASS_LABEL } from '~/domain/route/driver-hours';
import { HoursPanel } from '~/features/route-planner/HoursPanel/HoursPanel';
import { StopLinks, SubRouteLinks } from '~/features/route-planner/MapAppLinks/MapAppLinks';
import { OsmMap, type MapMarker, type MapPath } from '~/features/route-planner/OsmMap/OsmMap';
import { VehicleCheckPanel } from '~/features/route-planner/VehicleCheckPanel/VehicleCheckPanel';
import { BUTTON, DANGER, FIELD, NOTICE, PRIMARY } from '~/features/ui-classes';

const BREAK_LABEL: Record<BreakKind, string> = { lunch: 'Lunch', rest: 'Rest' };
const STATUS_LABEL: Record<RouteStatus, string> = { planned: 'Planned', started: 'On The Road', finished: 'Finished' };
const KM = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const timeInput = (m: number) => clockLabel(m);
const fromTime = (v: string) => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };

/** Demo route planner: one van's day as sub-routes split by breaks, on an OpenStreetMap map. */
export function RoutePlanner({ routeId }: { routeId: number }) {
  useDemoRevision();
  const plan = routePlan(routeId);
  const [selected, setSelected] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  if (!plan) return <p className="mt-6">This route no longer exists. <Link to="/driver" className="underline">Back To The Day Board</Link></p>;

  const { route, van, timeline } = plan;
  const s = readDemo();
  const run = (message: string | null) => { setError(message ?? ''); setNotice(''); };
  const editable = route.status !== 'finished';
  const stopNumber = new Map(plan.items.filter((i) => i.type === 'stop').map((i, n) => [i.id, n + 1]));
  const entries = new Map(timeline.entries.map((e) => [e.item.id, e]));
  const blocking = blockingChecks(plan.checks);
  const startBlocked = !van.driverEmail ? 'Assign a driver to this van on the day board first.'
    : plan.vehicleCheck.state !== 'passed' ? 'Finish the vehicle check with no defects first.'
    : blocking.length ? 'Fix the drivers’ hours problems first.' : '';
  const selectedIndex = selected === null ? -1 : route.items.findIndex((i) => i.id === selected);
  const insertAt = selectedIndex >= 0 ? selectedIndex + 1 : Math.ceil(route.items.length / 2);
  const lunchPlace = s.places.find((p) => p.kind === 'lunch')?.id ?? null;

  const markers: MapMarker[] = [
    { id: 'start', point: plan.start, label: 'S', title: `Start: ${plan.start.label}`, tone: 'place' },
    ...(plan.end.id === plan.start.id ? [] : [{ id: 'end', point: plan.end, label: 'E', title: `End: ${plan.end.label}`, tone: 'place' as const }]),
    ...plan.items.flatMap((i): MapMarker[] => i.type === 'stop'
      ? [{ id: String(i.id), point: i.point, label: String(stopNumber.get(i.id)), title: `${stopNumber.get(i.id)}. ${i.label}`, tone: i.status === 'DELIVERED' ? 'done' : i.status === 'FAILED' ? 'failed' : 'stop' }]
      : i.place ? [{ id: String(i.id), point: i.place, label: 'B', title: `${BREAK_LABEL[i.kind]} at ${i.place.label}`, tone: 'break' }] : []),
  ];
  const paths: MapPath[] = timeline.subRoutes.map((r) => ({ id: `sub-${r.index}`, tone: r.index, points: [r.from, ...r.stops, ...(r.to ? [r.to] : [])] }));

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = route.items.map((i) => i.id);
    run(reorderItems(route.id, arrayMove(ids, ids.indexOf(Number(e.active.id)), ids.indexOf(Number(e.over.id)))));
  }

  return (
    <section className="mt-6 space-y-6">
      <PageHeader title={<>{van.name} · {route.routeDate}</>} back={{ to: '/driver', label: 'Day Board' }}>
        <p className="border-2 border-foreground bg-blush px-3 py-1 text-sm font-bold uppercase">{STATUS_LABEL[route.status]}</p>
      </PageHeader>
      <p className="text-sm break-words">Route {route.id} · <VanLink id={van.id}>{van.name}</VanLink> · <span translate="no">{van.registration}</span> · {VEHICLE_CLASS_LABEL[van.vehicleClass]} · Driver: {van.driverEmail ? <StaffLink email={van.driverEmail} /> : 'none assigned'} · From <PlaceLink id={plan.start.id}>{plan.start.label}</PlaceLink></p>

      {notice && !error && <p role="status" className={NOTICE}>{notice}</p>}
      {error && <p role="alert" className="border-2 border-foreground bg-accent px-4 py-2 text-sm font-bold text-white">{error}</p>}
      {plan.estimatedStops > 0 && <p className="border-2 border-foreground bg-blush px-4 py-2 text-sm">{plan.estimatedStops} address(es) are placed by postcode district until they are geocoded, so their pins and times are approximate.</p>}

      <SettingsForm plan={plan} disabled={!editable || route.status === 'started'} onChange={(v) => run(updateRouteSettings(route.id, v))} />

      <OsmMap markers={markers} paths={paths} selectedId={selected === null ? null : String(selected)} onSelect={(id) => setSelected(Number(id) || null)} label={`Map of ${van.name}: ${stopNumber.size} stops in ${timeline.subRoutes.length} sub-routes`} />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {editable && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={BUTTON} onClick={() => run(optimiseRoute(route.id))}>Re-plan Shortest Order</button>
              <button type="button" className={BUTTON} onClick={() => run(addBreak(route.id, insertAt, 'lunch', 30, lunchPlace))}>Add Lunch Break</button>
              <button type="button" className={BUTTON} onClick={() => run(addBreak(route.id, insertAt, 'rest', 15, null))}>Add 15-minute Rest</button>
            </div>
          )}
          <p className="text-xs">Drag the handle, use the arrow buttons, or tab to a handle and press space then the arrow keys. New breaks go after the selected item. Delivered and failed stops stay where they happened.</p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={route.items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              <ol className="space-y-2" aria-label="Day plan in driving order">
                <SubRouteHeader plan={plan} index={0} />
                {plan.items.map((item) => {
                  const entry = entries.get(item.id);
                  return (
                    <SortableRow key={item.id} id={item.id} disabled={!editable || (item.type === 'stop' && item.status !== 'PENDING')} selected={item.id === selected} onSelect={() => setSelected(item.id)}
                      onMove={(by) => run(moveItem(route.id, item.id, by))} after={item.type === 'break' ? <SubRouteHeader plan={plan} index={(entry?.subRoute ?? 0) + 1} /> : null}>
                      {item.type === 'stop'
                        ? <StopRow item={item} entry={entry} number={stopNumber.get(item.id) ?? 0} plan={plan} selected={item.id === selected} onResult={(result, note) => run(completeStop(route.id, item.id, result, note))} onRemove={() => run(removeItem(route.id, item.id))} />
                        : <BreakRow item={item} placeId={breakPlaceId(plan, item.id)} entry={entry} editable={editable} onChange={(v) => run(updateBreak(route.id, item.id, v))} onRemove={() => run(removeItem(route.id, item.id))} />}
                    </SortableRow>
                  );
                })}
              </ol>
            </SortableContext>
          </DndContext>
          <p className="border-2 border-foreground px-4 py-2 text-sm">Back at {plan.end.label} around <strong>{clockLabel(timeline.finishMinutes)}</strong> (drive {durationLabel(timeline.returnDriveMinutes)}).</p>
        </div>

        <aside className="space-y-4 lg:col-span-2" aria-label="Route summary">
          <dl className="grid grid-cols-2 border-2 border-foreground text-sm">
            {[['Driving', durationLabel(timeline.totals.drivingMinutes)], ['Working', durationLabel(timeline.totals.workingMinutes)], ['Breaks', durationLabel(timeline.totals.breakMinutes)], ['Distance', `${KM.format(timeline.totals.metres / 1000)} km`], ['Leave', clockLabel(route.departMinutes)], ['Back', clockLabel(timeline.finishMinutes)]].map(([k, v]) => (
              <div key={k} className="border-b-2 border-foreground p-3 odd:border-r-2"><dt className="text-xs font-bold uppercase">{k}</dt><dd className="font-display text-2xl font-extrabold">{v}</dd></div>
            ))}
          </dl>
          <p className="text-xs">Drive times are estimates from straight-line distance at van speeds in town. The live system asks Google’s route matrix instead.</p>
          <HoursPanel checks={plan.checks} />
          <VehicleCheckPanel key={`${route.id}-${route.vehicleCheck?.completedAt ?? 'none'}`} route={route} van={van} onMessage={setNotice} />
          {route.status === 'planned' && (
            <div className="space-y-2">
              <button type="button" className={`${PRIMARY} w-full`} disabled={Boolean(startBlocked)} onClick={() => run(startRoute(route.id))}>Start Route</button>
              {startBlocked && <p className="text-sm font-bold text-accent">{startBlocked}</p>}
              <ConfirmButton label="Remove Route" consequence="The plan, its breaks and its vehicle check are deleted. Its orders stay on this van, ready to plan again." onConfirm={() => run(deleteRoute(route.id))} className={`${DANGER} w-full`} />
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

function SubRouteHeader({ plan, index }: { plan: PlanView; index: number }) {
  const sub = plan.timeline.subRoutes[index];
  if (!sub) return null;
  const stops = plan.timeline.entries.filter((e) => e.subRoute === index && e.item.type === 'stop');
  const first = stops[0];
  const last = stops[stops.length - 1];
  const destination = sub.to ?? sub.stops[sub.stops.length - 1] ?? sub.from;
  return (
    <li className="mt-4 space-y-2 border-2 border-foreground bg-foreground p-3 text-background first:mt-0">
      <p className="font-bold uppercase">Sub-route {index + 1} · {sub.stops.length} stop(s){first && last ? ` · ${clockLabel(first.arriveMinutes)}–${clockLabel(last.leaveMinutes)}` : ''}</p>
      <p className="text-xs">From {sub.from.label}{sub.to ? ` to ${sub.to.label}` : ''}</p>
      {sub.stops.length > 0 && <div className="text-foreground"><SubRouteLinks origin={sub.from} stops={sub.stops} destination={destination} name={`sub-route ${index + 1}`} /></div>}
    </li>
  );
}

function SortableRow({ id, disabled, selected, onSelect, onMove, children, after }: { id: number; disabled: boolean; selected: boolean; onSelect: () => void; onMove: (by: number) => void; children: ReactNode; after: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  return (
    <>
      <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-stretch gap-2 ${isDragging ? 'opacity-70' : ''}`} onFocusCapture={onSelect} onClick={onSelect}>
        <div className="flex shrink-0 flex-col gap-1">
          <button type="button" {...attributes} {...listeners} disabled={disabled} aria-label="Drag To Reorder" className="min-h-10 w-10 cursor-grab touch-none border-2 border-foreground bg-background disabled:opacity-30">⋮⋮</button>
          <button type="button" disabled={disabled} onClick={() => onMove(-1)} aria-label="Move Up" className="min-h-10 w-10 border-2 border-foreground bg-background disabled:opacity-30">↑</button>
          <button type="button" disabled={disabled} onClick={() => onMove(1)} aria-label="Move Down" className="min-h-10 w-10 border-2 border-foreground bg-background disabled:opacity-30">↓</button>
        </div>
        <div className={`min-w-0 flex-1 border-2 border-foreground p-3 ${selected ? 'border-primary bg-primary/5' : ''}`}>{children}</div>
      </li>
      {after}
    </>
  );
}

const STOP_STATUS = { PENDING: 'To Deliver', DELIVERED: '✓ Delivered', FAILED: '✕ Failed' } as const;

function StopRow({ item, entry, number, plan, selected, onResult, onRemove }: {
  item: Extract<PlanItem, { type: 'stop' }>; entry?: TimelineEntry; number: number; plan: PlanView; selected: boolean;
  onResult: (result: 'DELIVERED' | 'FAILED', note: string) => void; onRemove: () => void;
}) {
  const [note, setNote] = useState('');
  const order = plan.orders.get(item.id);
  const tone = item.status === 'DELIVERED' ? 'bg-primary text-primary-foreground' : item.status === 'FAILED' ? 'bg-accent text-white' : 'bg-background';
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0"><span className="mr-2 inline-block min-w-7 border-2 border-foreground bg-foreground px-1 text-center font-bold text-background">{number}</span><strong>{item.label}</strong>{order && <> · <OrderLink id={order.id}><span translate="no">{order.externalRef}</span></OrderLink></>}
          <span className="block break-words">{order?.addressLine1}{order?.addressLine2 ? `, ${order.addressLine2}` : ''}, {order?.postcode}</span></p>
        <p className={`border-2 border-foreground px-2 text-xs font-bold uppercase ${tone}`}>{STOP_STATUS[item.status]}</p>
      </div>
      {entry && <p className="text-xs">Arrive {clockLabel(entry.arriveMinutes)} · drive {durationLabel(entry.driveMinutes)} · {order?.slot === 'morning' ? 'Guaranteed morning' : order?.slot === 'same_day' ? 'Same day' : 'Standard'}{order?.slot === 'morning' && entry.arriveMinutes > 12 * 60 ? ' · after midday, move it earlier' : ''}</p>}
      {selected && (
        <div className="space-y-2 border-t-2 border-foreground pt-2">
          {order?.giftMessage && <p className="italic">“{order.giftMessage}”</p>}
          {order?.recipientPhone && <p><a className="underline" href={`tel:${order.recipientPhone.replace(/\s/g, '')}`}>{order.recipientPhone}</a></p>}
          <StopLinks point={item.point} label={item.label} />
          {plan.route.status === 'started' && item.status === 'PENDING' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase" htmlFor={`note-${item.id}`}>Note For The Customer</label>
              <input id={`note-${item.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Left with neighbour at no. 6" className={FIELD} />
              <div className="flex gap-2">
                <button type="button" className={`${BUTTON} flex-1 bg-primary text-primary-foreground`} onClick={() => onResult('DELIVERED', note)}>Delivered</button>
                <button type="button" className={`${BUTTON} flex-1`} onClick={() => onResult('FAILED', note)}>Couldn’t Deliver</button>
              </div>
            </div>
          )}
          {item.status === 'PENDING' && plan.route.status !== 'finished' && <button type="button" className={BUTTON} onClick={onRemove}>Take Off This Route</button>}
        </div>
      )}
    </div>
  );
}

function breakPlaceId(plan: PlanView, itemId: number): number | null {
  const item = plan.route.items.find((i) => i.id === itemId);
  return item?.type === 'break' ? item.placeId : null;
}

function BreakRow({ item, placeId, entry, editable, onChange, onRemove }: {
  item: Extract<PlanItem, { type: 'break' }>; placeId: number | null; entry?: TimelineEntry; editable: boolean;
  onChange: (v: { kind: BreakKind; minutes: number; placeId: number | null }) => void; onRemove: () => void;
}) {
  const places = readDemo().places;
  const id = `break-${item.id}`;
  return (
    <div className="space-y-2 bg-blush/40 text-sm">
      <p className="font-bold uppercase">☕ {BREAK_LABEL[item.kind]} · {item.minutes} min{entry ? ` · ${clockLabel(entry.arriveMinutes)}–${clockLabel(entry.leaveMinutes)}` : ''}</p>
      <p className="text-xs">{item.place ? `At ${item.place.label}${entry?.driveMinutes ? ` (drive ${durationLabel(entry.driveMinutes)})` : ''}` : 'Wherever the van is (no detour)'}. Ends this sub-route.</p>
      {editable && (
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-xs font-bold uppercase" htmlFor={`${id}-kind`}>Type
            <select id={`${id}-kind`} className={FIELD} value={item.kind} onChange={(e) => onChange({ kind: e.target.value === 'rest' ? 'rest' : 'lunch', minutes: item.minutes, placeId })}>
              {BREAK_KINDS.map((k) => <option key={k} value={k}>{BREAK_LABEL[k]}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold uppercase" htmlFor={`${id}-minutes`}>Minutes
            <select id={`${id}-minutes`} className={FIELD} value={item.minutes} onChange={(e) => onChange({ kind: item.kind, minutes: Number(e.target.value), placeId })}>
              {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold uppercase" htmlFor={`${id}-place`}>Where
            <select id={`${id}-place`} className={FIELD} value={placeId ?? ''} onChange={(e) => onChange({ kind: item.kind, minutes: item.minutes, placeId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">On The Road</option>
              {places.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <button type="button" className={BUTTON} onClick={onRemove}>Remove Break</button>
        </div>
      )}
    </div>
  );
}

function SettingsForm({ plan, disabled, onChange }: { plan: PlanView; disabled: boolean; onChange: (v: { departMinutes: number; serviceMinutes: number; startPlaceId: number; endPlaceId: number }) => void }) {
  const places = readDemo().places;
  const current = { departMinutes: plan.route.departMinutes, serviceMinutes: plan.route.serviceMinutes, startPlaceId: plan.route.startPlaceId, endPlaceId: plan.route.endPlaceId };
  return (
    <fieldset disabled={disabled} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-2 lg:grid-cols-4">
      <legend className="px-1 text-sm font-bold uppercase">Start, End And Timing</legend>
      <label className="text-xs font-bold uppercase" htmlFor="route-start">Start From
        <select id="route-start" className={FIELD} value={current.startPlaceId} onChange={(e) => onChange({ ...current, startPlaceId: Number(e.target.value) })}>
          {places.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      <label className="text-xs font-bold uppercase" htmlFor="route-end">Finish At
        <select id="route-end" className={FIELD} value={current.endPlaceId} onChange={(e) => onChange({ ...current, endPlaceId: Number(e.target.value) })}>
          {places.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      <label className="text-xs font-bold uppercase" htmlFor="route-depart">Leave At
        <input id="route-depart" type="time" className={FIELD} value={timeInput(current.departMinutes)} onChange={(e) => e.target.value && onChange({ ...current, departMinutes: fromTime(e.target.value) })} />
      </label>
      <label className="text-xs font-bold uppercase" htmlFor="route-service">Minutes Per Stop
        <input id="route-service" type="number" min={1} max={60} className={FIELD} value={current.serviceMinutes} onChange={(e) => onChange({ ...current, serviceMinutes: Math.min(60, Math.max(1, Number(e.target.value) || 1)) })} />
      </label>
      {disabled && <p className="text-xs sm:col-span-2 lg:col-span-4">Start, end and timing are fixed once the van has set off.</p>}
    </fieldset>
  );
}
