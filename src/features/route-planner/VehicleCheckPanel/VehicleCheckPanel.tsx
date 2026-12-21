import { useState } from 'react';
import type { DemoRoute, Van } from '~/demo/demo-seed';
import { saveVehicleCheck } from '~/demo/fleet';
import { CHECK_RESULT_LABEL, CHECK_SOURCES, checkItems, evaluateCheck, type CheckResult } from '~/domain/route/vehicle-check';
import { formatStamp } from '~/features/format';
import { ALERT, FIELD, LABEL, PRIMARY } from '~/features/ui-classes';
import { assertNever } from '~/utilities/assertNever';

const TONE: Record<CheckResult, string> = { ok: 'bg-primary text-primary-foreground', defect: 'bg-accent text-white', na: 'bg-foreground text-background' };

/** DVSA daily walkaround check: every item OK (or not fitted), no defects, before Start Route unlocks. */
export function VehicleCheckPanel({ route, van, run, titled = true }: { route: DemoRoute; van: Van; run: (problem: string | null, success?: string) => void; titled?: boolean }) {
  const [results, setResults] = useState<Record<string, CheckResult>>(route.vehicleCheck?.results ?? {});
  const [notes, setNotes] = useState(route.vehicleCheck?.notes ?? '');
  const locked = route.status !== 'planned';
  const items = checkItems(van.vehicleClass);
  const saved = evaluateCheck(van.vehicleClass, route.vehicleCheck);
  const draft = evaluateCheck(van.vehicleClass, { completedAt: '', driverEmail: null, results, notes });
  const source = CHECK_SOURCES[van.vehicleClass];
  const summary = (() => {
    switch (saved.state) {
      case 'missing': return { tone: 'bg-blush', text: 'Not done yet. Walk round the van before setting off.' };
      case 'incomplete': return { tone: 'bg-blush', text: `${saved.remaining.length} item(s) still to check.` };
      case 'defects': return { tone: 'bg-accent text-white', text: `Defect found: ${saved.defects.map((d) => d.label).join(', ')}. Report it and do not drive until it is fixed, or swap vans.` };
      case 'passed': return { tone: 'bg-primary text-primary-foreground', text: `Passed ${formatStamp(saved.completedAt)}. Nil defects.` };
      default: return assertNever(saved);
    }
  })();

  return (
    <section aria-labelledby="vehicle-check-title" className="space-y-3 border-2 border-foreground p-4">
      <h2 id="vehicle-check-title" className={titled ? 'text-xl uppercase' : 'sr-only'}>Vehicle Check</h2>
      <p className={`border-2 border-foreground px-3 py-2 text-sm font-bold ${summary.tone}`}>{summary.text}</p>
      <fieldset disabled={locked} className="min-w-0 space-y-4">
        <legend className="sr-only">Walkaround check items</legend>
        {(['Inside', 'Outside'] as const).map((area) => (
          <div key={area} className="space-y-2">
            <h3 className="text-sm font-bold uppercase">{area} The Van</h3>
            <ul className="divide-y-2 divide-foreground border-2 border-foreground">
              {items.filter((i) => i.area === area).map((item) => {
                const options: CheckResult[] = item.optional ? ['ok', 'defect', 'na'] : ['ok', 'defect'];
                return (
                  <li key={item.id} className="grid gap-2 p-2 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div className="min-w-0 text-sm">
                      <p className="font-bold">{item.label}</p>
                      <p className="text-xs">{item.detail}</p>
                    </div>
                    <div role="radiogroup" aria-label={item.label} className={`grid gap-1 ${options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} sm:w-72`}>
                      {options.map((r) => {
                        const on = results[item.id] === r;
                        return (
                          <label key={r} className={`flex min-h-10 cursor-pointer items-center justify-center border-2 border-foreground px-1 text-xs font-bold uppercase has-focus-visible:outline-3 has-focus-visible:outline-accent ${on ? TONE[r] : 'bg-background'}`}>
                            <input type="radio" name={`check-${item.id}`} value={r} checked={on} onChange={() => setResults({ ...results, [item.id]: r })} className="sr-only" />
                            {on && r === 'ok' ? '✓ ' : on && r === 'defect' ? '✕ ' : ''}{CHECK_RESULT_LABEL[r]}
                          </label>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <label className={LABEL} htmlFor="check-notes">Defects Or Notes
          <textarea id="check-notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Nil defects" className={FIELD} />
        </label>
        {draft.state === 'defects' && <p role="alert" className={ALERT}>Saving with a defect keeps this van from setting off. Record what is wrong in the notes.</p>}
        {!locked && <button type="button" className={`${PRIMARY} min-h-12 w-full`} onClick={() => run(saveVehicleCheck(route.id, results, notes), evaluateCheck(van.vehicleClass, { completedAt: '', driverEmail: null, results, notes }).state === 'passed' ? 'Vehicle check passed and saved.' : 'Vehicle check saved. It must pass with no defects before the van can leave.')}>Save Vehicle Check</button>}
      </fieldset>
      {locked && <p className="text-xs">Locked once the van has set off.</p>}
      <p className="text-xs">From DVSA guidance: you are responsible for the van being safe; dangerous defects must be fixed before driving. <a className="underline" href={source.url}>{source.label}</a></p>
    </section>
  );
}
