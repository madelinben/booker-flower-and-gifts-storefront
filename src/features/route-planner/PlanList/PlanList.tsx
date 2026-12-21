import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useState, type ReactNode } from 'react';
import { OrderLink } from '~/components/RecordLink/RecordLink';
import { readDemo } from '~/demo/demo-store';
import { addBreak, completeStop, moveItem, optimiseRoute, removeItem, reorderItems, updateBreak, type PlanView } from '~/demo/fleet';
import { BREAK_KINDS, clockLabel, durationLabel, type BreakKind, type PlanItem, type TimelineEntry } from '~/domain/route/day-plan';
import { StopLinks, SubRouteLinks } from '~/features/route-planner/MapAppLinks/MapAppLinks';
import { BREAK_LABEL, SLOT_SHORT, STOP_STATUS_LABEL } from '~/features/route-planner/route-labels';
import { BUTTON, FIELD, LABEL } from '~/features/ui-classes';

type Run = (problem: string | null, success?: string) => void;

/**
 * The day in driving order: sub-route headers (with map-app hand-off), stops and breaks.
 * Reorder by drag, arrow buttons or keyboard. `tools` picks which edit buttons show; `editBreaks` shows break settings.
 */
export function PlanList({ plan, run, selected, onSelect, tools, editBreaks }: {
  plan: PlanView; run: Run; selected: number | null; onSelect: (id: number) => void;
  tools: { replan?: boolean; breaks?: boolean }; editBreaks: boolean;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const { route, timeline } = plan;
  const editable = route.status !== 'finished';
  const stopNumber = new Map(plan.items.filter((i) => i.type === 'stop').map((i, n) => [i.id, n + 1]));
  const entries = new Map(timeline.entries.map((e) => [e.item.id, e]));
  const selectedIndex = selected === null ? -1 : route.items.findIndex((i) => i.id === selected);
  const insertAt = selectedIndex >= 0 ? selectedIndex + 1 : Math.ceil(route.items.length / 2);
  const lunchPlace = readDemo().places.find((p) => p.kind === 'lunch')?.id ?? null;

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = route.items.map((i) => i.id);
    run(reorderItems(route.id, arrayMove(ids, ids.indexOf(Number(e.active.id)), ids.indexOf(Number(e.over.id)))));
  }

  return (
    <div className="space-y-3">
      {editable && (tools.replan || tools.breaks) && (
        <div className="grid gap-2 sm:flex sm:flex-wrap">
          {tools.replan && <button type="button" className={BUTTON} onClick={() => run(optimiseRoute(route.id), 'Stops put in the shortest order. Breaks and finished stops stayed put.')}>Re-plan Shortest Order</button>}
          {tools.breaks && <button type="button" className={BUTTON} onClick={() => run(addBreak(route.id, insertAt, 'lunch', 30, lunchPlace), 'Lunch added.')}>Add Lunch Break</button>}
          {tools.breaks && <button type="button" className={BUTTON} onClick={() => run(addBreak(route.id, insertAt, 'rest', 15, null), 'Rest added.')}>Add 15-minute Rest</button>}
        </div>
      )}
      {editable && <p className="text-xs">Drag the ⋮⋮ handle or use the arrows to change the order.{tools.breaks ? ' Tap a stop first to add a break straight after it.' : ''} Delivered and failed stops stay where they happened.</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={route.items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <ol className="space-y-2" aria-label="Day plan in driving order">
            <SubRouteHeader plan={plan} index={0} />
            {plan.items.map((item) => {
              const entry = entries.get(item.id);
              return (
                <SortableRow key={item.id} id={item.id} disabled={!editable || (item.type === 'stop' && item.status !== 'PENDING')} selected={item.id === selected} onSelect={() => onSelect(item.id)}
                  onMove={(by) => run(moveItem(route.id, item.id, by))} after={item.type === 'break' ? <SubRouteHeader plan={plan} index={(entry?.subRoute ?? 0) + 1} /> : null}>
                  {item.type === 'stop'
                    ? <StopRow item={item} entry={entry} number={stopNumber.get(item.id) ?? 0} plan={plan} selected={item.id === selected} onResult={(result, note) => run(completeStop(route.id, item.id, result, note))} onRemove={() => run(removeItem(route.id, item.id))} />
                    : <BreakRow item={item} placeId={breakPlaceId(plan, item.id)} entry={entry} editable={editable && editBreaks} onChange={(v) => run(updateBreak(route.id, item.id, v))} onRemove={() => run(removeItem(route.id, item.id))} />}
                </SortableRow>
              );
            })}
          </ol>
        </SortableContext>
      </DndContext>
      <p className="border-2 border-foreground px-4 py-2 text-sm">Back at {plan.end.label} around <strong>{clockLabel(timeline.finishMinutes)}</strong> (drive {durationLabel(timeline.returnDriveMinutes)}).</p>
    </div>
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
      <p className="text-xs break-words">From {sub.from.label}{sub.to ? ` to ${sub.to.label}` : ''}</p>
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
        <div className={`min-w-0 flex-1 border-2 p-3 ${selected ? 'border-primary bg-primary/5' : 'border-foreground'}`}>{children}</div>
      </li>
      {after}
    </>
  );
}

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
        <p className={`border-2 border-foreground px-2 text-xs font-bold uppercase ${tone}`}>{STOP_STATUS_LABEL[item.status]}</p>
      </div>
      {entry && <p className="text-xs">Arrive {clockLabel(entry.arriveMinutes)} · drive {durationLabel(entry.driveMinutes)} · {order ? SLOT_SHORT[order.slot] : ''}{order?.slot === 'morning' && entry.arriveMinutes > 12 * 60 ? ' · after midday, move it earlier' : ''}</p>}
      {selected && (
        <div className="space-y-2 border-t-2 border-foreground pt-2">
          {order?.giftMessage && <p className="italic">“{order.giftMessage}”</p>}
          {order?.recipientPhone && <p><a className="underline" href={`tel:${order.recipientPhone.replace(/\s/g, '')}`}>{order.recipientPhone}</a></p>}
          <StopLinks point={item.point} label={item.label} />
          {plan.route.status === 'started' && item.status === 'PENDING' && (
            <div className="space-y-2">
              <label className={LABEL} htmlFor={`note-${item.id}`}>Note For The Customer
                <input id={`note-${item.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Left with neighbour at no. 6" className={FIELD} />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={`${BUTTON} bg-primary text-primary-foreground`} onClick={() => onResult('DELIVERED', note)}>Delivered</button>
                <button type="button" className={BUTTON} onClick={() => onResult('FAILED', note)}>Couldn’t Deliver</button>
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
    <div className="space-y-2 text-sm">
      <p className="font-bold uppercase">☕ {BREAK_LABEL[item.kind]} · {item.minutes} min{entry ? ` · ${clockLabel(entry.arriveMinutes)}–${clockLabel(entry.leaveMinutes)}` : ''}</p>
      <p className="text-xs break-words">{item.place ? `At ${item.place.label}${entry?.driveMinutes ? ` (drive ${durationLabel(entry.driveMinutes)})` : ''}` : 'Wherever the van is (no detour)'}. Ends this sub-route.</p>
      {editable && (
        <div className="grid gap-2 sm:grid-cols-3">
          <label className={LABEL} htmlFor={`${id}-kind`}>Type
            <select id={`${id}-kind`} className={FIELD} value={item.kind} onChange={(e) => onChange({ kind: e.target.value === 'rest' ? 'rest' : 'lunch', minutes: item.minutes, placeId })}>
              {BREAK_KINDS.map((k) => <option key={k} value={k}>{BREAK_LABEL[k]}</option>)}
            </select>
          </label>
          <label className={LABEL} htmlFor={`${id}-minutes`}>Minutes
            <select id={`${id}-minutes`} className={FIELD} value={item.minutes} onChange={(e) => onChange({ kind: item.kind, minutes: Number(e.target.value), placeId })}>
              {[15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className={LABEL} htmlFor={`${id}-place`}>Where
            <select id={`${id}-place`} className={FIELD} value={placeId ?? ''} onChange={(e) => onChange({ kind: item.kind, minutes: item.minutes, placeId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">On The Road</option>
              {places.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <button type="button" className={`${BUTTON} sm:col-span-3`} onClick={onRemove}>Remove Break</button>
        </div>
      )}
    </div>
  );
}
