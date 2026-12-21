import { appleMapsDirections, appleMapsTo, geoUri, googleMapsDirections, googleMapsTo, wazeTo, type MapPoint } from '~/utilities/map-links';

const LINK = 'inline-flex min-h-10 items-center border-2 border-foreground bg-background px-3 text-xs font-bold uppercase shadow-[2px_2px_0_var(--foreground)] hover:bg-blush';

/** Send a whole sub-route to a navigation app. Waze only takes one destination, so it gets the first stop. */
export function SubRouteLinks({ origin, stops, destination, name }: { origin: MapPoint; stops: MapPoint[]; destination: MapPoint; name: string }) {
  const google = googleMapsDirections(origin, stops, destination);
  const first = stops[0] ?? destination;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={`Open ${name} in a map app`} role="group">
      <a className={LINK} href={google.url} target="_blank" rel="noreferrer">Google Maps</a>
      <a className={LINK} href={appleMapsDirections(origin, stops, destination)} target="_blank" rel="noreferrer">Apple Maps</a>
      <a className={LINK} href={wazeTo(first)} target="_blank" rel="noreferrer">Waze (First Stop)</a>
      {google.truncated && <span className="text-xs">Google Maps takes the first 9 stops; add a break to split the rest.</span>}
    </div>
  );
}

/** One stop in any app: Google, Apple, Waze, or the phone's own chooser for anything else. */
export function StopLinks({ point, label }: { point: MapPoint; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={`Navigate to ${label}`}>
      <a className={LINK} href={googleMapsTo(point)} target="_blank" rel="noreferrer">Google</a>
      <a className={LINK} href={appleMapsTo(point)} target="_blank" rel="noreferrer">Apple</a>
      <a className={LINK} href={wazeTo(point)} target="_blank" rel="noreferrer">Waze</a>
      <a className={LINK} href={geoUri(point, label)}>Other App</a>
    </div>
  );
}
