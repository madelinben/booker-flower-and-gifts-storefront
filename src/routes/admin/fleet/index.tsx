import { createFileRoute } from '@tanstack/react-router';
import { DemoOnly } from '~/features/demo-mode/DemoOnly/DemoOnly';
import { FleetPage } from '~/features/fleet-manage/FleetPage/FleetPage';

export const Route = createFileRoute('/admin/fleet/')({
  head: () => ({ meta: [{ title: 'Fleet | Booker Flowers & Gifts' }] }),
  component: () => <DemoOnly title="Fleet"><FleetPage /></DemoOnly>,
});
