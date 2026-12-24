import { useState } from 'react';
import { DataTable } from '~/components/DataTable/DataTable';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { PlaceLink, StaffLink, VanLink } from '~/components/RecordLink/RecordLink';
import type { SavedPlace, Van } from '~/demo/demo-seed';
import { readDemo, useDemoRevision } from '~/demo/demo-store';
import { VEHICLE_CLASS_LABEL } from '~/domain/route/driver-hours';
import { PLACE_KIND_LABEL, PlaceForm } from '~/features/fleet-manage/PlaceForm/PlaceForm';
import { VanForm } from '~/features/fleet-manage/VanForm/VanForm';
import { BUTTON, NOTICE, PRIMARY } from '~/features/ui-classes';

/** Demo fleet list: vans, drivers and saved places. Each name opens its own page to edit or delete it. */
export function FleetPage() {
  useDemoRevision();
  const s = readDemo();
  const [adding, setAdding] = useState<'van' | 'place' | null>(null);
  const [message, setMessage] = useState('');
  const drivers = s.staff.filter((m) => m.role === 'driver');
  const toggle = (what: 'van' | 'place') => setAdding(adding === what ? null : what);

  return (
    <section className="mt-6 space-y-8">
      <PageHeader title="Fleet" />
      {message && <p role="status" className={NOTICE}>{message}</p>}

      <section aria-labelledby="vans-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="vans-title" className="text-2xl uppercase">Vans</h2>
          <button type="button" className={adding === 'van' ? BUTTON : PRIMARY} aria-expanded={adding === 'van'} onClick={() => toggle('van')}>{adding === 'van' ? 'Close' : 'New Van'}</button>
        </div>
        {adding === 'van' && <VanForm onSaved={() => { setAdding(null); setMessage('Van added.'); }} />}
        <DataTable<Van> caption="Vans" rows={s.vans} rowKey={(v) => v.id} empty="No vans yet."
          columns={[
            { key: 'name', label: 'Van', render: (v) => <VanLink id={v.id}>{v.name}</VanLink> },
            { key: 'reg', label: 'Registration', render: (v) => <span translate="no">{v.registration}</span> },
            { key: 'size', label: 'Size', render: (v) => VEHICLE_CLASS_LABEL[v.vehicleClass] },
            { key: 'stops', label: 'Max Stops', align: 'right', render: (v) => v.capacity },
            { key: 'driver', label: 'Driver', render: (v) => (v.driverEmail ? <StaffLink email={v.driverEmail} /> : 'None') },
            { key: 'active', label: 'In Use', render: (v) => (v.active ? 'Yes' : 'No') },
          ]}
        />
        <p className="text-xs">Size decides the rules: GB domestic drivers’ hours up to 3.5 t; assimilated rules, tachograph and the HGV walkaround check over 3.5 t.</p>
      </section>

      <section aria-labelledby="drivers-title" className="space-y-3">
        <h2 id="drivers-title" className="text-2xl uppercase">Drivers</h2>
        <DataTable caption="Drivers" rows={drivers} rowKey={(d) => d.email} empty="No drivers yet. Add them in Staff."
          columns={[
            { key: 'email', label: 'Driver', render: (d) => <StaffLink email={d.email} /> },
            { key: 'van', label: 'Van', render: (d) => { const v = s.vans.find((x) => x.driverEmail === d.email); return v ? <VanLink id={v.id}>{v.name}</VanLink> : 'No van'; } },
            { key: 'active', label: 'Status', render: (d) => (d.active ? 'Active' : 'Inactive') },
          ]}
        />
      </section>

      <section aria-labelledby="places-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="places-title" className="text-2xl uppercase">Saved Places</h2>
          <button type="button" className={adding === 'place' ? BUTTON : PRIMARY} aria-expanded={adding === 'place'} onClick={() => toggle('place')}>{adding === 'place' ? 'Close' : 'New Place'}</button>
        </div>
        <p className="text-sm">Routes start and finish at the main office unless you choose another place on the route. Lunch stops appear when adding a break.</p>
        {adding === 'place' && <PlaceForm onSaved={() => { setAdding(null); setMessage('Place added.'); }} />}
        <DataTable<SavedPlace> caption="Saved places" rows={s.places} rowKey={(p) => p.id} empty="No saved places."
          columns={[
            { key: 'name', label: 'Place', render: (p) => <PlaceLink id={p.id}>{p.label}</PlaceLink> },
            { key: 'kind', label: 'Type', render: (p) => (p.id === s.officePlaceId ? 'Main office' : PLACE_KIND_LABEL[p.kind]) },
            { key: 'where', label: 'Lat, Lng', align: 'right', render: (p) => `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}` },
          ]}
        />
      </section>
    </section>
  );
}
