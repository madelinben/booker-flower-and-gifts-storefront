import type { Category, ProductDetail } from '~/data/Catalog/catalog-dal';
import type { OrderDetail } from '~/data/Order/order-dal';
import type { RouteSummary, Stop } from '~/data/Route/route-dal';
import type { StaffMember } from '~/data/Staff/staff-dal';
import type { DeliverySlot } from '~/domain/delivery/delivery-rules';
import type { OrderStatus } from '~/domain/order/order-status';
import { addDaysIso } from '~/utilities/london-now';

/**
 * Test data for the public demo. Every person, address, email and phone number is made up (Harry Potter themed) so
 * nobody can mistake it for a real customer. Emails use the reserved `.test` domain; phones use Ofcom's drama range.
 */
export interface DemoRoute { summary: RouteSummary; stops: Pick<Stop, 'id' | 'orderId' | 'section' | 'position' | 'status' | 'note'>[] }
export interface DemoState {
  version: 1;
  seededOn: string;
  nextId: number;
  categories: Category[];
  products: ProductDetail[];
  orders: OrderDetail[];
  routes: DemoRoute[];
  staff: StaffMember[];
}

export const DEMO_USER: StaffMember = { email: 'headteacher@hogwarts.test', role: 'admin', active: true };
export const DEMO_DEPOT = { label: 'Demo depot, Allerton (not a real address)', lat: 53.3697, lng: -2.8967 };

const CATEGORIES: Category[] = [
  { slug: 'hand-tied', name: 'Hand-tied bouquets', kind: 'type' },
  { slug: 'vase', name: 'Vase arrangements', kind: 'type' },
  { slug: 'hampers', name: 'Gift hampers', kind: 'type' },
  { slug: 'subscriptions', name: 'Subscriptions', kind: 'type' },
  { slug: 'funerals', name: 'Funeral tributes', kind: 'type' },
  { slug: 'birthday', name: 'Birthday', kind: 'occasion' },
];

const PRODUCTS: [string, string, string, string, [string, number][]][] = [
  ['herbology-hand-tied', 'Herbology Hand-tied', 'Peonies, snapdragons and greenhouse fern, tied by hand. Contains no Mandrakes.', 'hand-tied', [['Standard', 4500], ['Deluxe', 6500], ['Luxury', 8500]]],
  ['phoenix-sunrise', 'Phoenix Sunrise', 'Fiery orange roses, crocosmia and golden solidago that look ready to burst into flame.', 'hand-tied', [['Standard', 5500], ['Deluxe', 7500]]],
  ['great-hall-vase', 'Great Hall Vase', 'Tall delphinium and white lilies in a glass vase, like candles floating over the tables.', 'vase', [['Standard', 7000], ['Grand', 9500]]],
  ['sweet-shop-hamper', 'Sweet Shop Hamper', 'Fizzing sweets, chocolate frogs (they stay put) and a small posy in a wicker trunk.', 'hampers', [['Standard', 4000], ['Large', 6500]]],
  ['owl-post-monthly', 'Owl Post Monthly', 'A seasonal bouquet delivered on the first Friday of every month. No owls involved.', 'subscriptions', [['Monthly', 3500]]],
  ['quiet-remembrance', 'Quiet Remembrance', 'A calm arrangement of white roses and lisianthus.', 'funerals', [['Standard', 6000]]],
  ['birthday-feast', 'Birthday Feast', 'Bright gerberas and sweet peas for a birthday worth a giant cake.', 'birthday', [['Standard', 5000], ['Deluxe', 7000]]],
];

type Person = [name: string, line1: string, line2: string, district: number, lat: number, lng: number, customer: string];
const PEOPLE: Person[] = [
  ['Harry Potter', '4 Privet Drive', 'Little Whinging', 18, 53.3745, -2.889, 'albus@hogwarts.test'],
  ['Ron Weasley', 'The Burrow, Stoatshead Lane', 'Ottery St Catchpole', 25, 53.3745, -2.86, 'molly@burrow.test'],
  ['Hermione Granger', '8 Heathgate Terrace', '', 17, 53.38, -2.933, 'viktor@durmstrang.test'],
  ['Neville Longbottom', 'Greenhouse Three, Herbology Walk', '', 19, 53.356, -2.903, 'augusta@longbottom.test'],
  ['Luna Lovegood', 'The Rook House, Quibbler Close', '', 16, 53.394, -2.878, 'xeno@quibbler.test'],
  ['Sirius Black', '12 Grimmauld Place', '', 8, 53.392, -2.964, 'harry@hogwarts.test'],
  ['Minerva McGonagall', '7 Tabby Mews', '', 15, 53.399, -2.921, 'staffroom@hogwarts.test'],
  ['Rubeus Hagrid', 'The Hut, Forest Edge Lane', '', 27, 53.388, -2.838, 'hermione@hogwarts.test'],
  ['Remus Lupin', 'Moonlit Cottage, Full Moon Road', '', 14, 53.414, -2.881, 'tonks@ministry.test'],
  ['Arthur Weasley', '9 Plug Socket Street', '', 13, 53.416, -2.918, 'percy@ministry.test'],
  ['Nymphadora Tonks', '3 Auror Avenue', '', 12, 53.43, -2.9, 'remus@hogwarts.test'],
  ['Ginny Weasley', 'Holyhead Lodge, Harpies Way', '', 24, 53.348, -2.854, 'harry@hogwarts.test'],
];

const MESSAGES = [
  'Happy birthday from the whole common room!',
  'Mischief managed. Love you lots.',
  'For the best gardener in the castle.',
  'Thank you for everything this year.',
  '',
  'Get well soon. Chocolate helps.',
];

/** [person, day offset, status, slot, product, variant, quantity] */
type OrderPlan = [number, number, OrderStatus, DeliverySlot, number, number, number];
const ORDERS: OrderPlan[] = [
  [0, 0, 'READY', 'standard', 0, 1, 1],
  [1, 0, 'READY', 'morning', 3, 1, 1],
  [2, 0, 'READY', 'standard', 2, 0, 1],
  [3, 0, 'READY', 'same_day', 0, 2, 1],
  [4, 0, 'READY', 'standard', 1, 0, 2],
  [5, 0, 'PREPARING', 'standard', 6, 1, 1],
  [6, 0, 'PAID', 'morning', 2, 1, 1],
  [7, 1, 'PAID', 'standard', 3, 0, 2],
  [8, 1, 'PAID', 'standard', 5, 0, 1],
  [9, 1, 'PREPARING', 'morning', 1, 1, 1],
  [10, -1, 'DELIVERED', 'standard', 4, 0, 1],
  [11, -1, 'FAILED', 'standard', 6, 0, 1],
];

const phone = (i: number) => `0151 496 0${String(100 + i * 7).padStart(3, '0')}`;
const postcode = (district: number, i: number) => `L${district} ${i % 10}${i < 10 ? 'HP' : 'WZ'}`;

export function buildDemoSeed(today: string): DemoState {
  let id = 1;
  const products: ProductDetail[] = PRODUCTS.map(([slug, name, description, categorySlug, variants]) => ({
    slug, name, description, categorySlug, imageUrl: null, published: true,
    fromPence: Math.min(...variants.map(([, p]) => p)),
    variants: variants.map(([label, pricePence]) => ({ id: id++, label, pricePence })),
  }));
  const orders: OrderDetail[] = ORDERS.map(([who, offset, status, slot, productIndex, variantIndex, quantity], i) => {
    const [recipientName, addressLine1, addressLine2, district, lat, lng, customerEmail] = PEOPLE[who];
    const product = products[productIndex];
    const variant = product.variants[Math.min(variantIndex, product.variants.length - 1)];
    const total = variant.pricePence * quantity + (slot === 'morning' ? 1250 : slot === 'same_day' ? 1000 : 750);
    return {
      id: id++, source: 'csv', externalRef: `TEST-${String(1001 + i)}`, status, customerEmail, recipientName, recipientPhone: phone(i),
      addressLine1, addressLine2, city: 'Liverpool', postcode: postcode(district, i), lat, lng,
      deliveryDate: addDaysIso(today, offset), slot, giftMessage: MESSAGES[i % MESSAGES.length], totalPence: total, createdAt: `${addDaysIso(today, Math.min(offset, 0) - 1)}T09:00:00.000Z`,
      lines: [{ productName: `${product.name} (${variant.label})`, variant: '', quantity, unitPricePence: variant.pricePence }],
    };
  });
  return {
    version: 1, seededOn: today, nextId: id, categories: CATEGORIES, products, orders, routes: [],
    staff: [DEMO_USER, { email: 'hagrid@hogwarts.test', role: 'driver', active: true }, { email: 'arthur@ministry.test', role: 'driver', active: false }],
  };
}

/** Sample file for the CSV import page, in the same format the shop's real export uses. */
export function demoSampleCsv(today: string): string {
  const day = addDaysIso(today, 1);
  return [
    'external_ref,customer_email,recipient_name,recipient_phone,address_line1,address_line2,city,postcode,delivery_date,slot,gift_message,items',
    `TEST-2001,fred@weasleys.test,George Weasley,0151 496 0901,93 Diagon Alley,,Liverpool,L1 3WZ,${day},standard,"Happy birthday, from your better half",Birthday Feast (Deluxe):1:70.00`,
    `TEST-2002,dean@hogwarts.test,Seamus Finnigan,0151 496 0902,2 Boom Street,,Liverpool,L7 4WZ,${day},morning,,Phoenix Sunrise (Standard):1:55.00;Sweet Shop Hamper (Standard):1:40.00`,
    `TEST-2003,cho@ravenclaw.test,Cedric Diggory,,1 Hufflepuff Row,,Liverpool,L11 5WZ,${day},standard,For a true friend,Great Hall Vase (Grand):1:95.00`,
  ].join('\n');
}

/** Approximate centre of each Liverpool district the vans serve, used to place demo addresses that have no coordinates. */
const DISTRICT_CENTRES: Record<number, [number, number]> = {
  1: [53.402, -2.98], 2: [53.407, -2.99], 3: [53.41, -2.985], 4: [53.435, -2.965], 5: [53.425, -2.975], 6: [53.418, -2.95], 7: [53.408, -2.945], 8: [53.39, -2.965],
  11: [53.445, -2.935], 12: [53.43, -2.9], 13: [53.416, -2.918], 14: [53.414, -2.881], 15: [53.399, -2.921], 16: [53.394, -2.878], 17: [53.38, -2.933], 18: [53.375, -2.889], 19: [53.356, -2.903],
  24: [53.348, -2.854], 25: [53.374, -2.86], 26: [53.36, -2.83], 27: [53.388, -2.838], 28: [53.425, -2.83], 36: [53.41, -2.83], 70: [53.41, -2.98],
};

/** Stand-in for Google Geocoding in the demo: district centre plus a small, stable offset per order reference. */
export function demoLocate(district: number | null, seed: string): { lat: number; lng: number } | null {
  const centre = district === null ? undefined : DISTRICT_CENTRES[district];
  if (!centre) return null;
  let hash = 0;
  for (const c of seed) hash = (hash * 31 + c.charCodeAt(0)) | 0;
  return { lat: centre[0] + ((hash % 80) / 10000), lng: centre[1] + (((hash >> 8) % 80) / 10000) };
}
