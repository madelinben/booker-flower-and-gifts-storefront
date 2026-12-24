import { createFileRoute, notFound, useNavigate, useRouter } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { DetailList } from '~/components/DetailList/DetailList';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { fetchStaffMember, removeStaff, saveStaff } from '~/data/Staff/staff-actions';
import { IS_DEMO } from '~/features/demo-mode/is-demo';
import { DriverVan } from '~/features/fleet-manage/DriverVan/DriverVan';
import { ROLE_LABEL } from '~/features/format';
import { ALERT, DANGER, FIELD, LABEL, NOTICE, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/staff/$email')({
  loader: async ({ params }) => {
    const member = await fetchStaffMember({ data: { email: params.email } });
    if (!member) throw notFound();
    return member;
  },
  head: ({ params }) => ({ meta: [{ title: `${params.email} | Booker Flowers & Gifts` }] }),
  notFoundComponent: () => <p className="mt-6">This person is not on the staff list.</p>,
  component: StaffPage,
});

function StaffPage() {
  const member = Route.useLoaderData();
  const router = useRouter();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await saveStaff({ data: { email: member.email, role: f.get('role') === 'admin' ? 'admin' : 'driver', active: f.get('active') === 'on' } });
      setError('');
      setMessage('Saved.');
      await router.invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    }
  }
  async function remove() {
    const res = await removeStaff({ data: { email: member.email } });
    if (res.error) setError(res.error);
    else await navigate({ to: '/admin/staff' });
  }

  return (
    <section className="mt-6 space-y-6">
      <PageHeader title={<span className="break-all">{member.email}</span>} back={{ to: '/admin/staff', label: 'Staff' }} />
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {error && <p role="alert" className={ALERT}>{error}</p>}
      <DetailList items={[
        ['Role', ROLE_LABEL[member.role]],
        ['Status', member.active ? 'Active: can sign in' : 'Inactive: cannot sign in'],
        ['Van', IS_DEMO ? <DriverVan email={member.email} /> : 'Chosen when the van is loaded'],
        ['Signs In With', 'Google account'],
      ]} />
      <form key={`${member.role}-${member.active}`} onSubmit={save} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-[12rem_auto_auto] sm:items-end" aria-label="Edit staff member">
        <label className={LABEL} htmlFor="member-role">Role<select id="member-role" name="role" defaultValue={member.role} className={FIELD}><option value="driver">Driver</option><option value="admin">Admin</option></select></label>
        <label className="flex min-h-10 items-center gap-2 text-sm" htmlFor="member-active"><input id="member-active" name="active" type="checkbox" defaultChecked={member.active} className="size-5" />Active</label>
        <button className={PRIMARY}>Save</button>
      </form>
      <ConfirmButton label="Delete Staff Member" consequence={`${member.email} can no longer sign in and is taken off any van. Past routes keep their name.`} onConfirm={() => void remove()} className={DANGER} />
    </section>
  );
}
