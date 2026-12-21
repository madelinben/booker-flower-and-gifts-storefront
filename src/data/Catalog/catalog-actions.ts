import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { deleteProduct, getProduct, listCategories, listOrderableVariants, listProducts, saveProduct } from '~/data/Catalog/catalog-dal';
import { requireStaff } from '~/services/auth/current-staff';
import { getServerEnvironment } from '~/services/environment/server-environment';

export const fetchCategories = createServerFn({ method: 'GET' }).handler(() => listCategories(getServerEnvironment().DB));

export const fetchAdminProducts = createServerFn({ method: 'GET' }).handler(async () => {
  await requireStaff('admin');
  return listProducts(getServerEnvironment().DB, { includeUnpublished: true });
});

export const fetchAdminProduct = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    return getProduct(getServerEnvironment().DB, data.slug, true);
  });

const productInput = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'lowercase letters, numbers and dashes').max(60),
  name: z.string().min(1),
  description: z.string(),
  categorySlug: z.string().min(1),
  imageUrl: z.string().url().nullable(),
  published: z.boolean(),
  variants: z.array(z.object({ label: z.string().min(1), pricePence: z.number().int().nonnegative() })).min(1),
});

export const saveAdminProduct = createServerFn({ method: 'POST' })
  .validator(productInput)
  .handler(async ({ data }) => {
    await requireStaff('admin');
    await saveProduct(getServerEnvironment().DB, data);
    return { ok: true };
  });

export const fetchOrderableVariants = createServerFn({ method: 'GET' }).handler(async () => {
  await requireStaff('admin');
  return listOrderableVariants(getServerEnvironment().DB);
});

export const removeProduct = createServerFn({ method: 'POST' })
  .validator(z.object({ slug: z.string().min(1).max(60) }))
  .handler(async ({ data }) => {
    await requireStaff('admin');
    await deleteProduct(getServerEnvironment().DB, data.slug);
    return { ok: true };
  });
