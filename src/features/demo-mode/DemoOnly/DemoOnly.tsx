import type { ReactNode } from 'react';
import { IS_DEMO } from '~/features/demo-mode/is-demo';

/** Fleet pages run on in-browser data until vans and places have database tables; the live app shows why they are missing. */
export function DemoOnly({ title, children }: { title: string; children: ReactNode }) {
  if (IS_DEMO) return children;
  return (
    <section className="mt-6 max-w-prose">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      <p className="mt-3">This page is in the demo build first. It arrives here once vans and saved places have their own database tables.</p>
    </section>
  );
}
