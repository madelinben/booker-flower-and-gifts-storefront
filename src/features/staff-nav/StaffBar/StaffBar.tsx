import { Link } from '@tanstack/react-router';
import type { StaffMember } from '~/data/Staff/staff-dal';
import { IS_DEMO } from '~/features/demo-mode/is-demo';

type NavTo = '/admin' | '/admin/orders' | '/admin/customers' | '/admin/products' | '/admin/import' | '/admin/fleet' | '/admin/staff' | '/driver';
const ADMIN_LINKS: readonly (readonly [NavTo, string])[] = [
  ['/admin', 'Today'], ['/admin/orders', 'Orders'], ['/admin/customers', 'Customers'], ['/admin/products', 'Products'],
  ['/admin/import', 'Import CSV'], ['/admin/fleet', 'Fleet'], ['/admin/staff', 'Staff'],
];
const DRIVER_LINK = ['/driver', 'Day Board'] as const;

/** The one sub-header for admin and driver pages. Drivers only see the links they may open. */
export function StaffBar({ staff }: { staff: StaffMember }) {
  const links = staff.role === 'admin' ? [...ADMIN_LINKS, DRIVER_LINK] : [DRIVER_LINK];
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b-2 border-foreground pb-3">
      <nav aria-label="Sections" className="-mx-1 flex flex-wrap gap-1 text-sm font-bold uppercase">
        {links.map(([to, label]) => (
          <Link key={to} to={to} className="min-h-10 content-center border-2 border-transparent px-2" activeOptions={{ exact: to === '/admin' }} activeProps={{ className: 'border-foreground! bg-foreground text-background' }}>{label}</Link>
        ))}
      </nav>
      {IS_DEMO ? <p className="min-w-0 text-xs break-all">{staff.email} · test user</p> : (
        <form method="post" action="/auth/logout" className="min-w-0 text-xs break-all">{staff.email} · <button className="min-h-10 underline">Sign Out</button></form>
      )}
    </div>
  );
}
