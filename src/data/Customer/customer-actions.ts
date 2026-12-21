import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { getCustomer, listCustomers } from '~/data/Customer/customer-dal';
import { deleteOrders, listOrders, renameCustomer } from '~/data/Order/order-dal';
import { requireStaff } from '~/services/auth/current-staff';
import { getServerEnvironment } from '~/services/environment/server-environment';

export const fetchCustomers = createServerFn({ method: 'GET' }).handler(async () => {
  await requireStaff('admin');
  return listCustomers(getServerEnvironment().DB);
});

/** One customer (by email) with every order they placed. */
export const fetchCustomer = createServerFn({ method: 'GET' })
  .validator(z.object({ email: z.string().min(1).max(254) }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const db = getServerEnvironment().DB;
    const summary = await getCustomer(db, data.email);
    return summary ? { summary, orders: await listOrders(db, { customerEmail: data.email }) } : null;
  });

/** Correct or merge a customer email across all their orders. */
export const changeCustomerEmail = createServerFn({ method: 'POST' })
  .validator(z.object({ from: z.string().min(1).max(254), to: z.email() }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const to = data.to.toLowerCase();
    return { moved: await renameCustomer(getServerEnvironment().DB, data.from, to), email: to };
  });

/** Erase a customer: deletes their orders, except any on the road right now. */
export const removeCustomer = createServerFn({ method: 'POST' })
  .validator(z.object({ email: z.string().min(1).max(254) }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    const db = getServerEnvironment().DB;
    const deleted = await deleteOrders(db, { customerEmail: data.email });
    const kept = (await listOrders(db, { customerEmail: data.email })).length;
    return { deleted, kept };
  });
