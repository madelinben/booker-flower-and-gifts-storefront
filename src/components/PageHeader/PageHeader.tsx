import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

type BackTo = '/admin' | '/admin/orders' | '/admin/customers' | '/admin/products' | '/admin/staff' | '/admin/fleet' | '/driver';

/** Page title row: optional back link, a heading that wraps instead of overflowing, and actions that drop below on phones. */
export function PageHeader({ title, back, children }: { title: ReactNode; back?: { to: BackTo; label: string }; children?: ReactNode }) {
  return (
    <header className="space-y-2">
      {back && <Link to={back.to} className="inline-flex min-h-10 items-center text-sm font-bold uppercase underline underline-offset-4">← {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="min-w-0 text-3xl break-words sm:text-4xl">{title}</h1>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </header>
  );
}
