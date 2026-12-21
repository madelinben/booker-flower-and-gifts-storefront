import { createFileRoute, notFound, useNavigate, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { DataTable } from '~/components/DataTable/DataTable';
import { DetailList } from '~/components/DetailList/DetailList';
import { PageHeader } from '~/components/PageHeader/PageHeader';
import { fetchAdminProduct, fetchCategories, removeProduct } from '~/data/Catalog/catalog-actions';
import type { Variant } from '~/data/Catalog/catalog-dal';
import { pounds } from '~/features/format';
import { ProductForm } from '~/features/product-manage/ProductForm/ProductForm';
import { BUTTON, DANGER, NOTICE, PRIMARY } from '~/features/ui-classes';

export const Route = createFileRoute('/admin/products/$slug')({
  loader: async ({ params }) => {
    const product = await fetchAdminProduct({ data: { slug: params.slug } });
    if (!product) throw notFound();
    return { product, categories: await fetchCategories() };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.product.name ?? 'Product'} | Booker Flowers & Gifts` }] }),
  notFoundComponent: () => <p className="mt-6">This product no longer exists.</p>,
  component: ProductPage,
});

function ProductPage() {
  const { product, categories } = Route.useLoaderData();
  const router = useRouter();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <section className="mt-6 space-y-6">
      <PageHeader title={product.name} back={{ to: '/admin/products', label: 'Products' }}>
        <span className="border-2 border-foreground px-2 py-0.5 text-xs font-bold uppercase">{product.published ? 'Published' : 'Draft'}</span>
      </PageHeader>
      {message && <p role="status" className={NOTICE}>{message}</p>}
      <DetailList items={[
        ['Id', <span translate="no">{product.slug}</span>],
        ['Category', categories.find((c) => c.slug === product.categorySlug)?.name ?? product.categorySlug],
        ['Description', product.description || 'None'],
        ['Image', product.imageUrl ? <a className="break-all underline" href={product.imageUrl}>{product.imageUrl}</a> : 'None'],
      ]} />
      <section aria-labelledby="sizes-title" className="space-y-2">
        <h2 id="sizes-title" className="text-2xl uppercase">Sizes</h2>
        <DataTable<Variant> caption="Sizes and prices" rows={product.variants} rowKey={(v) => v.id} empty="No sizes."
          columns={[
            { key: 'size', label: 'Size', render: (v) => v.label },
            { key: 'id', label: 'Variant Id', align: 'right', render: (v) => v.id },
            { key: 'price', label: 'Price', align: 'right', render: (v) => pounds(v.pricePence) },
          ]}
        />
      </section>
      <section aria-labelledby="change-title" className="space-y-3">
        <h2 id="change-title" className="text-2xl uppercase">Change Or Delete</h2>
        <button type="button" className={editing ? BUTTON : PRIMARY} aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Close Edit' : 'Edit Product'}</button>
        {editing && <ProductForm categories={categories} product={product} onSaved={async () => { setEditing(false); setMessage('Product saved.'); await router.invalidate(); }} />}
        <ConfirmButton label="Delete Product" consequence={`${product.name} and its sizes are deleted. Past orders keep their own copy of the name and price. Unpublish it instead to hide it for now.`}
          onConfirm={() => void removeProduct({ data: { slug: product.slug } }).then(() => navigate({ to: '/admin/products' }))} className={DANGER} />
      </section>
    </section>
  );
}
