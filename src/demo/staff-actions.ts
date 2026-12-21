import type { StaffMember, StaffRole } from '~/data/Staff/staff-dal';
import { DEMO_USER } from '~/demo/demo-seed';
import { readDemo, updateDemo } from '~/demo/demo-store';

/** Demo build replacement for `~/data/Staff/staff-actions` (same exports). */
export const fetchStaffList = async (): Promise<StaffMember[]> =>
  [...readDemo().staff].sort((a, b) => a.role.localeCompare(b.role) || a.email.localeCompare(b.email));

export const saveStaff = async ({ data }: { data: { email: string; role: StaffRole; active: boolean } }) => {
  if (data.email.toLowerCase() === DEMO_USER.email && !data.active) throw new Error('You cannot deactivate yourself.');
  updateDemo((state) => {
    const email = data.email.toLowerCase();
    state.staff = [...state.staff.filter((s) => s.email !== email), { email, role: data.role, active: data.active }];
  });
  return { ok: true };
};
