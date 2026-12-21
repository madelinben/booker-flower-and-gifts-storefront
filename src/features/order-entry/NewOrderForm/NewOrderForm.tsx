import { useState, type FormEvent } from 'react';
import { createOrder } from '~/data/Order/order-actions';
import { DELIVERY_SLOTS, SLOT_FEE_PENCE, SLOT_LABEL, type DeliverySlot } from '~/domain/delivery/delivery-rules';
import { pounds, todayIso } from '~/features/format';

export interface OrderableVariant { variantId: number; productName: string; label: string; pricePence: number }
const FIELD = 'mt-1 block min-h-10 w-full border-2 border-foreground bg-background px-2 text-sm';
const isSlot = (v: string): v is DeliverySlot => (DELIVERY_SLOTS as readonly string[]).includes(v);

/** Staff order entry for phone and walk-in orders. Prices come from the catalogue on save. */
export function NewOrderForm({ variants, onCreated }: { variants: OrderableVariant[]; onCreated: (reference: string) => void }) {
  const [lines, setLines] = useState<{ variantId: number; quantity: number }[]>([{ variantId: variants[0]?.variantId ?? 0, quantity: 1 }]);
  const [slot, setSlot] = useState<DeliverySlot>('standard');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const price = new Map(variants.map((v) => [v.variantId, v.pricePence]));
  const goods = lines.reduce((t, l) => t + (price.get(l.variantId) ?? 0) * l.quantity, 0);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const s = (k: string) => String(f.get(k) ?? '');
    setBusy(true);
    setError('');
    try {
      const res = await createOrder({ data: {
        customerEmail: s('customerEmail'), recipientName: s('recipientName'), recipientPhone: s('recipientPhone'), addressLine1: s('addressLine1'), addressLine2: s('addressLine2'),
        postcode: s('postcode'), deliveryDate: s('deliveryDate'), slot, giftMessage: s('giftMessage'), lines,
      } });
      if (res.reference === null) setError(res.error ?? 'Could not save the order.');
      else { form.reset(); setLines([{ variantId: variants[0]?.variantId ?? 0, quantity: 1 }]); onCreated(res.reference); }
    } catch {
      setError('Could not save the order. Check the details and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 border-2 border-foreground p-4 shadow-[4px_4px_0_var(--foreground)] sm:grid-cols-2" aria-labelledby="new-order-title">
      <h2 id="new-order-title" className="text-2xl uppercase sm:col-span-2">New Order</h2>
      <label className="text-xs font-bold uppercase" htmlFor="no-recipient">Recipient<input id="no-recipient" name="recipientName" required placeholder="Luna Lovegood" className={FIELD} /></label>
      <label className="text-xs font-bold uppercase" htmlFor="no-phone">Recipient Phone<input id="no-phone" name="recipientPhone" type="tel" placeholder="0151 496 0123" className={FIELD} /></label>
      <label className="text-xs font-bold uppercase sm:col-span-2" htmlFor="no-line1">Address<input id="no-line1" name="addressLine1" required placeholder="The Rook House, Quibbler Close" className={FIELD} /></label>
      <label className="text-xs font-bold uppercase" htmlFor="no-line2">Address Line 2<input id="no-line2" name="addressLine2" className={FIELD} /></label>
      <label className="text-xs font-bold uppercase" htmlFor="no-postcode">Postcode<input id="no-postcode" name="postcode" required placeholder="L16 4HP" className={FIELD} /></label>
      <label className="text-xs font-bold uppercase" htmlFor="no-date">Delivery Date<input id="no-date" name="deliveryDate" type="date" required min={todayIso()} defaultValue={todayIso()} className={FIELD} /></label>
      <label className="text-xs font-bold uppercase" htmlFor="no-slot">Delivery Slot
        <select id="no-slot" value={slot} onChange={(e) => isSlot(e.target.value) && setSlot(e.target.value)} className={FIELD}>{DELIVERY_SLOTS.map((v) => <option key={v} value={v}>{SLOT_LABEL[v]} ({pounds(SLOT_FEE_PENCE[v])})</option>)}</select>
      </label>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="text-xs font-bold uppercase">Items</legend>
        {lines.map((line, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 text-xs font-bold uppercase" htmlFor={`no-item-${i}`}>Product
              <select id={`no-item-${i}`} value={line.variantId} onChange={(e) => setLines(lines.map((l, j) => (j === i ? { ...l, variantId: Number(e.target.value) } : l)))} className={FIELD}>
                {variants.map((v) => <option key={v.variantId} value={v.variantId}>{v.productName} · {v.label} · {pounds(v.pricePence)}</option>)}
              </select>
            </label>
            <label className="w-20 text-xs font-bold uppercase" htmlFor={`no-qty-${i}`}>Qty<input id={`no-qty-${i}`} type="number" min={1} max={20} value={line.quantity} onChange={(e) => setLines(lines.map((l, j) => (j === i ? { ...l, quantity: Math.max(1, Number(e.target.value) || 1) } : l)))} className={FIELD} /></label>
            {lines.length > 1 && <button type="button" className="min-h-10 px-2 text-sm underline" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove<span className="sr-only"> item {i + 1}</span></button>}
          </div>
        ))}
        <button type="button" className="min-h-10 text-sm underline" onClick={() => setLines([...lines, { variantId: variants[0]?.variantId ?? 0, quantity: 1 }])}>Add Another Item</button>
      </fieldset>
      <label className="text-xs font-bold uppercase sm:col-span-2" htmlFor="no-message">Gift Message<textarea id="no-message" name="giftMessage" rows={2} maxLength={300} className={FIELD} /></label>
      <label className="text-xs font-bold uppercase sm:col-span-2" htmlFor="no-email">Customer Email (For Updates)<input id="no-email" name="customerEmail" type="email" required placeholder="xeno@quibbler.test" className={FIELD} /></label>
      <p className="text-sm sm:col-span-2">Total {pounds(goods + SLOT_FEE_PENCE[slot])} including {SLOT_LABEL[slot].toLowerCase()} delivery.</p>
      {error && <p role="alert" className="text-sm font-bold text-accent sm:col-span-2">{error}</p>}
      <button disabled={busy || !variants.length} className="min-h-11 border-2 border-foreground bg-primary px-4 text-sm font-bold text-primary-foreground uppercase disabled:opacity-50 sm:col-span-2">{busy ? 'Saving…' : 'Add Order'}</button>
      {!variants.length && <p className="text-sm sm:col-span-2">Publish a product first; orders are priced from published products.</p>}
    </form>
  );
}
