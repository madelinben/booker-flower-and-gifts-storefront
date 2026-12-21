import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { Ladybird } from '~/components/Ladybird';
import { IS_DEMO } from '~/features/demo-mode/is-demo';
import { guardRoute } from '~/services/auth/route-guard';

export const Route = createFileRoute('/driver')({
  beforeLoad: ({ location }) => guardRoute(location.pathname, 'driver', 'admin'),
  head: () => ({ meta: [{ title: 'Driver | Booker Flowers & Gifts' }] }),
  component: DriverLayout,
});

function DriverLayout() {
  const { staff } = Route.useRouteContext();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-3">
        <Link to="/driver" className="flex min-h-10 items-center gap-2 font-display text-xl font-extrabold uppercase"><Ladybird className="size-7" />Driver</Link>
        {IS_DEMO ? <p className="text-xs text-muted">{staff.email} · test user</p> : <form method="post" action="/auth/logout" className="text-xs text-muted">{staff.email} · <button className="min-h-10 underline">Sign out</button></form>}
      </div>
      <Outlet />
    </div>
  );
}
