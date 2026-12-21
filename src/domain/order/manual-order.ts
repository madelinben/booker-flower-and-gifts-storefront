import { z } from 'zod';
import { DELIVERY_SLOTS, isDeliverablePostcode, isSlotAvailable, SLOT_FEE_PENCE, SLOT_LABEL } from '~/domain/delivery/delivery-rules';
import type { CsvOrder } from '~/domain/order/csv-orders';

/** An order typed in by staff (phone, walk-in, email). Prices come from the catalogue, never the form. */
export const manualOrderSchema = z.object({
  customerEmail: z.email(),
  recipientName: z.string().trim().min(1).max(100),
  recipientPhone: z.string().trim().max(30).default(''),
  addressLine1: z.string().trim().min(1).max(120),
  addressLine2: z.string().trim().max(120).default(''),
  postcode: z.string().trim().min(5).max(9),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(DELIVERY_SLOTS),
  giftMessage: z.string().trim().max(300).default(''),
  lines: z.array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) })).min(1).max(30),
});
export type ManualOrderInput = z.infer<typeof manualOrderSchema>;
export interface CataloguePrice { productName: string; label: string; pricePence: number }

/** Validate delivery rules and price the lines; returns an order ready to insert, or why not. */
export function buildManualOrder(
  input: ManualOrderInput,
  prices: Map<number, CataloguePrice>,
  externalRef: string,
  now: { date: string; hour: number; weekday: number },
): { order: CsvOrder } | { error: string } {
  if (!isDeliverablePostcode(input.postcode)) return { error: 'We only deliver to Liverpool postcodes L1–L8, L11–L19, L24–L28, L36 and L70.' };
  if (!isSlotAvailable(input.slot, input.deliveryDate, now)) return { error: `${SLOT_LABEL[input.slot]} delivery is not available for that date or time.` };
  const lines = [];
  for (const l of input.lines) {
    const price = prices.get(l.variantId);
    if (!price) return { error: 'One of the products is no longer available.' };
    lines.push({ productName: `${price.productName} (${price.label})`, quantity: l.quantity, unitPricePence: price.pricePence });
  }
  const goods = lines.reduce((sum, l) => sum + l.quantity * l.unitPricePence, 0);
  return {
    order: {
      externalRef, customerEmail: input.customerEmail, recipientName: input.recipientName, recipientPhone: input.recipientPhone,
      addressLine1: input.addressLine1, addressLine2: input.addressLine2, city: 'Liverpool', postcode: input.postcode.toUpperCase(),
      deliveryDate: input.deliveryDate, slot: input.slot, giftMessage: input.giftMessage, lines, totalPence: goods + SLOT_FEE_PENCE[input.slot],
    },
  };
}
