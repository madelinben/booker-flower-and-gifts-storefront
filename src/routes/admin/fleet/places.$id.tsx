import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { DataTable } from '~/components/DataTable/DataTable';
import { DetailList } from '~/components/DetailList/DetailList';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { RouteLink, VanLink } from '~/components/RecordLink/RecordLink';
import type { DemoRoute } from '~/demo/demo-seed';
import { readDemo, useDemoRevision } from '~/demo/demo-store';
import { deletePlace, routesUsingPlace, setOffice } from '~/demo/fleet';
import { DemoOnly } from '~/features/demo-mode/DemoOnly/DemoOnly';
import { PLACE_KIND_LABEL, PlaceForm } from '~/features/fleet-manage/PlaceForm/PlaceForm';
import { ALERT, BUTTON, DANGER, NOTICE, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/fleet/places/$id')({
  head: () => ({ meta: [{ title: 'Place | Booker Flowers & Gifts' }] }),
  component: () => <DemoOnly title="Place"><PlacePage /></DemoOnly>,
});

function PlacePage() {
  useDemoRevision();
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const s = readDemo();
  const place = s.places.find((p) => p.id === Number(id));
  if (!place) return <p className="mt-6">This place no longer exists.</p>;
  const isOffice = place.id === s.officePlaceId;
  const routes = routesUsingPlace(place.id);
  const vanName = new Map(s.vans.map((v) => [v.id, v.name]));

  return (
    <section className="mt-6 space-y-6">
      <PageHeader title={place.label} back={{ to: '/admin/fleet', label: 'Fleet' }}>
        {!isOffice && <button type="button" className={PRIMARY} onClick={() => { setOffice(place.id); setMessage(`${place.label} is now the main office.`); }}>Make Main Office</button>}
      </PageHeader>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      {error && <p role="alert" className={ALERT}>{error}</p>}
      <DetailList items={[
        ['Type', isOffice ? 'Main office (routes start and end here by default)' : PLACE_KIND_LABEL[place.kind]],
        ['Latitude, Longitude', <span className="tabular-nums">{place.lat.toFixed(5)}, {place.lng.toFixed(5)}</span>],
      ]} />
      <section aria-labelledby="routes-title" className="space-y-2">
        <h2 id="routes-title" className="text-2xl uppercase">Routes Using It</h2>
        <DataTable<DemoRoute> caption={`Routes using ${place.label}`} rows={routes} rowKey={(r) => r.id} empty="No routes use this place."
          columns={[
            { key: 'id', label: 'Route', render: (r) => <RouteLink id={r.id}>Route {r.id}</RouteLink> },
            { key: 'van', label: 'Van', render: (r) => <VanLink id={r.vanId}>{vanName.get(r.vanId) ?? `Van ${r.vanId}`}</VanLink> },
            { key: 'date', label: 'Date', render: (r) => r.routeDate },
            { key: 'use', label: 'Used As', render: (r) => [r.startPlaceId === place.id && 'Start', r.endPlaceId === place.id && 'End', r.items.some((i) => i.type === 'break' && i.placeId === place.id) && 'Break'].filter(Boolean).join(', ') },
          ]}
        />
      </section>
      <section aria-labelledby="change-title" className="space-y-3">
        <h2 id="change-title" className="text-2xl uppercase">Change Or Delete</h2>
        <button type="button" className={editing ? BUTTON : PRIMARY} aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Close Edit' : 'Edit Place'}</button>
        {editing && <PlaceForm place={place} onSaved={() => { setEditing(false); setMessage('Place saved.'); }} />}
        <ConfirmButton label="Delete Place" consequence={`${place.label} is removed from saved places.`}
          onConfirm={() => { const problem = deletePlace(place.id); if (problem) setError(problem); else void navigate({ to: '/admin/fleet' }); }} className={DANGER} />
      </section>
    </section>
  );
}
