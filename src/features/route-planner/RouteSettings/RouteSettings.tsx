import { readDemo } from '~/demo/demo-store';
import type { PlanView } from '~/demo/fleet';
import { clockLabel } from '~/domain/route/day-plan';
import { FIELD, LABEL } from '~/features/ui-classes';

type Settings = { departMinutes: number; serviceMinutes: number; startPlaceId: number; endPlaceId: number };
const fromTime = (v: string) => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };

/** Where the van starts and ends (main office by default), when it leaves, and time at each door. */
export function RouteSettings({ plan, onChange }: { plan: PlanView; onChange: (v: Settings) => void }) {
  const places = readDemo().places;
  const disabled = plan.route.status !== 'planned';
  const current: Settings = { departMinutes: plan.route.departMinutes, serviceMinutes: plan.route.serviceMinutes, startPlaceId: plan.route.startPlaceId, endPlaceId: plan.route.endPlaceId };
  return (
    <fieldset disabled={disabled} className="grid min-w-0 gap-3 border-2 border-foreground p-4 sm:grid-cols-2 lg:grid-cols-4">
      <legend className="px-1 text-sm font-bold uppercase">Start, End And Timing</legend>
      <label className={LABEL} htmlFor="route-start">Start From
        <select id="route-start" className={FIELD} value={current.startPlaceId} onChange={(e) => onChange({ ...current, startPlaceId: Number(e.target.value) })}>
          {places.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      <label className={LABEL} htmlFor="route-end">Finish At
        <select id="route-end" className={FIELD} value={current.endPlaceId} onChange={(e) => onChange({ ...current, endPlaceId: Number(e.target.value) })}>
          {places.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      <label className={LABEL} htmlFor="route-depart">Leave At
        <input id="route-depart" type="time" className={FIELD} value={clockLabel(current.departMinutes)} onChange={(e) => e.target.value && onChange({ ...current, departMinutes: fromTime(e.target.value) })} />
      </label>
      <label className={LABEL} htmlFor="route-service">Minutes Per Stop
        <input id="route-service" type="number" min={1} max={60} className={`${FIELD} text-right tabular-nums`} value={current.serviceMinutes} onChange={(e) => onChange({ ...current, serviceMinutes: Math.min(60, Math.max(1, Number(e.target.value) || 1)) })} />
      </label>
      {disabled && <p className="text-xs sm:col-span-2 lg:col-span-4">Start, end and timing are fixed once the van has set off.</p>}
    </fieldset>
  );
}
