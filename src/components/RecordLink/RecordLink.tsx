import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

/** Every record id or name on screen links to that record's detail page. */
const CLASS = 'underline underline-offset-4 decoration-2 break-all hover:text-primary';

export const OrderLink = ({ id, children }: { id: number; children: ReactNode }) => <Link to="/admin/orders/$id" params={{ id: String(id) }} className={CLASS}>{children}</Link>;
export const CustomerLink = ({ email }: { email: string }) => <Link to="/admin/customers/$email" params={{ email }} className={CLASS}>{email}</Link>;
export const ProductLink = ({ slug, children }: { slug: string; children: ReactNode }) => <Link to="/admin/products/$slug" params={{ slug }} className={CLASS}>{children}</Link>;
export const StaffLink = ({ email }: { email: string }) => <Link to="/admin/staff/$email" params={{ email }} className={CLASS}>{email}</Link>;
export const VanLink = ({ id, children }: { id: number; children: ReactNode }) => <Link to="/admin/fleet/vans/$id" params={{ id: String(id) }} className={CLASS}>{children}</Link>;
export const PlaceLink = ({ id, children }: { id: number; children: ReactNode }) => <Link to="/admin/fleet/places/$id" params={{ id: String(id) }} className={CLASS}>{children}</Link>;
export const RouteLink = ({ id, children }: { id: number; children: ReactNode }) => <Link to="/driver/route/$id" params={{ id: String(id) }} className={CLASS}>{children}</Link>;
