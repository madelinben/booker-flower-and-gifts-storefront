/** Hand-off links to navigation apps. Coordinates only, so nothing about the customer leaves the app. */
export interface MapPoint { lat: number; lng: number }

/** 5 decimal places is about 1 m, plenty for a doorstep. */
const q = (p: MapPoint) => `${Number(p.lat.toFixed(5))},${Number(p.lng.toFixed(5))}`;

/**
 * Google Maps directions. ponytail: Maps URLs take 9 waypoints; longer sub-routes link their first 9 stops
 * (`truncated` tells the UI to say so). Split the day with a break if a driver needs more.
 */
export function googleMapsDirections(origin: MapPoint, stops: MapPoint[], destination: MapPoint): { url: string; truncated: boolean } {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('origin', q(origin));
  url.searchParams.set('destination', q(destination));
  if (stops.length) url.searchParams.set('waypoints', stops.slice(0, 9).map(q).join('|'));
  url.searchParams.set('travelmode', 'driving');
  return { url: url.toString(), truncated: stops.length > 9 };
}

/** Apple Maps multi-stop directions (unified Maps URLs, iOS 18.4 / macOS 15.4 and later). */
export function appleMapsDirections(origin: MapPoint, stops: MapPoint[], destination: MapPoint): string {
  const url = new URL('https://maps.apple.com/directions');
  url.searchParams.set('source', q(origin));
  url.searchParams.set('destination', q(destination));
  for (const s of stops) url.searchParams.append('waypoint', q(s));
  url.searchParams.set('mode', 'driving');
  return url.toString();
}

/** Waze navigates to one place at a time. */
export function wazeTo(point: MapPoint): string {
  return `https://waze.com/ul?ll=${encodeURIComponent(q(point))}&navigate=yes`;
}

/** `geo:` opens the phone's own chooser, so any installed map app can take it. */
export function geoUri(point: MapPoint, label: string): string {
  return `geo:${q(point)}?q=${encodeURIComponent(`${q(point)}(${label})`)}`;
}

/** Directions from wherever the phone is to one place. */
export function googleMapsTo(point: MapPoint): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q(point))}&travelmode=driving`;
}

export function appleMapsTo(point: MapPoint): string {
  return `https://maps.apple.com/directions?destination=${encodeURIComponent(q(point))}&mode=driving`;
}
