import type { StaffMember, StaffRole } from '~/data/Staff/staff-dal';
import { DEMO_USER } from '~/demo/demo-seed';
import { readDemo, updateDemo } from '~/demo/demo-store';

/** Demo build replacement for `~/data/Staff/staff-actions` (same exports). */
export const fetchStaffList = async (): Promise<StaffMember[]> =>
  [...readDemo().staff].sort((a, b) => a.role.localeCompare(b.role) || a.email.localeCompare(b.email));

export const fetchStaffMember = async ({ data }: { data: { email: string } }): Promise<StaffMember | null> =>
  readDemo().staff.find((s) => s.email === data.email.toLowerCase()) ?? null;

export const saveStaff = async ({ data }: { data: { email: string; role: StaffRole; active: boolean } }) => {
  if (data.email.toLowerCase() === DEMO_USER.email && (!data.active || data.role !== 'admin')) throw new Error('You cannot remove your own admin access.');
  updateDemo((state) => {
    const email = data.email.toLowerCase();
    state.staff = [...state.staff.filter((s) => s.email !== email), { email, role: data.role, active: data.active }];
    // An inactive driver or an admin cannot keep driving a van.
    if (!data.active || data.role !== 'driver') for (const v of state.vans) if (v.driverEmail === email) v.driverEmail = null;
  });
  return { ok: true };
};

export const removeStaff = async ({ data }: { data: { email: string } }) => {
  const email = data.email.toLowerCase();
  if (email === DEMO_USER.email) return { error: 'You cannot delete yourself.' };
  updateDemo((state) => {
    state.staff = state.staff.filter((s) => s.email !== email);
    for (const v of state.vans) if (v.driverEmail === email) v.driverEmail = null;
  });
  return { error: null };
};
