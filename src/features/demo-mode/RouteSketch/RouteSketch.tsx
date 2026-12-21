import type { RouteDetail } from '~/data/Route/route-dal';

const WIDTH = 640;
const HEIGHT = 400;
const PAD = 36;

/**
 * Demo stand-in for the Google Static Maps image: the depot and every stop drawn to scale as a numbered path.
 * Straight lines between stops, like the planner's own distances.
 */
export function RouteSketch({ route }: { route: RouteDetail }) {
  const stops = route.stops.filter((s) => s.lat !== null && s.lng !== null);
  const points = [{ lat: route.startLat, lng: route.startLng }, ...stops.map((s) => ({ lat: s.lat!, lng: s.lng! })), { lat: route.endLat, lng: route.endLng }];
  const squash = Math.cos((route.startLat * Math.PI) / 180);
  const xs = points.map((p) => p.lng * squash);
  const ys = points.map((p) => p.lat);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0.001);
  const scale = Math.min(WIDTH - PAD * 2, HEIGHT - PAD * 2) / span;
  const x = (lng: number) => PAD + (lng * squash - Math.min(...xs)) * scale;
  const y = (lat: number) => HEIGHT - PAD - (lat - Math.min(...ys)) * scale;
  const path = points.map((p) => `${x(p.lng).toFixed(1)},${y(p.lat).toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Sketch of route from ${route.startLabel} through ${stops.length} stops and back`} className="mt-4 w-full border-2 border-foreground bg-background">
      <polyline points={path} fill="none" className="stroke-foreground" strokeWidth={3} strokeLinejoin="round" />
      <rect x={x(route.startLng) - 12} y={y(route.startLat) - 12} width={24} height={24} className="fill-blush stroke-foreground" strokeWidth={2} />
      <text x={x(route.startLng)} y={y(route.startLat) + 5} textAnchor="middle" fontSize={14} fontWeight={800}>D</text>
      {stops.map((s, i) => (
        <g key={s.id}>
          <rect x={x(s.lng!) - 13} y={y(s.lat!) - 13} width={26} height={26} strokeWidth={2} className={`stroke-foreground ${s.status === 'DELIVERED' ? 'fill-primary' : s.status === 'FAILED' ? 'fill-accent' : 'fill-background'}`} />
          <text x={x(s.lng!)} y={y(s.lat!) + 5} textAnchor="middle" fontSize={13} fontWeight={800} className={s.status === 'PENDING' ? 'fill-foreground' : 'fill-white'}>{i + 1}</text>
        </g>
      ))}
    </svg>
  );
}
