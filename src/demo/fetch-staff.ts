import type { StaffMember } from '~/data/Staff/staff-dal';
import { DEMO_USER } from '~/demo/demo-seed';

/** Demo build replacement for `~/data/Staff/fetch-staff`: everyone is the demo admin, so no sign-in is needed. */
export const fetchStaff = async (): Promise<StaffMember | null> => DEMO_USER;
