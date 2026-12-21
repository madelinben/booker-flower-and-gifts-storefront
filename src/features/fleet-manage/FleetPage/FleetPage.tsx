import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { ConfirmButton } from '~/components/ConfirmButton/ConfirmButton';
import { demoLocate, PLACE_KINDS, type PlaceKind, type Van } from '~/demo/demo-seed';
import { readDemo, useDemoRevision } from '~/demo/demo-store';
import { deletePlace, saveVan, savePlace, setOffice } from '~/demo/fleet';
import { liverpoolDistrict } from '~/domain/delivery/delivery-rules';
import { VEHICLE_CLASS_LABEL, VEHICLE_CLASSES, type VehicleClass } from '~/domain/route/driver-hours';

const BUTTON = 'inline-flex min-h-10 items-center justify-center border-2 border-foreground bg-background px-3 text-sm font-bold uppercase shadow-[2px_2px_0_var(--foreground)]';
const PRIMARY = `${BUTTON} bg-primary text-primary-foreground`;
const FIELD = 'mt-1 block min-h-10 w-full border-2 border-foreground bg-background px-2 text-sm';
const PLACE_LABEL: Record<PlaceKind, string> = { office: 'Main office', depot: 'Depot', lunch: 'Lunch stop', other: 'Other' };
const isVehicleClass = (v: string): v is VehicleClass => (VEHICLE_CLASSES as readonly string[]).includes(v);
const isPlaceKind = (v: string): v is PlaceKind => (PLACE_KINDS as readonly string[]).includes(v);

/** Demo fleet admin: vans (size class matters for drivers’ hours), drivers, and saved places such as the main office. */
export function FleetPage() {
  useDemoRevision();
  const s = readDemo();
  const [editing, setEditing] = useState<Van | null>(null);
  const [message, setMessage] = useState('');
  const drivers = s.staff.filter((m) => m.role === 'driver');

  function submitVan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const vehicleClass = String(f.get('vehicleClass'));
    if (!isVehicleClass(vehicleClass)) return;
    saveVan({ id: editing?.id ?? null, name: String(f.get('name')), registration: String(f.get('registration')).toUpperCase(), vehicleClass, capacity: Number(f.get('capacity')), active: f.get('active') === 'on' });
    setEditing(null);
    e.currentTarget.reset();
    setMessage('Van saved.');
  }

  function submitPlace(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const kind = String(f.get('kind'));
    const postcode = String(f.get('postcode')).trim();
    const lat = Number(f.get('lat'));
    const lng = Number(f.get('lng'));
    const located = f.get('lat') && f.get('lng') ? { lat, lng } : demoLocate(liverpoolDistrict(postcode), postcode);
    if (!isPlaceKind(kind) || !located || Number.isNaN(located.lat)) { setMessage('Give a Liverpool postcode (L1–L36) or a latitude and longitude.'); return; }
    savePlace({ id: null, kind, label: String(f.get('label')), ...located });
    e.currentTarget.reset();
    setMessage('Place saved.');
  }

  return (
    <section className="mt-6 space-y-8">
      <h1 className="text-4xl">Fleet</h1>
      {message && <p role="status" className="border-2 border-foreground bg-blush px-4 py-2 text-sm font-bold">{message}</p>}

      <section aria-labelledby="vans-title" className="space-y-3">
        <h2 id="vans-title" className="text-2xl uppercase">Vans</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-2 border-foreground text-left text-sm">
            <thead className="border-b-2 border-foreground bg-foreground text-background"><tr><th className="p-2">Van</th><th>Registration</th><th>Size</th><th>Stops</th><th>Driver</th><th>In Use</th><th><span className="sr-only">Edit</span></th></tr></thead>
            <tbody>
              {s.vans.map((v) => (
                <tr key={v.id} className="border-b-2 border-foreground">
                  <td className="p-2 font-bold">{v.name}</td><td translate="no">{v.registration}</td><td>{VEHICLE_CLASS_LABEL[v.vehicleClass]}</td><td>{v.capacity}</td>
                  <td>{v.driverEmail ?? 'None'}</td><td>{v.active ? 'Yes' : 'No'}</td>
                  <td><button type="button" className="min-h-10 px-2 underline" onClick={() => setEditing(v)}>Edit<span className="sr-only"> {v.name}</span></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form key={editing?.id ?? 'new'} onSubmit={submitVan} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-2 lg:grid-cols-5">
          <p className="font-bold uppercase sm:col-span-2 lg:col-span-5">{editing ? `Edit ${editing.name}` : 'Add A Van'}</p>
          <label className="text-xs font-bold uppercase" htmlFor="van-name">Name<input id="van-name" name="name" required defaultValue={editing?.name} placeholder="Van 5 · Thestral" className={FIELD} /></label>
          <label className="text-xs font-bold uppercase" htmlFor="van-reg">Registration<input id="van-reg" name="registration" required defaultValue={editing?.registration} placeholder="HP24 ABC" className={FIELD} /></label>
          <label className="text-xs font-bold uppercase" htmlFor="van-class">Size
            <select id="van-class" name="vehicleClass" defaultValue={editing?.vehicleClass ?? 'light'} className={FIELD}>{VEHICLE_CLASSES.map((c) => <option key={c} value={c}>{VEHICLE_CLASS_LABEL[c]}</option>)}</select>
          </label>
          <label className="text-xs font-bold uppercase" htmlFor="van-capacity">Max Stops<input id="van-capacity" name="capacity" type="number" min={1} max={60} required defaultValue={editing?.capacity ?? 8} className={FIELD} /></label>
          <label className="flex items-center gap-2 text-xs font-bold uppercase" htmlFor="van-active"><input id="van-active" name="active" type="checkbox" defaultChecked={editing?.active ?? true} className="size-5" />In Use</label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
            <button className={PRIMARY}>{editing ? 'Save Van' : 'Add Van'}</button>
            {editing && <button type="button" className={BUTTON} onClick={() => setEditing(null)}>Cancel</button>}
          </div>
        </form>
        <p className="text-xs">Size decides which drivers’ hours rules apply: GB domestic rules up to 3.5 t, assimilated rules with a tachograph over 3.5 t.</p>
      </section>

      <section aria-labelledby="drivers-title" className="space-y-3">
        <h2 id="drivers-title" className="text-2xl uppercase">Drivers</h2>
        <ul className="divide-y-2 divide-foreground border-2 border-foreground text-sm">
          {drivers.map((d) => {
            const van = s.vans.find((v) => v.driverEmail === d.email);
            return <li key={d.email} className="flex flex-wrap justify-between gap-2 p-2"><span>{d.email}{d.active ? '' : ' (inactive)'}</span><span>{van ? van.name : 'No van'}</span></li>;
          })}
        </ul>
        <p className="text-sm">Add or remove drivers in <Link to="/admin/staff" className="underline">Staff</Link>; put them on vans from the <Link to="/driver" className="underline">day board</Link>.</p>
      </section>

      <section aria-labelledby="places-title" className="space-y-3">
        <h2 id="places-title" className="text-2xl uppercase">Saved Places</h2>
        <p className="text-sm">Routes start and finish at the main office unless you choose another place on the route. Lunch stops show up when adding a break.</p>
        <ul className="divide-y-2 divide-foreground border-2 border-foreground text-sm">
          {s.places.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-2">
              <span className="min-w-0"><strong>{p.label}</strong> · {p.id === s.officePlaceId ? 'Main office' : PLACE_LABEL[p.kind]}</span>
              <span className="flex gap-2">
                {p.id !== s.officePlaceId && <button type="button" className={BUTTON} onClick={() => { setOffice(p.id); setMessage(`${p.label} is now the main office.`); }}>Make Main Office</button>}
                {p.id !== s.officePlaceId && <ConfirmButton label="Delete Place" consequence={`${p.label} is removed from the saved places. Routes that use it must be changed first.`} onConfirm={() => setMessage(deletePlace(p.id) ?? 'Place deleted.')} className={BUTTON} />}
              </span>
            </li>
          ))}
        </ul>
        <form onSubmit={submitPlace} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-2 lg:grid-cols-5">
          <p className="font-bold uppercase sm:col-span-2 lg:col-span-5">Add A Place</p>
          <label className="text-xs font-bold uppercase" htmlFor="place-label">Name<input id="place-label" name="label" required placeholder="Hog’s Head Café, Aigburth" className={FIELD} /></label>
          <label className="text-xs font-bold uppercase" htmlFor="place-kind">Type<select id="place-kind" name="kind" defaultValue="lunch" className={FIELD}>{PLACE_KINDS.filter((k) => k !== 'office').map((k) => <option key={k} value={k}>{PLACE_LABEL[k]}</option>)}</select></label>
          <label className="text-xs font-bold uppercase" htmlFor="place-postcode">Postcode<input id="place-postcode" name="postcode" placeholder="L17 7AA" className={FIELD} /></label>
          <label className="text-xs font-bold uppercase" htmlFor="place-lat">Or Latitude<input id="place-lat" name="lat" type="number" step="any" placeholder="53.38" className={FIELD} /></label>
          <label className="text-xs font-bold uppercase" htmlFor="place-lng">And Longitude<input id="place-lng" name="lng" type="number" step="any" placeholder="-2.93" className={FIELD} /></label>
          <button className={`${PRIMARY} sm:col-span-2 lg:col-span-5`}>Add Place</button>
        </form>
      </section>
    </section>
  );
}
