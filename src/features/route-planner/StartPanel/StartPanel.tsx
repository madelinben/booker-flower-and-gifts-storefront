import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { deleteRoute, startRoute, type PlanView } from '~/demo/fleet';
import { blockingChecks } from '~/domain/route/driver-hours';
import { DANGER, PRIMARY } from '~/features/ui-classes';

/** What still stops the van leaving, then Start Route. Every gate is listed, ticked or not, so nothing is a surprise. */
export function StartPanel({ plan, run, onStarted }: { plan: PlanView; run: (problem: string | null, success?: string) => void; onStarted?: () => void }) {
  if (plan.route.status !== 'planned') return null;
  const gates: [string, boolean][] = [
    ['Stops on the route', plan.items.some((i) => i.type === 'stop')],
    ['Driver on the van', Boolean(plan.van.driverEmail)],
    ['Drivers’ hours OK', blockingChecks(plan.checks).length === 0],
    ['Vehicle check passed, no defects', plan.vehicleCheck.state === 'passed'],
  ];
  const ready = gates.every(([, ok]) => ok);
  return (
    <section aria-labelledby="start-title" className="space-y-3">
      <h2 id="start-title" className="text-xl uppercase">Ready To Set Off?</h2>
      <ul className="divide-y-2 divide-foreground border-2 border-foreground text-sm">
        {gates.map(([label, ok]) => (
          <li key={label} className="flex min-h-10 items-center gap-3 px-3 py-2">
            <span aria-hidden className={`grid size-7 shrink-0 place-items-center border-2 border-foreground font-bold ${ok ? 'bg-primary text-primary-foreground' : 'bg-accent text-white'}`}>{ok ? '✓' : '✕'}</span>
            <span><span className="sr-only">{ok ? 'Done: ' : 'Not done: '}</span>{label}</span>
          </li>
        ))}
      </ul>
      <button type="button" className={`${PRIMARY} min-h-12 w-full text-base`} disabled={!ready} onClick={() => { const problem = startRoute(plan.route.id); run(problem, 'Route started. Orders are out for delivery.'); if (!problem) onStarted?.(); }}>Start Route</button>
      <ConfirmButton label="Remove Route" consequence="The plan, its breaks and its vehicle check are deleted. Its orders stay on this van, ready to plan again." onConfirm={() => run(deleteRoute(plan.route.id))} className={`${DANGER} w-full`} />
    </section>
  );
}
