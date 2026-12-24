import { useState, type FormEvent } from 'react';
import { demoLocate, PLACE_KINDS, type PlaceKind, type SavedPlace } from '~/demo/demo-seed';
import { savePlace } from '~/demo/fleet';
import { liverpoolDistrict } from '~/domain/delivery/delivery-rules';
import { ALERT, FIELD, LABEL, PRIMARY } from '~/features/ui-classes';

export const PLACE_KIND_LABEL: Record<PlaceKind, string> = { office: 'Main office', depot: 'Depot', lunch: 'Lunch stop', other: 'Other' };
const isPlaceKind = (v: string): v is PlaceKind => (PLACE_KINDS as readonly string[]).includes(v);

/** Add or edit a saved place: by Liverpool postcode (placed by district in the demo) or exact latitude and longitude. */
export function PlaceForm({ place, onSaved }: { place?: SavedPlace; onSaved: () => void }) {
  const [error, setError] = useState('');
  const id = place ? `place-${place.id}` : 'place-new';
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const kind = String(f.get('kind'));
    const postcode = String(f.get('postcode') ?? '').trim();
    const lat = String(f.get('lat') ?? '');
    const lng = String(f.get('lng') ?? '');
    const located = lat && lng ? { lat: Number(lat), lng: Number(lng) } : postcode ? demoLocate(liverpoolDistrict(postcode), postcode) : place ? { lat: place.lat, lng: place.lng } : null;
    if (!isPlaceKind(kind) || !located || !Number.isFinite(located.lat) || !Number.isFinite(located.lng)) { setError('Give a Liverpool postcode (L1–L36) or a latitude and longitude.'); return; }
    setError('');
    savePlace({ id: place?.id ?? null, kind: place?.kind === 'office' ? 'office' : kind, label: String(f.get('label')).trim(), ...located });
    if (!place) e.currentTarget.reset();
    onSaved();
  }
  return (
    <form onSubmit={submit} className="grid gap-3 border-2 border-foreground p-4 sm:grid-cols-2" aria-label={place ? `Edit ${place.label}` : 'New place'}>
      <label className={LABEL} htmlFor={`${id}-label`}>Name<input id={`${id}-label`} name="label" required maxLength={80} defaultValue={place?.label} placeholder="Hog’s Head Café, Aigburth" className={FIELD} /></label>
      <label className={LABEL} htmlFor={`${id}-kind`}>Type
        <select id={`${id}-kind`} name="kind" defaultValue={place?.kind ?? 'lunch'} disabled={place?.kind === 'office'} className={FIELD}>
          {PLACE_KINDS.filter((k) => k !== 'office' || place?.kind === 'office').map((k) => <option key={k} value={k}>{PLACE_KIND_LABEL[k]}</option>)}
        </select>
      </label>
      <label className={LABEL} htmlFor={`${id}-postcode`}>Postcode<input id={`${id}-postcode`} name="postcode" placeholder="L17 7AA" className={FIELD} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className={LABEL} htmlFor={`${id}-lat`}>Or Latitude<input id={`${id}-lat`} name="lat" type="number" step="any" defaultValue={place?.lat} className={`${FIELD} tabular-nums`} /></label>
        <label className={LABEL} htmlFor={`${id}-lng`}>Longitude<input id={`${id}-lng`} name="lng" type="number" step="any" defaultValue={place?.lng} className={`${FIELD} tabular-nums`} /></label>
      </div>
      {error && <p role="alert" className={`${ALERT} sm:col-span-2`}>{error}</p>}
      <button className={`${PRIMARY} sm:col-span-2`}>{place ? 'Save Place' : 'Add Place'}</button>
    </form>
  );
}
