import type { RouteStatus } from '~/demo/demo-seed';
import type { BreakKind } from '~/domain/route/day-plan';

export const BREAK_LABEL: Record<BreakKind, string> = { lunch: 'Lunch', rest: 'Rest' };
export const ROUTE_STATUS_LABEL: Record<RouteStatus, string> = { planned: 'Planned', started: 'On The Road', finished: 'Finished' };
export const STOP_STATUS_LABEL = { PENDING: 'To Deliver', DELIVERED: '✓ Delivered', FAILED: '✕ Failed' } as const;
export const SLOT_SHORT = { morning: 'Guaranteed morning', same_day: 'Same day', standard: 'Standard' } as const;
const KM = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
export const kmLabel = (metres: number) => `${KM.format(metres / 1000)} km`;
