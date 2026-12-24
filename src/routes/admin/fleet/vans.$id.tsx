import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { DataTable } from '~/components/DataTable/DataTable';
import { DetailList } from '~/components/DetailList/DetailList';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { OrderLink, RouteLink, StaffLink } from '~/components/RecordLink/RecordLink';
import type { OrderDetail } from '~/data/Order/order-dal';
import type { DemoRoute } from '~/demo/demo-seed';
import { readDemo, useDemoRevision } from '~/demo/demo-store';
import { deleteVan, setVanDriver, vanDetail } from '~/demo/fleet';
import { VEHICLE_CLASS_LABEL } from '~/domain/route/driver-hours';
import { DemoOnly } from '~/features/demo-mode/DemoOnly/DemoOnly';
import { VanForm } from '~/features/fleet-manage/VanForm/VanForm';
import { todayIso } from '~/features/format';
import { StatusPill } from '~/features/order-dashboard/StatusPill/StatusPill';
import { ALERT, BUTTON, DANGER, FIELD, LABEL, NOTICE, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/fleet/vans/$id')({
  head: () => ({ meta: [{ title: 'Van | Booker Flowers & Gifts' }] }),
  component: () => <DemoOnly title="Van"><VanPage /></DemoOnly>,
});

const ROUTE_STATUS = { planned: 'Planned', started: 'On the road', finished: 'Finished' } as const;

function VanPage() {
  useDemoRevision();
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const detail = vanDetail(Number(id));
  if (!detail) return <p className="mt-6">This van no longer exists.</p>;
  const { van, routes, orders } = detail;
  const drivers = readDemo().staff.filter((m) => m.role === 'driver' && m.active);

  return (
    <section className="mt-6 space-y-6">
      <PageHeader title={van.name} back={{ to: '/admin/fleet', label: 'Fleet' }}>
        <span className="border-2 border-foreground px-2 py-0.5 text-xs font-bold uppercase">{van.active ? 'In use' : 'Not in use'}</span>
      </PageHeader>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {error && <p role="alert" className={ALERT}>{error}</p>}
      <DetailList items={[
        ['Registration', <span translate="no">{van.registration}</span>],
        ['Size', VEHICLE_CLASS_LABEL[van.vehicleClass]],
        ['Max Stops', van.capacity],
        ['Driver', van.driverEmail ? <StaffLink email={van.driverEmail} /> : 'None'],
      ]} />
      {van.active && (
        <label className={`${LABEL} max-w-sm`} htmlFor="van-driver">Driver Today
          <select id="van-driver" className={FIELD} value={van.driverEmail ?? ''} onChange={(e) => setError(setVanDriver(van.id, e.target.value || null, todayIso()) ?? '')}>
            <option value="">No driver</option>
            {drivers.map((d) => <option key={d.email} value={d.email}>{d.email}</option>)}
          </select>
        </label>
      )}

      <section aria-labelledby="routes-title" className="space-y-2">
        <h2 id="routes-title" className="text-2xl uppercase">Routes</h2>
        <DataTable<DemoRoute> caption={`Routes for ${van.name}`} rows={routes} rowKey={(r) => r.id} empty="No routes yet. Plan one from the day board."
          columns={[
            { key: 'id', label: 'Route', render: (r) => <RouteLink id={r.id}>Route {r.id}</RouteLink> },
            { key: 'date', label: 'Date', render: (r) => r.routeDate },
            { key: 'stops', label: 'Stops', align: 'right', render: (r) => r.items.filter((i) => i.type === 'stop').length },
            { key: 'status', label: 'Status', render: (r) => ROUTE_STATUS[r.status] },
          ]}
        />
      </section>

      <section aria-labelledby="orders-title" className="space-y-2">
        <h2 id="orders-title" className="text-2xl uppercase">Orders On This Van</h2>
        <DataTable<OrderDetail> caption={`Orders on ${van.name}`} rows={orders} rowKey={(o) => o.id} empty="No orders assigned."
          columns={[
            { key: 'ref', label: 'Order', render: (o) => <OrderLink id={o.id}><span translate="no">{o.externalRef}</span></OrderLink> },
            { key: 'date', label: 'Deliver', render: (o) => o.deliveryDate },
            { key: 'recipient', label: 'Recipient', render: (o) => o.recipientName },
            { key: 'postcode', label: 'Postcode', render: (o) => o.postcode },
            { key: 'status', label: 'Status', render: (o) => <StatusPill status={o.status} /> },
          ]}
        />
      </section>

      <section aria-labelledby="change-title" className="space-y-3">
        <h2 id="change-title" className="text-2xl uppercase">Change Or Delete</h2>
        <button type="button" className={editing ? BUTTON : PRIMARY} aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Close Edit' : 'Edit Van'}</button>
        {editing && <VanForm van={van} onSaved={() => { setEditing(false); setMessage('Van saved.'); }} />}
        <ConfirmButton label="Delete Van" consequence={`${van.name} is deleted with its planned routes; its orders go back to “not on a van”. Finished routes stay on record.`}
          onConfirm={() => { const problem = deleteVan(van.id); if (problem) setError(problem); else void navigate({ to: '/admin/fleet' }); }} className={DANGER} />
      </section>
    </section>
  );
}
