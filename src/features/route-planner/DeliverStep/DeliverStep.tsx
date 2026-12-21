import { useState } from 'react';
import { OrderLink } from '~/components/RecordLink/RecordLink';
import { completeStop, type PlanView } from '~/demo/fleet';
import { clockLabel, durationLabel, type PlanItem } from '~/domain/route/day-plan';
import { StopLinks } from '~/features/route-planner/MapAppLinks/MapAppLinks';
import { BREAK_LABEL, SLOT_SHORT, STOP_STATUS_LABEL } from '~/features/route-planner/route-labels';
import { BUTTON, FIELD, LABEL, PRIMARY } from '~/features/ui-classes';

type Stop = Extract<PlanItem, { type: 'stop' }>;
type Break = Extract<PlanItem, { type: 'break' }>;

/** A break is due when every stop before it is done and the next stop is still to deliver. */
function breakDueBefore(items: PlanItem[], stopId: number): Break | null {
  const at = items.findIndex((i) => i.id === stopId);
  for (let i = at - 1; i >= 0; i--) {
    const item = items[i];
    if (item?.type === 'stop') return null;
    if (item?.type === 'break') return items.slice(0, i).every((x) => x.type !== 'stop' || x.status !== 'PENDING') ? item : null;
  }
  return null;
}

/** One stop at a time: where to go, how to get there, then Delivered or Couldn’t Deliver. Next stop follows. */
export function DeliverStep({ plan, focus, onFocus, run }: {
  plan: PlanView; focus: number | null; onFocus: (id: number | null) => void; run: (problem: string | null, success?: string) => void;
}) {
  const [note, setNote] = useState('');
  const stops = plan.items.filter((i): i is Stop => i.type === 'stop');
  const pending = stops.filter((s) => s.status === 'PENDING');
  const current = pending.find((s) => s.id === focus) ?? pending[0];
  const handled = stops.length - pending.length;
  if (!current) return <p className="border-2 border-foreground p-4 font-bold">Every stop is done. Head back to {plan.end.label}.</p>;

  const number = stops.indexOf(current) + 1;
  const order = plan.orders.get(current.id);
  const entry = plan.timeline.entries.find((e) => e.item.id === current.id);
  const due = breakDueBefore(plan.items, current.id);
  const after = pending.find((s) => s.id !== current.id && stops.indexOf(s) > stops.indexOf(current)) ?? pending.find((s) => s.id !== current.id);

  function record(result: 'DELIVERED' | 'FAILED') {
    const problem = completeStop(plan.route.id, current.id, result, note);
    run(problem, `${current.label}: ${result === 'DELIVERED' ? 'delivered' : 'could not deliver'}.${after ? ` Next: ${after.label}.` : ' That was the last stop.'}`);
    if (!problem) { setNote(''); onFocus(after?.id ?? null); }
  }

  return (
    <div className="space-y-4">
      <div aria-label={`${handled} of ${stops.length} stops done`} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
        {stops.map((s) => <span key={s.id} aria-hidden className={`h-3 border-2 border-foreground ${s.status === 'DELIVERED' ? 'bg-primary' : s.status === 'FAILED' ? 'bg-accent' : s.id === current.id ? 'bg-foreground' : 'bg-background'}`} />)}
      </div>
      <p className="text-sm">{handled} of {stops.length} stops done.</p>

      {due && (
        <section aria-label="Break due" className="space-y-2 border-2 border-foreground bg-blush p-4">
          <p className="font-bold uppercase">☕ Time for {BREAK_LABEL[due.kind].toLowerCase()}: {due.minutes} minutes</p>
          <p className="text-sm break-words">{due.place ? `At ${due.place.label}.` : 'Wherever is safe to stop.'} Take it before the next stop; the plan and your hours depend on it.</p>
          {due.place && <StopLinks point={due.place} label={due.place.label} />}
        </section>
      )}

      <article aria-labelledby="current-stop" className="space-y-4 border-2 border-foreground p-4">
        <header className="space-y-1">
          <p className="text-xs font-bold uppercase">Stop {number} of {stops.length}{entry ? ` · around ${clockLabel(entry.arriveMinutes)}` : ''}{order ? ` · ${SLOT_SHORT[order.slot]}` : ''}</p>
          <h2 id="current-stop" className="text-3xl break-words">{current.label}</h2>
          {order && <p className="text-lg break-words">{order.addressLine1}{order.addressLine2 ? `, ${order.addressLine2}` : ''}, {order.postcode}</p>}
          {order && <p className="text-sm">Order <OrderLink id={order.id}><span translate="no">{order.externalRef}</span></OrderLink>{entry ? ` · drive ${durationLabel(entry.driveMinutes)}` : ''}</p>}
        </header>
        {order?.giftMessage && <p className="border-l-4 border-foreground pl-3 italic">Card: “{order.giftMessage}”</p>}
        <div className="space-y-2">
          <p className={LABEL}>Navigate</p>
          <StopLinks point={current.point} label={current.label} />
        </div>
        {order?.recipientPhone && <a className={`${BUTTON} w-full`} href={`tel:${order.recipientPhone.replace(/\s/g, '')}`}>Call {order.recipientPhone}</a>}
        <label className={LABEL} htmlFor="deliver-note">Note For The Customer (Optional)
          <input id="deliver-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Left with neighbour at no. 6" className={FIELD} />
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" className={`${PRIMARY} min-h-14 text-base`} onClick={() => record('DELIVERED')}>✓ Delivered</button>
          <button type="button" className={`${BUTTON} min-h-14 text-base`} onClick={() => record('FAILED')}>✕ Couldn’t Deliver</button>
        </div>
      </article>

      <details className="border-2 border-foreground">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 font-bold uppercase">All Stops ({handled}/{stops.length} done)</summary>
        <ol className="divide-y-2 divide-foreground border-t-2 border-foreground text-sm">
          {stops.map((s, i) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
              <span className="min-w-0 break-words">{i + 1}. {s.label}</span>
              {s.status === 'PENDING'
                ? (s.id === current.id ? <span className="text-xs font-bold uppercase">Now</span> : <button type="button" className={BUTTON} onClick={() => onFocus(s.id)}>Go Here Next<span className="sr-only"> ({s.label})</span></button>)
                : <span className="text-xs font-bold uppercase">{STOP_STATUS_LABEL[s.status]}</span>}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
