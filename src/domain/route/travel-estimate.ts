import { haversineKm, type Point } from '~/domain/route/route-planner';

/** One origin-to-destination entry of a travel matrix, as Google Routes `computeRouteMatrix` returns it. */
export interface Travel { seconds: number; metres: number }

/** Roads are longer than the crow flies, and a van in Liverpool streets averages well under the limit. */
export const ROAD_FACTOR = 1.35;
export const URBAN_VAN_KMH = 24;

/**
 * Offline stand-in for a road travel matrix: straight-line distance stretched by `ROAD_FACTOR`, at `URBAN_VAN_KMH`.
 * ponytail: an estimate, not traffic-aware. The live Worker uses Google Routes when a key is set.
 */
export function estimateTravel(a: Point, b: Point): Travel {
  const metres = haversineKm(a, b) * ROAD_FACTOR * 1000;
  return { metres: Math.round(metres), seconds: Math.round((metres / 1000 / URBAN_VAN_KMH) * 3600) };
}
