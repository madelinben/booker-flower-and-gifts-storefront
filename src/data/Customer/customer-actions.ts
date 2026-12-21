import { createServerFn } from '@tanstack/react-start';
import { listCustomers } from '~/data/Customer/customer-dal';
import { requireStaff } from '~/services/auth/current-staff';
import { getServerEnvironment } from '~/services/environment/server-environment';

export const fetchCustomers = createServerFn({ method: 'GET' }).handler(async () => {
  await requireStaff('admin');
  return listCustomers(getServerEnvironment().DB);
});
