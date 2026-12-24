import { useState, type FormEvent } from 'react';
import { fetchAdminProduct, saveAdminProduct } from '~/data/Catalog/catalog-actions';
import type { Category, ProductDetail } from '~/data/Catalog/catalog-dal';
import { ALERT, FIELD, LABEL, PRIMARY, TEXT_LINK } from '~/features/ui-classes';

type Size = { label: string; price: string };
const toSlug = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Create or edit a product and its sizes. The slug (its id in links) is fixed once created. */
export function ProductForm({ categories, product, onSaved }: { categories: Category[]; product?: ProductDetail; onSaved: (slug: string) => void }) {
  const [name, setName] = useState(product?.name ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [sizes, setSizes] = useState<Size[]>(product?.variants.map((v) => ({ label: v.label, price: (v.pricePence / 100).toFixed(2) })) ?? [{ label: 'Standard', price: '45.00' }]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const id = product ? `product-${product.slug}` : 'product-new';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const variants = sizes.map((s) => ({ label: s.label.trim(), pricePence: Math.round(Number(s.price) * 100) }));
    if (variants.some((v) => !v.label || !Number.isFinite(v.pricePence) || v.pricePence < 0)) { setError('Every size needs a name and a price.'); return; }
    const finalSlug = product?.slug ?? (slug || toSlug(name));
    if (finalSlug === 'new' || !finalSlug) { setError('Choose a different web address name.'); return; }
    const imageUrl = String(f.get('imageUrl') ?? '').trim();
    setBusy(true);
    setError('');
    try {
      if (!product && (await fetchAdminProduct({ data: { slug: finalSlug } }))) { setError(`A product with the id “${finalSlug}” already exists.`); return; }
      await saveAdminProduct({ data: { slug: finalSlug, name, description: String(f.get('description') ?? ''), categorySlug: String(f.get('categorySlug')), imageUrl: imageUrl || null, published: f.get('published') === 'on', variants } });
      onSaved(finalSlug);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the product.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-2" aria-label={product ? `Edit ${product.name}` : 'New product'}>
      <label className={LABEL} htmlFor={`${id}-name`}>Name<input id={`${id}-name`} required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} /></label>
      <label className={LABEL} htmlFor={`${id}-slug`}>Id (Web Address)
        <input id={`${id}-slug`} value={product?.slug ?? slug} placeholder={toSlug(name) || 'herbology-hand-tied'} readOnly={Boolean(product)} onChange={(e) => setSlug(toSlug(e.target.value))} className={`${FIELD} ${product ? 'bg-foreground/5' : ''}`} aria-describedby={`${id}-slug-hint`} />
        <span id={`${id}-slug-hint`} className="mt-1 block font-normal normal-case">{product ? 'Fixed once created.' : 'Lowercase letters, numbers and dashes. Left blank, it comes from the name.'}</span>
      </label>
      <label className={`${LABEL} sm:col-span-2`} htmlFor={`${id}-description`}>Description<textarea id={`${id}-description`} name="description" rows={3} maxLength={1000} defaultValue={product?.description} className={FIELD} /></label>
      <label className={LABEL} htmlFor={`${id}-category`}>Category
        <select id={`${id}-category`} name="categorySlug" defaultValue={product?.categorySlug ?? categories[0]?.slug} className={FIELD}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
      </label>
      <label className={LABEL} htmlFor={`${id}-image`}>Image URL<input id={`${id}-image`} name="imageUrl" type="url" defaultValue={product?.imageUrl ?? ''} className={FIELD} /></label>
      <fieldset className="min-w-0 space-y-2 sm:col-span-2">
        <legend className={LABEL}>Sizes And Prices</legend>
        {sizes.map((s, i) => (
          <div key={i} className="grid grid-cols-[1fr_6rem] items-end gap-2 sm:grid-cols-[1fr_7rem_auto]">
            <label className={LABEL} htmlFor={`${id}-size-${i}`}>Size<input id={`${id}-size-${i}`} required maxLength={40} value={s.label} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={FIELD} /></label>
            <label className={LABEL} htmlFor={`${id}-price-${i}`}>Price £<input id={`${id}-price-${i}`} required inputMode="decimal" pattern="\d+(\.\d{1,2})?" value={s.price} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} className={`${FIELD} text-right tabular-nums`} /></label>
            {sizes.length > 1 && <button type="button" className={`${TEXT_LINK} col-span-2 sm:col-span-1`} onClick={() => setSizes(sizes.filter((_, j) => j !== i))}>Remove<span className="sr-only"> size {s.label}</span></button>}
          </div>
        ))}
        <button type="button" className={TEXT_LINK} onClick={() => setSizes([...sizes, { label: '', price: '' }])}>Add Size</button>
      </fieldset>
      <label className="flex min-h-10 items-center gap-2 text-sm sm:col-span-2" htmlFor={`${id}-published`}><input id={`${id}-published`} name="published" type="checkbox" defaultChecked={product?.published ?? true} className="size-5" />Published (staff can add it to orders)</label>
      {error && <p role="alert" className={`${ALERT} sm:col-span-2`}>{error}</p>}
      <button disabled={busy} className={`${PRIMARY} sm:col-span-2`}>{busy ? 'Saving…' : product ? 'Save Product' : 'Add Product'}</button>
    </form>
  );
}
