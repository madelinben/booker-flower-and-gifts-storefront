import { z } from 'zod';
import type { Point } from '~/domain/route/route-planner';
import type { Travel } from '~/domain/route/travel-estimate';

/** Geocode a UK address with Google Geocoding; null when Google finds nothing. Throws on HTTP/quota errors. */
export async function geocode(address: string, apiKey: string): Promise<Point | null> {
  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.search = new URLSearchParams({ address, region: 'uk', components: 'country:GB', key: apiKey }).toString();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocoding failed with status ${res.status}.`);
  const json = (await res.json()) as { status: string; results: { geometry: { location: { lat: number; lng: number } } }[] };
  if (json.status === 'ZERO_RESULTS') return null;
  if (json.status !== 'OK') throw new Error(`Geocoding returned ${json.status}.`);
  return json.results[0].geometry.location;
}

/** Static map PNG with a path and lettered pins. Fetched server-side so the key never reaches the browser. */
export async function fetchStaticMap(points: Point[], apiKey: string): Promise<Response> {
  const url = new URL('https://maps.googleapis.com/maps/api/staticmap');
  const params = new URLSearchParams({ size: '640x400', scale: '2', key: apiKey });
  params.append('path', `color:0x1f3a2eff|weight:3|${points.map((p) => `${p.lat},${p.lng}`).join('|')}`);
  points.slice(0, 60).forEach((p, i) => params.append('markers', `color:0xb3202a|label:${i === 0 ? 'S' : String(i % 10)}|${p.lat},${p.lng}`));
  url.search = params.toString();
  return fetch(url);
}

const matrixEntry = z.object({
  originIndex: z.number().int().default(0),
  destinationIndex: z.number().int().default(0),
  duration: z.string().regex(/^\d+s$/).optional(),
  distanceMeters: z.number().optional(),
  condition: z.string().optional(),
});

/**
 * Road travel matrix from Google Routes `computeRouteMatrix` (successor to the Distance Matrix API).
 * Billed per element (origins x destinations), so callers cap the size. Unreachable pairs come back as null.
 */
export async function fetchRouteMatrix(points: Point[], apiKey: string): Promise<(Travel | null)[][]> {
  const waypoint = (p: Point) => ({ waypoint: { location: { latLng: { latitude: p.lat, longitude: p.lng } } } });
  const res = await fetch('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': 'originIndex,destinationIndex,duration,distanceMeters,condition' },
    body: JSON.stringify({ origins: points.map(waypoint), destinations: points.map(waypoint), travelMode: 'DRIVE', routingPreference: 'TRAFFIC_UNAWARE' }),
  });
  if (!res.ok) throw new Error(`Route matrix failed with status ${res.status}.`);
  const entries = z.array(matrixEntry).parse(await res.json());
  const matrix: (Travel | null)[][] = points.map(() => points.map(() => null));
  for (const e of entries) {
    if (e.condition && e.condition !== 'ROUTE_EXISTS') continue;
    matrix[e.originIndex][e.destinationIndex] = { seconds: Number((e.duration ?? '0s').slice(0, -1)), metres: e.distanceMeters ?? 0 };
  }
  return matrix;
}
