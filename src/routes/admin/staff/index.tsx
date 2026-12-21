import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { DataTable } from '~/components/DataTable/DataTable';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { StaffLink } from '~/components/RecordLink/RecordLink';
import { fetchStaffList, saveStaff } from '~/data/Staff/staff-actions';
import type { StaffMember } from '~/data/Staff/staff-dal';
import { ROLE_LABEL } from '~/features/format';
import { ALERT, BUTTON, FIELD, LABEL, NOTICE, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/staff/')({
  head: () => ({ meta: [{ title: 'Staff | Booker Flowers & Gifts' }] }),
  loader: () => fetchStaffList(),
  component: Staff,
});

function Staff() {
  const staff = Route.useLoaderData();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const email = String(f.get('email')).trim().toLowerCase();
    if (staff.some((s) => s.email === email)) { setError('That person is already on the list. Open them to change their role.'); return; }
    try {
      await saveStaff({ data: { email, role: f.get('role') === 'admin' ? 'admin' : 'driver', active: true } });
      form.reset();
      setError('');
      setAdding(false);
      setMessage(`${email} can now sign in.`);
      await router.invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add them.');
    }
  }

  return (
    <section className="mt-6 space-y-4">
      <PageHeader title="Staff">
        <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className={adding ? BUTTON : PRIMARY}>{adding ? 'Close' : 'New Staff Member'}</button>
      </PageHeader>
      <p className="text-sm">Everyone signs in with their Google account. Drivers only see the day board and their routes.</p>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {adding && (
        <form onSubmit={add} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end" aria-label="New staff member">
          <label className={LABEL} htmlFor="staff-email">Google Email<input id="staff-email" name="email" type="email" required className={FIELD} /></label>
          <label className={LABEL} htmlFor="staff-role">Role<select id="staff-role" name="role" className={FIELD}><option value="driver">Driver</option><option value="admin">Admin</option></select></label>
          <button className={PRIMARY}>Add</button>
          {error && <p role="alert" className={`${ALERT} sm:col-span-3`}>{error}</p>}
        </form>
      )}
      <DataTable<StaffMember> caption="Staff" rows={staff} rowKey={(s) => s.email} empty="No staff yet. The bootstrap admin can always sign in."
        columns={[
          { key: 'email', label: 'Staff Member', render: (s) => <StaffLink email={s.email} /> },
          { key: 'role', label: 'Role', render: (s) => ROLE_LABEL[s.role] },
          { key: 'status', label: 'Status', render: (s) => (s.active ? 'Active' : 'Inactive') },
        ]}
      />
    </section>
  );
}
