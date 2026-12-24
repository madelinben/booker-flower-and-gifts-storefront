import type { PlanView } from '~/demo/fleet';
import { clockLabel, durationLabel } from '~/domain/route/day-plan';
import { kmLabel } from '~/features/route-planner/route-labels';

/** Six numbers that sum up the day. Two columns on any screen; figures line up. */
export function RouteSummary({ plan }: { plan: PlanView }) {
  const { totals, finishMinutes } = plan.timeline;
  const figures: [string, string][] = [
    ['Stops', String(plan.items.filter((i) => i.type === 'stop').length)], ['Distance', kmLabel(totals.metres)],
    ['Driving', durationLabel(totals.drivingMinutes)], ['Working', durationLabel(totals.workingMinutes)],
    ['Leave', clockLabel(plan.route.departMinutes)], ['Back', clockLabel(finishMinutes)],
  ];
  return (
    <div className="space-y-1">
      <dl className="grid grid-cols-2 border-2 border-foreground text-sm tabular-nums">
        {figures.map(([k, v]) => (
          <div key={k} className="border-b-2 border-foreground p-3 odd:border-r-2 [&:nth-last-child(-n+2)]:border-b-0">
            <dt className="text-xs font-bold uppercase">{k}</dt><dd className="font-display text-2xl font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs">Drive times are estimates from straight-line distance at van speeds in town. The live system asks Google’s route matrix instead.</p>
    </div>
  );
}
