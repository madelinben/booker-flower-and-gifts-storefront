import { createFileRoute, redirect } from '@tanstack/react-router';
import { fetchStaff } from '~/data/Staff/fetch-staff';

/** No public site: drivers land on their day, everyone else on the admin dashboard (which signs them in if needed). */
export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const staff = await fetchStaff();
    throw redirect({ to: staff?.role === 'driver' ? '/driver' : '/admin' });
  },
});
