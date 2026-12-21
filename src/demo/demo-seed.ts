import type { Category, ProductDetail } from '~/data/Catalog/catalog-dal';
import type { OrderDetail } from '~/data/Order/order-dal';
import type { StaffMember } from '~/data/Staff/staff-dal';
import type { DeliverySlot } from '~/domain/delivery/delivery-rules';
import { SLOT_FEE_PENCE } from '~/domain/delivery/delivery-rules';
import { checkItems, type CheckResult, type VehicleCheck } from '~/domain/route/vehicle-check';
import type { OrderSource, OrderStatus } from '~/domain/order/order-status';
import type { BreakKind, Place, StopStatus } from '~/domain/route/day-plan';
import type { VehicleClass } from '~/domain/route/driver-hours';
import { addDaysIso } from '~/utilities/london-now';

/**
 * Test data for the public demo. Every person, address, email and phone number is made up (Harry Potter themed).
 * Emails use the reserved `.test` domain; phones use Ofcom's drama range; postcodes end in fake HP/WZ units.
 * It deliberately includes an example of every feature: see FEATURE_EXAMPLES at the bottom.
 */
export const PLACE_KINDS = ['office', 'depot', 'lunch', 'other'] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];
export interface SavedPlace extends Place { id: number; kind: PlaceKind }
export interface Van { id: number; name: string; registration: string; vehicleClass: VehicleClass; capacity: number; driverEmail: string | null; active: boolean }
export const ROUTE_STATUSES = ['planned', 'started', 'finished'] as const;
export type RouteStatus = (typeof ROUTE_STATUSES)[number];
export type DemoItem =
  | { type: 'stop'; id: number; orderId: number; status: StopStatus; note: string }
  | { type: 'break'; id: number; kind: BreakKind; minutes: number; placeId: number | null };
export interface DemoRoute {
  id: number; vanId: number; routeDate: string; status: RouteStatus;
  departMinutes: number; serviceMinutes: number; startPlaceId: number; endPlaceId: number; items: DemoItem[];
  /** Walkaround check done before setting off (DVSA); null until the driver starts one. */
  vehicleCheck: VehicleCheck | null;
}
export interface DemoState {
  version: 2;
  seededOn: string;
  nextId: number;
  officePlaceId: number;
  places: SavedPlace[];
  categories: Category[];
  products: ProductDetail[];
  orders: OrderDetail[];
  vans: Van[];
  /** Which van carries which order (orders not listed are unassigned). */
  assignments: { orderId: number; vanId: number }[];
  routes: DemoRoute[];
  staff: StaffMember[];
}

export const DEMO_USER: StaffMember = { email: 'headteacher@hogwarts.test', role: 'admin', active: true };

const CATEGORIES: Category[] = [
  { slug: 'hand-tied', name: 'Hand-tied bouquets', kind: 'type' },
  { slug: 'vase', name: 'Vase arrangements', kind: 'type' },
  { slug: 'hampers', name: 'Gift hampers', kind: 'type' },
  { slug: 'subscriptions', name: 'Subscriptions', kind: 'type' },
  { slug: 'funerals', name: 'Funeral tributes', kind: 'type' },
  { slug: 'birthday', name: 'Birthday', kind: 'occasion' },
];

const PRODUCTS: [string, string, string, string, [string, number][], boolean][] = [
  ['herbology-hand-tied', 'Herbology Hand-tied', 'Peonies, snapdragons and greenhouse fern, tied by hand. Contains no Mandrakes.', 'hand-tied', [['Standard', 4500], ['Deluxe', 6500], ['Luxury', 8500]], true],
  ['phoenix-sunrise', 'Phoenix Sunrise', 'Fiery orange roses, crocosmia and golden solidago.', 'hand-tied', [['Standard', 5500], ['Deluxe', 7500]], true],
  ['great-hall-vase', 'Great Hall Vase', 'Tall delphinium and white lilies in a glass vase.', 'vase', [['Standard', 7000], ['Grand', 9500]], true],
  ['sweet-shop-hamper', 'Sweet Shop Hamper', 'Fizzing sweets, chocolate frogs (they stay put) and a small posy in a wicker trunk.', 'hampers', [['Standard', 4000], ['Large', 6500]], true],
  ['owl-post-monthly', 'Owl Post Monthly', 'A seasonal bouquet on the first Friday of every month. No owls involved.', 'subscriptions', [['Monthly', 3500]], true],
  ['quiet-remembrance', 'Quiet Remembrance', 'A calm arrangement of white roses and lisianthus.', 'funerals', [['Standard', 6000]], true],
  ['birthday-feast', 'Birthday Feast', 'Bright gerberas and sweet peas for a birthday worth a giant cake.', 'birthday', [['Standard', 5000], ['Deluxe', 7000]], true],
  ['mandrake-pot', 'Potted Mandrake (draft)', 'Unpublished example product: hidden from order entry until published.', 'hand-tied', [['Standard', 3000]], false],
];

type Person = [name: string, line1: string, line2: string, district: number, lat: number, lng: number];
const PEOPLE: Person[] = [
  ['Harry Potter', '4 Privet Drive', 'Little Whinging', 18, 53.3745, -2.889],
  ['Ron Weasley', 'The Burrow, Stoatshead Lane', 'Ottery St Catchpole', 25, 53.3745, -2.86],
  ['Hermione Granger', '8 Heathgate Terrace', '', 17, 53.38, -2.933],
  ['Neville Longbottom', 'Greenhouse Three, Herbology Walk', '', 19, 53.356, -2.903],
  ['Luna Lovegood', 'The Rook House, Quibbler Close', '', 16, 53.394, -2.878],
  ['Sirius Black', '12 Grimmauld Place', '', 8, 53.392, -2.964],
  ['Minerva McGonagall', '7 Tabby Mews', '', 15, 53.399, -2.921],
  ['Rubeus Hagrid', 'The Hut, Forest Edge Lane', '', 27, 53.388, -2.838],
  ['Remus Lupin', 'Moonlit Cottage, Full Moon Road', '', 14, 53.414, -2.881],
  ['Arthur Weasley', '9 Plug Socket Street', '', 13, 53.416, -2.918],
  ['Nymphadora Tonks', '3 Auror Avenue', '', 12, 53.43, -2.9],
  ['Ginny Weasley', 'Holyhead Lodge, Harpies Way', '', 24, 53.348, -2.854],
  ['Cho Chang', '5 Eagle Tower Court', '', 7, 53.408, -2.945],
  ['Cedric Diggory', '1 Hufflepuff Row', '', 11, 53.445, -2.935],
  ['Fred Weasley', '93 Diagon Alley', '', 1, 53.402, -2.98],
  ['George Weasley', '93 Diagon Alley, Flat 2', '', 1, 53.4035, -2.978],
  ['Oliver Wood', '7 Quidditch Pitch Lane', '', 6, 53.418, -2.95],
  ['Dean Thomas', '22 West Ham Way', '', 5, 53.425, -2.975],
  ['Seamus Finnigan', '2 Boom Street', '', 4, 53.435, -2.965],
  ['Poppy Pomfrey', 'Hospital Wing, Infirmary Road', '', 28, 53.425, -2.83],
  ['Pomona Sprout', 'Greenhouse One, Herbology Walk', '', 26, 53.36, -2.83],
  ['Filius Flitwick', '9 Charms Corridor', '', 3, 53.41, -2.985],
  ['Horace Slughorn', 'The Slug Club, Crystallised Lane', '', 2, 53.407, -2.99],
  ['Kingsley Shacklebolt', '1 Ministry Approach', '', 36, 53.41, -2.83],
  ['Arabella Figg', '3 Wisteria Walk', 'Little Whinging', 18, 53.371, -2.894],
  ['Dobby', 'The Sock Drawer, Shell Cottage', '', 19, 53.352, -2.91],
];

/** Customers who send flowers. Several order more than once, to show repeat customers. */
const CUSTOMERS = ['albus@hogwarts.test', 'molly@burrow.test', 'viktor@durmstrang.test', 'albus@hogwarts.test', 'xeno@quibbler.test', 'harry@hogwarts.test', 'staffroom@hogwarts.test', 'hermione@hogwarts.test', 'tonks@ministry.test', 'molly@burrow.test', 'remus@hogwarts.test', 'harry@hogwarts.test', 'marietta@ravenclaw.test'];

const MESSAGES = ['Happy birthday from the whole common room!', 'Mischief managed. Love you lots.', 'For the best gardener in the castle.', 'Thank you for everything this year.', '', 'Get well soon. Chocolate helps.'];

/** [person, day offset, status, slot, product, variant, quantity, source] */
type OrderPlan = [number, number, OrderStatus, DeliverySlot, number, number, number, OrderSource];
const ORDERS: OrderPlan[] = [
  // Today, van 1: route started this morning, split by lunch (delivered, delivered, failed, then three still to go)
  [0, 0, 'DELIVERED', 'morning', 0, 1, 1, 'csv'],
  [1, 0, 'DELIVERED', 'standard', 3, 1, 1, 'csv'],
  [24, 0, 'FAILED', 'standard', 2, 0, 1, 'manual'],
  [2, 0, 'OUT_FOR_DELIVERY', 'standard', 1, 0, 1, 'csv'],
  [3, 0, 'OUT_FOR_DELIVERY', 'same_day', 0, 2, 1, 'manual'],
  [4, 0, 'OUT_FOR_DELIVERY', 'standard', 6, 0, 2, 'csv'],
  // Today, van 3 (over 3.5 t): planned but not started, no breaks, long stops, so the hours checks fail
  [5, 0, 'READY', 'standard', 5, 0, 1, 'csv'],
  [6, 0, 'READY', 'morning', 2, 1, 1, 'csv'],
  [7, 0, 'READY', 'standard', 3, 0, 2, 'csv'],
  [8, 0, 'READY', 'standard', 1, 1, 1, 'csv'],
  [9, 0, 'READY', 'standard', 6, 1, 1, 'manual'],
  [10, 0, 'READY', 'standard', 0, 0, 1, 'csv'],
  [19, 0, 'READY', 'standard', 2, 0, 1, 'csv'],
  // Today, van 2: assigned, route not planned yet
  [12, 0, 'READY', 'standard', 1, 0, 1, 'csv'],
  [13, 0, 'READY', 'morning', 0, 1, 1, 'csv'],
  [14, 0, 'READY', 'standard', 3, 1, 1, 'manual'],
  // Today, ready but not on any van yet (try Auto-assign)
  [15, 0, 'READY', 'standard', 6, 0, 1, 'csv'],
  [16, 0, 'READY', 'same_day', 5, 0, 1, 'manual'],
  [17, 0, 'READY', 'standard', 2, 1, 1, 'csv'],
  [18, 0, 'READY', 'standard', 0, 0, 1, 'csv'],
  // Today, still being made
  [20, 0, 'PAID', 'standard', 4, 0, 1, 'csv'],
  [21, 0, 'PREPARING', 'morning', 1, 1, 1, 'csv'],
  // Tomorrow
  [22, 1, 'PAID', 'standard', 2, 1, 1, 'csv'],
  [23, 1, 'PAID', 'morning', 3, 0, 2, 'manual'],
  [25, 1, 'PREPARING', 'standard', 6, 1, 1, 'csv'],
  // Yesterday: done, failed and refunded
  [11, -1, 'DELIVERED', 'standard', 4, 0, 1, 'csv'],
  [5, -1, 'FAILED', 'standard', 6, 0, 1, 'csv'],
  [9, -1, 'REFUNDED', 'standard', 0, 0, 1, 'manual'],
];

const phone = (i: number) => `0151 496 0${String(100 + i * 7).padStart(3, '0')}`;
const postcode = (district: number, i: number) => `L${district} ${i % 10}${i < 10 ? 'HP' : 'WZ'}`;

export function buildDemoSeed(today: string): DemoState {
  let id = 1;
  const take = () => id++;
  const places: SavedPlace[] = [
    { id: take(), kind: 'office', label: 'Head office, Allerton (demo)', lat: 53.3697, lng: -2.8967 },
    { id: take(), kind: 'depot', label: 'Overflow depot, Speke (demo)', lat: 53.341, lng: -2.858 },
    { id: take(), kind: 'lunch', label: 'Leaky Cauldron Café, Woolton (demo)', lat: 53.3745, lng: -2.8655 },
    { id: take(), kind: 'lunch', label: 'Three Broomsticks Café, Wavertree (demo)', lat: 53.401, lng: -2.915 },
  ];
  const [office, , leaky] = places;
  const products: ProductDetail[] = PRODUCTS.map(([slug, name, description, categorySlug, variants, published]) => ({
    slug, name, description, categorySlug, imageUrl: null, published,
    fromPence: Math.min(...variants.map(([, p]) => p)),
    variants: variants.map(([label, pricePence]) => ({ id: take(), label, pricePence })),
  }));
  const orders: OrderDetail[] = ORDERS.map(([who, offset, status, slot, productIndex, variantIndex, quantity, source], i) => {
    const [recipientName, addressLine1, addressLine2, district, lat, lng] = PEOPLE[who];
    const product = products[productIndex];
    const variant = product.variants[Math.min(variantIndex, product.variants.length - 1)];
    const located = status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED' || status === 'FAILED' || i % 3 !== 0;
    return {
      id: take(), source, externalRef: `TEST-${String(1001 + i)}`, status, customerEmail: CUSTOMERS[i % CUSTOMERS.length], recipientName, recipientPhone: phone(i),
      addressLine1, addressLine2, city: 'Liverpool', postcode: postcode(district, i), lat: located ? lat : null, lng: located ? lng : null,
      deliveryDate: addDaysIso(today, offset), slot, giftMessage: MESSAGES[i % MESSAGES.length],
      totalPence: variant.pricePence * quantity + SLOT_FEE_PENCE[slot], createdAt: `${addDaysIso(today, Math.min(offset, 0) - 1)}T09:${String(10 + i).padStart(2, '0')}:00.000Z`,
      lines: [{ productName: `${product.name} (${variant.label})`, variant: '', quantity, unitPricePence: variant.pricePence }],
    };
  });
  const vans: Van[] = [
    { id: take(), name: 'Van 1 · Hedwig', registration: 'HP71 OWL', vehicleClass: 'light', capacity: 8, driverEmail: 'hagrid@hogwarts.test', active: true },
    { id: take(), name: 'Van 2 · Buckbeak', registration: 'HP22 HIP', vehicleClass: 'light', capacity: 8, driverEmail: 'kingsley@ministry.test', active: true },
    { id: take(), name: 'Van 3 · Knight Bus', registration: 'KN16 BUS', vehicleClass: 'heavy', capacity: 14, driverEmail: null, active: true },
    { id: take(), name: 'Van 4 · Ford Anglia', registration: 'HP62 FLY', vehicleClass: 'light', capacity: 6, driverEmail: null, active: false },
  ];
  const [van1, van2, van3] = vans;
  const assign = (from: number, to: number, vanId: number) => orders.slice(from, to).map((o) => ({ orderId: o.id, vanId }));
  const stop = (o: OrderDetail): DemoItem => ({
    type: 'stop', id: take(), orderId: o.id, note: o.status === 'FAILED' ? 'No answer, card left. Neighbour away.' : '',
    status: o.status === 'DELIVERED' ? 'DELIVERED' : o.status === 'FAILED' ? 'FAILED' : 'PENDING',
  });
  const routes: DemoRoute[] = [
    {
      id: take(), vanId: van1.id, routeDate: today, status: 'started', departMinutes: 8 * 60 + 30, serviceMinutes: 6, startPlaceId: office.id, endPlaceId: office.id,
      items: [...orders.slice(0, 3).map(stop), { type: 'break', id: take(), kind: 'lunch', minutes: 30, placeId: leaky.id }, ...orders.slice(3, 6).map(stop)],
      vehicleCheck: {
        completedAt: `${today}T08:12:00.000Z`, driverEmail: 'hagrid@hogwarts.test', notes: 'Nil defects.',
        results: Object.fromEntries(checkItems('light').map((i): [string, CheckResult] => [i.id, i.optional ? 'na' : 'ok'])),
      },
    },
    {
      id: take(), vanId: van3.id, routeDate: today, status: 'planned', departMinutes: 7 * 60, serviceMinutes: 55, startPlaceId: office.id, endPlaceId: office.id,
      items: orders.slice(6, 13).map(stop),
      // Half-done walkaround with a defect, so the planner shows why it cannot set off.
      vehicleCheck: { completedAt: `${today}T06:50:00.000Z`, driverEmail: null, notes: 'Nearside rear tyre bulging. Reported to the yard.', results: { 'front-view': 'ok', wipers: 'ok', tyres: 'defect' } },
    },
  ];
  const staff: StaffMember[] = [
    DEMO_USER,
    { email: 'hagrid@hogwarts.test', role: 'driver', active: true },
    { email: 'kingsley@ministry.test', role: 'driver', active: true },
    { email: 'tonks@ministry.test', role: 'driver', active: true },
    { email: 'arthur@ministry.test', role: 'driver', active: false },
  ];
  return {
    version: 2, seededOn: today, nextId: id, officePlaceId: office.id, places, categories: CATEGORIES, products, orders, vans,
    assignments: [...assign(0, 6, van1.id), ...assign(6, 13, van3.id), ...assign(13, 16, van2.id)],
    routes, staff,
  };
}

/** What the test data shows, so every feature has something to look at. */
export const FEATURE_EXAMPLES = [
  'Dashboard: today has orders in every status; yesterday has a refund and a failed delivery.',
  'Customers: several customers ordered more than once (albus@, molly@, harry@).',
  'Orders: CSV and manually entered orders; some addresses not yet located on the map.',
  'Products: one unpublished draft product.',
  'Fleet: three active vans (one over 3.5 t), one inactive van, one van with no driver; saved office, depot and two lunch stops.',
  'Driver day: Van 1 is mid-route with lunch splitting it into two sub-routes; Van 3 is planned and breaks the hours rules; Van 2 has orders but no route; four ready orders are unassigned.',
  'Vehicle checks: Van 1 passed its walkaround before setting off; Van 3 has a half-done check with a tyre defect, so it cannot start.',
] as const;

/** Sample file for the CSV import page, in the same format the shop's export uses. */
export function demoSampleCsv(today: string): string {
  const day = addDaysIso(today, 1);
  return [
    'external_ref,customer_email,recipient_name,recipient_phone,address_line1,address_line2,city,postcode,delivery_date,slot,gift_message,items',
    `TEST-2001,fred@weasleys.test,Lee Jordan,0151 496 0901,4 Commentary Box,,Liverpool,L1 3WZ,${day},standard,"Happy birthday, from your better half",Birthday Feast (Deluxe):1:70.00`,
    `TEST-2002,dean@hogwarts.test,Lavender Brown,0151 496 0902,2 Won-Won Walk,,Liverpool,L7 4WZ,${day},morning,,Phoenix Sunrise (Standard):1:55.00;Sweet Shop Hamper (Standard):1:40.00`,
    `TEST-2003,cho@ravenclaw.test,Luna Lovegood,,The Rook House,,Liverpool,L16 5WZ,${day},standard,For a true friend,Great Hall Vase (Grand):1:95.00`,
  ].join('\n');
}

/** Approximate centre of each Liverpool district the vans serve, used to place addresses that have no coordinates. */
const DISTRICT_CENTRES: Record<number, [number, number]> = {
  1: [53.402, -2.98], 2: [53.407, -2.99], 3: [53.41, -2.985], 4: [53.435, -2.965], 5: [53.425, -2.975], 6: [53.418, -2.95], 7: [53.408, -2.945], 8: [53.39, -2.965],
  11: [53.445, -2.935], 12: [53.43, -2.9], 13: [53.416, -2.918], 14: [53.414, -2.881], 15: [53.399, -2.921], 16: [53.394, -2.878], 17: [53.38, -2.933], 18: [53.375, -2.889], 19: [53.356, -2.903],
  24: [53.348, -2.854], 25: [53.374, -2.86], 26: [53.36, -2.83], 27: [53.388, -2.838], 28: [53.425, -2.83], 36: [53.41, -2.83], 70: [53.41, -2.98],
};

/** Stand-in for Google Geocoding in the demo: district centre plus a small, stable offset per reference. */
export function demoLocate(district: number | null, seed: string): { lat: number; lng: number } | null {
  const centre = district === null ? undefined : DISTRICT_CENTRES[district];
  if (!centre) return null;
  let hash = 0;
  for (const c of seed) hash = (hash * 31 + c.charCodeAt(0)) | 0;
  return { lat: centre[0] + ((hash % 80) / 10000), lng: centre[1] + (((hash >> 8) % 80) / 10000) };
}
