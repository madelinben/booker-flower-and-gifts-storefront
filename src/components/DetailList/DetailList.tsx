import type { ReactNode } from 'react';

/** Label/value pairs for a record: one column on phones, two from `sm`. Values wrap instead of overflowing. */
export function DetailList({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="grid border-2 border-foreground sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 border-b-2 border-foreground p-3 last:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0 sm:odd:border-r-2">
          <dt className="text-xs font-bold uppercase">{label}</dt>
          <dd className="mt-1 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
