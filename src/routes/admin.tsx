import { createFileRoute, Outlet } from '@tanstack/react-router';
import { StaffBar } from '~/features/staff-nav/StaffBar/StaffBar';
import { guardRoute } from '~/services/auth/route-guard';

export const Route = createFileRoute('/admin')({
  beforeLoad: ({ location }) => guardRoute(location.pathname, 'admin'),
  head: () => ({ meta: [{ title: 'Admin | Booker Flowers & Gifts' }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const { staff } = Route.useRouteContext();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <StaffBar staff={staff} />
      <Outlet />
    </div>
  );
}
