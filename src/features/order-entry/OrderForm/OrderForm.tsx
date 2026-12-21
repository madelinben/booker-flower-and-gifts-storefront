import { useState, type FormEvent } from 'react';
import { createOrder, editOrder } from '~/data/Order/order-actions';
import type { OrderLine } from '~/data/Order/order-dal';
import { DELIVERY_SLOTS, SLOT_FEE_PENCE, SLOT_LABEL, type DeliverySlot } from '~/domain/delivery/delivery-rules';
import { pounds, todayIso } from '~/features/format';
import { ALERT, FIELD, LABEL, PRIMARY, TEXT_LINK } from '~/features/ui-classes';

export interface OrderableVariant { variantId: number; productName: string; label: string; pricePence: number }
export interface OrderFormValues {
  customerEmail: string; recipientName: string; recipientPhone: string; addressLine1: string; addressLine2: string;
  postcode: string; deliveryDate: string; slot: DeliverySlot; giftMessage: string;
}
type Line = { variantId: number; quantity: number };
const isSlot = (v: string): v is DeliverySlot => (DELIVERY_SLOTS as readonly string[]).includes(v);

/**
 * Create or edit an order. Prices always come from the catalogue on save. When editing, the items stay as they are
 * (with the prices they were sold at) unless "Replace items" is ticked.
 */
export function OrderForm({ variants, initial, editing, onDone }: {
  variants: OrderableVariant[];
  initial?: Partial<OrderFormValues>;
  editing?: { id: number; lines: OrderLine[] };
  onDone: (message: string) => void;
}) {
  const firstLine = (): Line => ({ variantId: variants[0]?.variantId ?? 0, quantity: 1 });
  const [lines, setLines] = useState<Line[]>([firstLine()]);
  const [replace, setReplace] = useState(!editing);
  const [slot, setSlot] = useState<DeliverySlot>(initial?.slot ?? 'standard');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const price = new Map(variants.map((v) => [v.variantId, v.pricePence]));
  const goods = replace
    ? lines.reduce((t, l) => t + (price.get(l.variantId) ?? 0) * l.quantity, 0)
    : (editing?.lines ?? []).reduce((t, l) => t + l.unitPricePence * l.quantity, 0);
  const id = editing ? `order-${editing.id}` : 'order-new';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const s = (k: string) => String(f.get(k) ?? '');
    const fields = {
      customerEmail: s('customerEmail'), recipientName: s('recipientName'), recipientPhone: s('recipientPhone'), addressLine1: s('addressLine1'),
      addressLine2: s('addressLine2'), postcode: s('postcode'), deliveryDate: s('deliveryDate'), slot, giftMessage: s('giftMessage'),
    };
    setBusy(true);
    setError('');
    try {
      if (editing) {
        const res = await editOrder({ data: { id: editing.id, ...fields, lines: replace ? lines : null } });
        if (res.error) setError(res.error);
        else onDone('Order saved.');
      } else {
        const res = await createOrder({ data: { ...fields, lines } });
        if (res.reference === null) setError(res.error ?? 'Could not save the order.');
        else { form.reset(); setLines([firstLine()]); onDone(`Order ${res.reference} added. It starts as Paid; mark it ready when it is made.`); }
      }
    } catch {
      setError('Could not save the order. Check the details and try again.');
    } finally {
      setBusy(false);
    }
  }

  const field = (name: keyof OrderFormValues, label: string, props: { required?: boolean; type?: string; placeholder?: string; wide?: boolean } = {}) => (
    <label className={`${LABEL} ${props.wide ? 'sm:col-span-2' : ''}`} htmlFor={`${id}-${name}`}>{label}
      <input id={`${id}-${name}`} name={name} type={props.type ?? 'text'} required={props.required} placeholder={props.placeholder} defaultValue={initial?.[name]} className={FIELD} />
    </label>
  );

  return (
    <form onSubmit={submit} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-2" aria-label={editing ? 'Edit order' : 'New order'}>
      {field('recipientName', 'Recipient', { required: true, placeholder: 'Luna Lovegood' })}
      {field('recipientPhone', 'Recipient Phone', { type: 'tel', placeholder: '0151 496 0123' })}
      {field('addressLine1', 'Address', { required: true, placeholder: 'The Rook House, Quibbler Close', wide: true })}
      {field('addressLine2', 'Address Line 2')}
      {field('postcode', 'Postcode', { required: true, placeholder: 'L16 4HP' })}
      <label className={LABEL} htmlFor={`${id}-deliveryDate`}>Delivery Date
        <input id={`${id}-deliveryDate`} name="deliveryDate" type="date" required min={editing ? undefined : todayIso()} defaultValue={initial?.deliveryDate ?? todayIso()} className={FIELD} />
      </label>
      <label className={LABEL} htmlFor={`${id}-slot`}>Delivery Slot
        <select id={`${id}-slot`} value={slot} onChange={(e) => isSlot(e.target.value) && setSlot(e.target.value)} className={FIELD}>{DELIVERY_SLOTS.map((v) => <option key={v} value={v}>{SLOT_LABEL[v]} ({pounds(SLOT_FEE_PENCE[v])})</option>)}</select>
      </label>
      <fieldset className="min-w-0 space-y-2 sm:col-span-2">
        <legend className={LABEL}>Items</legend>
        {editing && (
          <>
            <ul className="text-sm">{editing.lines.map((l, i) => <li key={i}>{l.quantity} × {l.productName} · {pounds(l.unitPricePence)}</li>)}</ul>
            <label className="flex min-h-10 items-center gap-2 text-sm" htmlFor={`${id}-replace`}>
              <input id={`${id}-replace`} type="checkbox" className="size-5" checked={replace} onChange={(e) => setReplace(e.target.checked)} />Replace items (re-priced from the catalogue)
            </label>
          </>
        )}
        {replace && lines.map((line, i) => (
          <div key={i} className="grid grid-cols-[1fr_4.5rem] items-end gap-2 sm:grid-cols-[1fr_5rem_auto]">
            <label className={LABEL} htmlFor={`${id}-item-${i}`}>Product
              <select id={`${id}-item-${i}`} value={line.variantId} onChange={(e) => setLines(lines.map((l, j) => (j === i ? { ...l, variantId: Number(e.target.value) } : l)))} className={FIELD}>
                {variants.map((v) => <option key={v.variantId} value={v.variantId}>{v.productName} · {v.label} · {pounds(v.pricePence)}</option>)}
              </select>
            </label>
            <label className={LABEL} htmlFor={`${id}-qty-${i}`}>Qty<input id={`${id}-qty-${i}`} type="number" min={1} max={20} value={line.quantity} onChange={(e) => setLines(lines.map((l, j) => (j === i ? { ...l, quantity: Math.max(1, Number(e.target.value) || 1) } : l)))} className={FIELD} /></label>
            {lines.length > 1 && <button type="button" className={`${TEXT_LINK} col-span-2 sm:col-span-1`} onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove<span className="sr-only"> item {i + 1}</span></button>}
          </div>
        ))}
        {replace && <button type="button" className={TEXT_LINK} onClick={() => setLines([...lines, firstLine()])}>Add Another Item</button>}
      </fieldset>
      <label className={`${LABEL} sm:col-span-2`} htmlFor={`${id}-giftMessage`}>Gift Message<textarea id={`${id}-giftMessage`} name="giftMessage" rows={2} maxLength={300} defaultValue={initial?.giftMessage} className={FIELD} /></label>
      {field('customerEmail', 'Customer Email (For Updates)', { required: true, type: 'email', placeholder: 'xeno@quibbler.test', wide: true })}
      <p className="text-sm sm:col-span-2">Total {pounds(goods + SLOT_FEE_PENCE[slot])} including {SLOT_LABEL[slot].toLowerCase()} delivery.</p>
      {error && <p role="alert" className={`${ALERT} sm:col-span-2`}>{error}</p>}
      <button disabled={busy || (replace && !variants.length)} className={`${PRIMARY} sm:col-span-2`}>{busy ? 'Saving…' : editing ? 'Save Order' : 'Add Order'}</button>
      {replace && !variants.length && <p className="text-sm sm:col-span-2">Publish a product first; orders are priced from published products.</p>}
    </form>
  );
}
