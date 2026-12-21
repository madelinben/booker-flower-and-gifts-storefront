import type { Category, Product, ProductDetail, ProductInput } from '~/data/Catalog/catalog-dal';
import { readDemo, updateDemo } from '~/demo/demo-store';

/** Demo build replacement for `~/data/Catalog/catalog-actions` (same exports), backed by in-browser test data. */
const toProduct = ({ variants, ...p }: ProductDetail): Product => ({ ...p, fromPence: variants.length ? Math.min(...variants.map((v) => v.pricePence)) : 0 });
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export const fetchCategories = async (): Promise<Category[]> => readDemo().categories;

export const fetchProducts = async ({ data }: { data: { category?: string } }): Promise<Product[]> =>
  readDemo().products.filter((p) => p.published && (!data.category || p.categorySlug === data.category)).map(toProduct).sort(byName);

export const fetchProduct = async ({ data }: { data: { slug: string } }): Promise<ProductDetail | null> =>
  readDemo().products.find((p) => p.slug === data.slug && p.published) ?? null;

export const fetchAdminProducts = async (): Promise<Product[]> => readDemo().products.map(toProduct).sort(byName);

export const fetchAdminProduct = async ({ data }: { data: { slug: string } }): Promise<ProductDetail | null> =>
  readDemo().products.find((p) => p.slug === data.slug) ?? null;

export const saveAdminProduct = async ({ data }: { data: ProductInput }) =>
  updateDemo((state, takeId) => {
    const product: ProductDetail = { ...data, fromPence: 0, variants: data.variants.map((v) => ({ id: takeId(), ...v })) };
    product.fromPence = toProduct(product).fromPence;
    state.products = [...state.products.filter((p) => p.slug !== data.slug), product];
    return { ok: true };
  });
