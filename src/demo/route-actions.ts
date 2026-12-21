/**
 * The demo build swaps this in for `~/data/Route/route-actions`. Demo driver pages use the
 * in-browser fleet planner (`~/demo/fleet`) and never call these, but the Worker pages that
 * import them are still compiled, so every export must exist (see vite.config.ts).
 */
function notInDemo(): never {
  throw new Error('The demo plans routes in the browser; this Worker action is not used.');
}

export const fetchLoadableOrders = notInDemo;
export const fetchMyRoutes = notInDemo;
export const fetchDepot = notInDemo;
export const startRoute = notInDemo;
export const fetchRoute = notInDemo;
export const saveRouteLayout = notInDemo;
export const optimiseRoute = notInDemo;
export const finishStop = notInDemo;
