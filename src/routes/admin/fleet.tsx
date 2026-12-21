import { createFileRoute } from '@tanstack/react-router';
import { IS_DEMO } from '~/features/demo-mode/is-demo';
import { FleetPage } from '~/features/fleet-manage/FleetPage/FleetPage';

export const Route = createFileRoute('/admin/fleet')({
  head: () => ({ meta: [{ title: 'Fleet | Booker Flowers & Gifts' }] }),
  component: Fleet,
});

/** Vans, drivers and saved places. Demo build only for now: the Worker needs D1 tables for vans and places first (docs/ARCHITECTURE.md). */
function Fleet() {
  if (IS_DEMO) return <FleetPage />;
  return (
    <section className="mt-6 max-w-prose">
      <h1 className="text-4xl">Fleet</h1>
      <p className="mt-3">Fleet management is in the demo build first. It arrives here once vans and saved places have their own database tables.</p>
    </section>
  );
}
