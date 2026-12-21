import { z } from 'zod';
import { DELIVERY_SLOTS, isDeliverablePostcode, isSlotAvailable, SLOT_FEE_PENCE, SLOT_LABEL, type DeliverySlot } from '~/domain/delivery/delivery-rules';
import type { CsvOrder } from '~/domain/order/csv-orders';
import type { OrderStatus } from '~/domain/order/order-status';

const lineInput = z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) });
const orderFields = {
  customerEmail: z.email(),
  recipientName: z.string().trim().min(1).max(100),
  recipientPhone: z.string().trim().max(30).default(''),
  addressLine1: z.string().trim().min(1).max(120),
  addressLine2: z.string().trim().max(120).default(''),
  postcode: z.string().trim().min(5).max(9),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(DELIVERY_SLOTS),
  giftMessage: z.string().trim().max(300).default(''),
};

/** An order typed in by staff (phone, walk-in, email). Prices come from the catalogue, never the form. */
export const manualOrderSchema = z.object({ ...orderFields, lines: z.array(lineInput).min(1).max(30) });
export type ManualOrderInput = z.infer<typeof manualOrderSchema>;

/** Editing an order: `lines` null keeps the items (and their prices) as they are; a list replaces and re-prices them. */
export const orderEditSchema = z.object({ id: z.number().int().positive(), ...orderFields, lines: z.array(lineInput).min(1).max(30).nullable() });
export type OrderEditInput = z.infer<typeof orderEditSchema>;

export interface CataloguePrice { productName: string; label: string; pricePence: number }
export interface PricedLine { productName: string; quantity: number; unitPricePence: number }
type Now = { date: string; hour: number; weekday: number };

/** Orders can be changed until they leave on a van, and deleted unless they are on the road right now. */
export const EDITABLE_STATUSES: readonly OrderStatus[] = ['PAID', 'PREPARING', 'READY'];
export const canEditOrder = (status: OrderStatus) => EDITABLE_STATUSES.includes(status);
export const canDeleteOrder = (status: OrderStatus) => status !== 'OUT_FOR_DELIVERY';

function checkDelivery(postcode: string, slot: DeliverySlot, date: string, now: Now, checkSlot: boolean): string | null {
  if (!isDeliverablePostcode(postcode)) return 'We only deliver to Liverpool postcodes L1–L8, L11–L19, L24–L28, L36 and L70.';
  if (checkSlot && !isSlotAvailable(slot, date, now)) return `${SLOT_LABEL[slot]} delivery is not available for that date or time.`;
  return null;
}

function priceLines(input: { variantId: number; quantity: number }[], prices: Map<number, CataloguePrice>): PricedLine[] | null {
  const lines: PricedLine[] = [];
  for (const l of input) {
    const price = prices.get(l.variantId);
    if (!price) return null;
    lines.push({ productName: `${price.productName} (${price.label})`, quantity: l.quantity, unitPricePence: price.pricePence });
  }
  return lines;
}

const goodsTotal = (lines: PricedLine[]) => lines.reduce((sum, l) => sum + l.quantity * l.unitPricePence, 0);

/** Validate delivery rules and price the lines; returns an order ready to insert, or why not. */
export function buildManualOrder(input: ManualOrderInput, prices: Map<number, CataloguePrice>, externalRef: string, now: Now): { order: CsvOrder } | { error: string } {
  const problem = checkDelivery(input.postcode, input.slot, input.deliveryDate, now, true);
  if (problem) return { error: problem };
  const lines = priceLines(input.lines, prices);
  if (!lines) return { error: 'One of the products is no longer available.' };
  return {
    order: {
      externalRef, customerEmail: input.customerEmail, recipientName: input.recipientName, recipientPhone: input.recipientPhone,
      addressLine1: input.addressLine1, addressLine2: input.addressLine2, city: 'Liverpool', postcode: input.postcode.toUpperCase(),
      deliveryDate: input.deliveryDate, slot: input.slot, giftMessage: input.giftMessage, lines, totalPence: goodsTotal(lines) + SLOT_FEE_PENCE[input.slot],
    },
  };
}

export interface OrderChanges {
  customerEmail: string; recipientName: string; recipientPhone: string; addressLine1: string; addressLine2: string; postcode: string;
  deliveryDate: string; slot: DeliverySlot; giftMessage: string; lines: PricedLine[]; totalPence: number;
  /** Address moved: forget the old map position so it is geocoded again. */
  clearLocation: boolean;
}

/** Check an edit against the current order. The slot cut-off only applies when the date or slot changes. */
export function buildOrderEdit(
  input: OrderEditInput,
  current: { status: OrderStatus; postcode: string; addressLine1: string; deliveryDate: string; slot: DeliverySlot; lines: PricedLine[] },
  prices: Map<number, CataloguePrice>,
  now: Now,
): { changes: OrderChanges } | { error: string } {
  if (!canEditOrder(current.status)) return { error: 'This order has left on a van, so it can no longer be changed.' };
  const moved = input.deliveryDate !== current.deliveryDate || input.slot !== current.slot;
  const problem = checkDelivery(input.postcode, input.slot, input.deliveryDate, now, moved);
  if (problem) return { error: problem };
  const lines = input.lines === null ? current.lines : priceLines(input.lines, prices);
  if (!lines) return { error: 'One of the products is no longer available.' };
  const postcode = input.postcode.toUpperCase();
  return {
    changes: {
      customerEmail: input.customerEmail.toLowerCase(), recipientName: input.recipientName, recipientPhone: input.recipientPhone,
      addressLine1: input.addressLine1, addressLine2: input.addressLine2, postcode, deliveryDate: input.deliveryDate, slot: input.slot,
      giftMessage: input.giftMessage, lines, totalPence: goodsTotal(lines) + SLOT_FEE_PENCE[input.slot],
      clearLocation: postcode !== current.postcode.toUpperCase() || input.addressLine1 !== current.addressLine1,
    },
  };
}
