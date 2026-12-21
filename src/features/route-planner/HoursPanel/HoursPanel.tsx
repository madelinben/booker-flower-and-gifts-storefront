import type { HoursCheck } from '~/domain/route/driver-hours';

const ICON = { ok: '✓', warning: '!', error: '✕', info: 'i' } as const;
const LABEL = { ok: 'OK', warning: 'Warning', error: 'Must fix', info: 'Note' } as const;
const TONE = { ok: 'bg-background', warning: 'bg-blush', error: 'bg-accent text-white', info: 'bg-background' } as const;

/** Drivers' hours guardrails for the plan, worst first, each with its legal source. */
export function HoursPanel({ checks }: { checks: HoursCheck[] }) {
  const order = { error: 0, warning: 1, ok: 2, info: 3 } as const;
  const sorted = [...checks].sort((a, b) => order[a.level] - order[b.level]);
  return (
    <section aria-labelledby="hours-title" className="border-2 border-foreground shadow-[4px_4px_0_var(--foreground)]">
      <h2 id="hours-title" className="border-b-2 border-foreground px-4 py-2 text-xl uppercase">Drivers’ Hours</h2>
      <ul>
        {sorted.map((c) => (
          <li key={c.id} className={`border-b-2 border-foreground px-4 py-3 text-sm last:border-b-0 ${TONE[c.level]}`}>
            <p className="font-bold"><span aria-hidden className="mr-2 inline-block w-4 text-center">{ICON[c.level]}</span><span className="sr-only">{LABEL[c.level]}: </span>{c.title}</p>
            <p className="mt-1">{c.detail} <a className="underline" href={c.source.url} target="_blank" rel="noreferrer">{c.source.label}</a></p>
          </li>
        ))}
      </ul>
      <p className="px-4 py-2 text-xs">Planning checks, not legal advice. Times are estimates; the driver’s real hours decide.</p>
    </section>
  );
}
