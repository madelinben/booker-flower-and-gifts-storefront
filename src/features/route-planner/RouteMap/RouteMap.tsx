import type { PlanView } from '~/demo/fleet';
import { BREAK_LABEL } from '~/features/route-planner/route-labels';
import { OsmMap, type MapMarker, type MapPath } from '~/features/route-planner/OsmMap/OsmMap';

/** The van's day on the map: start/end, numbered stops coloured by result, break places, one line per sub-route. */
export function RouteMap({ plan, selected, onSelect, height }: { plan: PlanView; selected: number | null; onSelect: (id: number | null) => void; height?: number }) {
  const stopNumber = new Map(plan.items.filter((i) => i.type === 'stop').map((i, n) => [i.id, n + 1]));
  const markers: MapMarker[] = [
    { id: 'start', point: plan.start, label: 'S', title: `Start: ${plan.start.label}`, tone: 'place' },
    ...(plan.end.id === plan.start.id ? [] : [{ id: 'end', point: plan.end, label: 'E', title: `End: ${plan.end.label}`, tone: 'place' as const }]),
    ...plan.items.flatMap((i): MapMarker[] => i.type === 'stop'
      ? [{ id: String(i.id), point: i.point, label: String(stopNumber.get(i.id)), title: `${stopNumber.get(i.id)}. ${i.label}`, tone: i.status === 'DELIVERED' ? 'done' : i.status === 'FAILED' ? 'failed' : 'stop' }]
      : i.place ? [{ id: String(i.id), point: i.place, label: 'B', title: `${BREAK_LABEL[i.kind]} at ${i.place.label}`, tone: 'break' }] : []),
  ];
  const paths: MapPath[] = plan.timeline.subRoutes.map((r) => ({ id: `sub-${r.index}`, tone: r.index, points: [r.from, ...r.stops, ...(r.to ? [r.to] : [])] }));
  return (
    <OsmMap markers={markers} paths={paths} height={height} selectedId={selected === null ? null : String(selected)} onSelect={(id) => onSelect(Number(id) || null)}
      label={`Map of ${plan.van.name}: ${stopNumber.size} stops in ${plan.timeline.subRoutes.length} sub-routes`} />
  );
}
