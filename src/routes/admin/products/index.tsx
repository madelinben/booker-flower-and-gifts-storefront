import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { DataTable } from '~/components/DataTable/DataTable';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { ProductLink } from '~/components/RecordLink/RecordLink';
import { fetchAdminProducts, fetchCategories } from '~/data/Catalog/catalog-actions';
import type { Product } from '~/data/Catalog/catalog-dal';
import { pounds } from '~/features/format';
import { ProductForm } from '~/features/product-manage/ProductForm/ProductForm';
import { BUTTON, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/products/')({
  head: () => ({ meta: [{ title: 'Products | Booker Flowers & Gifts' }] }),
  loader: async () => ({ products: await fetchAdminProducts(), categories: await fetchCategories() }),
  component: Products,
});

function Products() {
  const { products, categories } = Route.useLoaderData();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const category = new Map(categories.map((c) => [c.slug, c.name]));
  return (
    <section className="mt-6 space-y-4">
      <PageHeader title="Products">
        <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className={adding ? BUTTON : PRIMARY}>{adding ? 'Close' : 'New Product'}</button>
      </PageHeader>
      {adding && <ProductForm categories={categories} onSaved={(slug) => void navigate({ to: '/admin/products/$slug', params: { slug } })} />}
      <DataTable<Product> caption="Products" rows={products} rowKey={(p) => p.slug} empty="No products yet."
        columns={[
          { key: 'name', label: 'Product', render: (p) => <ProductLink slug={p.slug}>{p.name}</ProductLink> },
          { key: 'id', label: 'Id', render: (p) => <span translate="no">{p.slug}</span> },
          { key: 'category', label: 'Category', render: (p) => category.get(p.categorySlug) ?? p.categorySlug },
          { key: 'from', label: 'From', align: 'right', render: (p) => pounds(p.fromPence) },
          { key: 'status', label: 'Status', render: (p) => (p.published ? 'Published' : 'Draft') },
        ]}
      />
    </section>
  );
}
