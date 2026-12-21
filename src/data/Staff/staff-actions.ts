import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { deleteStaff, findStaff, listStaff, upsertStaff } from '~/data/Staff/staff-dal';
import { requireStaff } from '~/services/auth/current-staff';
import { getServerEnvironment } from '~/services/environment/server-environment';

export const fetchStaffList = createServerFn({ method: 'GET' }).handler(async () => {
  await requireStaff('admin');
  return listStaff(getServerEnvironment().DB);
});

export const fetchStaffMember = createServerFn({ method: 'GET' })
  .validator(z.object({ email: z.string().min(1).max(254) }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    return findStaff(getServerEnvironment().DB, data.email);
  });

export const saveStaff = createServerFn({ method: 'POST' })
  .validator(z.object({ email: z.email(), role: z.enum(['admin', 'driver']), active: z.boolean() }))
  .handler(async ({ data }) => {
    const me = await requireStaff('admin');
    if (me.email.toLowerCase() === data.email.toLowerCase() && (!data.active || data.role !== 'admin')) throw new Error('You cannot remove your own admin access.');
    await upsertStaff(getServerEnvironment().DB, data.email, data.role, data.active);
    return { ok: true };
  });

/** Removes sign-in access. Their past routes keep the email on record. */
export const removeStaff = createServerFn({ method: 'POST' })
  .validator(z.object({ email: z.string().min(1).max(254) }))
  .handler(async ({ data }) => {
    const me = await requireStaff('admin');
    if (me.email.toLowerCase() === data.email.toLowerCase()) return { error: 'You cannot delete yourself.' };
    await deleteStaff(getServerEnvironment().DB, data.email);
    return { error: null };
  });
