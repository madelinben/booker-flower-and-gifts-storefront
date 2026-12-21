import { checkoutRequestSchema, type CheckoutRequest } from '~/domain/checkout/checkout-request';
import { priceCart, type PricedVariant } from '~/domain/checkout/price-cart';
import { isDeliverablePostcode, isSlotAvailable, SLOT_LABEL } from '~/domain/delivery/delivery-rules';
import { addDemoOrders } from '~/demo/order-actions';
import { readDemo, updateDemo } from '~/demo/demo-store';
import { londonNow } from '~/utilities/london-now';

/** Demo build replacement for `~/data/Order/checkout-actions`: same checks as the real checkout, then a test order with no payment. */
export const startCheckout = async ({ data }: { data: CheckoutRequest }) => {
  const parsed = checkoutRequestSchema.safeParse(data);
  if (!parsed.success) return { error: 'Please check the delivery details.' } as const;
  const request = parsed.data;
  if (!isDeliverablePostcode(request.postcode)) return { error: 'Sorry, we only deliver to Liverpool postcodes L1–L8, L11–L19, L24–L28, L36 and L70.' } as const;
  if (!isSlotAvailable(request.slot, request.deliveryDate, londonNow())) return { error: `${SLOT_LABEL[request.slot]} delivery is not available for that date or time.` } as const;
  const variants = new Map<number, PricedVariant>(
    readDemo().products.filter((p) => p.published).flatMap((p) => p.variants.map((v) => [v.id, { id: v.id, productName: p.name, label: v.label, pricePence: v.pricePence }] as const)),
  );
  const priced = priceCart(request.lines, variants, request.slot);
  if (!priced) return { error: 'An item in your basket is no longer available.' } as const;
  const reference = `TEST-WEB-${updateDemo((_, takeId) => takeId())}`;
  addDemoOrders('stripe', [{
    externalRef: reference, customerEmail: request.customerEmail, recipientName: request.recipientName, recipientPhone: request.recipientPhone,
    addressLine1: request.addressLine1, addressLine2: request.addressLine2, city: 'Liverpool', postcode: request.postcode.toUpperCase(),
    deliveryDate: request.deliveryDate, slot: request.slot, giftMessage: request.giftMessage,
    lines: priced.lines.map((l) => ({ productName: `${l.productName} (${l.variant})`, quantity: l.quantity, unitPricePence: l.unitPricePence })),
    totalPence: priced.totalPence,
  }]);
  return { url: `${import.meta.env.BASE_URL}thanks` } as const;
};

/** The Stripe webhook route imports this; the static demo has no webhook, so it never runs. */
export async function completePendingCheckout(): Promise<'unknown'> {
  return 'unknown';
}
