import type { FormEvent } from 'react';
import type { Van } from '~/demo/demo-seed';
import { saveVan } from '~/demo/fleet';
import { VEHICLE_CLASS_LABEL, VEHICLE_CLASSES, type VehicleClass } from '~/domain/route/driver-hours';
import { FIELD, LABEL, PRIMARY } from '~/features/ui-classes';

const isVehicleClass = (v: string): v is VehicleClass => (VEHICLE_CLASSES as readonly string[]).includes(v);

/** Add or edit a van. Size decides which drivers' hours rules and walkaround checklist apply. */
export function VanForm({ van, onSaved }: { van?: Van; onSaved: () => void }) {
  const id = van ? `van-${van.id}` : 'van-new';
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const vehicleClass = String(f.get('vehicleClass'));
    if (!isVehicleClass(vehicleClass)) return;
    saveVan({ id: van?.id ?? null, name: String(f.get('name')).trim(), registration: String(f.get('registration')).trim().toUpperCase(), vehicleClass, capacity: Number(f.get('capacity')), active: f.get('active') === 'on' });
    if (!van) e.currentTarget.reset();
    onSaved();
  }
  return (
    <form onSubmit={submit} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-2 lg:grid-cols-4" aria-label={van ? `Edit ${van.name}` : 'New van'}>
      <label className={LABEL} htmlFor={`${id}-name`}>Name<input id={`${id}-name`} name="name" required maxLength={60} defaultValue={van?.name} placeholder="Van 5 · Thestral" className={FIELD} /></label>
      <label className={LABEL} htmlFor={`${id}-reg`}>Registration<input id={`${id}-reg`} name="registration" required maxLength={10} defaultValue={van?.registration} placeholder="HP24 ABC" className={FIELD} /></label>
      <label className={LABEL} htmlFor={`${id}-class`}>Size
        <select id={`${id}-class`} name="vehicleClass" defaultValue={van?.vehicleClass ?? 'light'} className={FIELD}>{VEHICLE_CLASSES.map((c) => <option key={c} value={c}>{VEHICLE_CLASS_LABEL[c]}</option>)}</select>
      </label>
      <label className={LABEL} htmlFor={`${id}-capacity`}>Max Stops<input id={`${id}-capacity`} name="capacity" type="number" min={1} max={60} required defaultValue={van?.capacity ?? 8} className={`${FIELD} text-right tabular-nums`} /></label>
      <label className="flex min-h-10 items-center gap-2 text-sm" htmlFor={`${id}-active`}><input id={`${id}-active`} name="active" type="checkbox" defaultChecked={van?.active ?? true} className="size-5" />In use</label>
      <button className={`${PRIMARY} sm:col-span-2 lg:col-span-4`}>{van ? 'Save Van' : 'Add Van'}</button>
    </form>
  );
}
