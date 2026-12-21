import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Small dependency-free slippy map on OpenStreetMap tiles: route lines, clickable numbered markers, zoom, fit and drag.
 * Tile use follows the OSMF policy: https only, attribution always visible, browser caching, no prefetch beyond the view.
 * shortcut: tile.openstreetmap.org is best-effort and for light use; point OSM_TILE_URL at a hosted provider for production traffic.
 */
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 18;

export interface MapPoint { lat: number; lng: number }
export type MarkerTone = 'stop' | 'done' | 'failed' | 'break' | 'place';
export interface MapMarker { id: string; point: MapPoint; label: string; title: string; tone: MarkerTone }
export interface MapPath { id: string; points: MapPoint[]; tone: number }

const TONE: Record<MarkerTone, string> = {
  stop: 'bg-background text-foreground',
  done: 'bg-primary text-primary-foreground',
  failed: 'bg-accent text-white',
  break: 'bg-blush text-foreground',
  place: 'bg-foreground text-background',
};
const PATH_COLOURS = ['var(--primary)', 'var(--accent)', '#0a0a0a', '#b8860b'];

function project(p: MapPoint, zoom: number) {
  const scale = TILE * 2 ** zoom;
  const sin = Math.sin((p.lat * Math.PI) / 180);
  return { x: ((p.lng + 180) / 360) * scale, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale };
}

export function OsmMap({ markers, paths, selectedId, onSelect, height = 420, label }: {
  markers: MapMarker[]; paths: MapPath[]; selectedId?: string | null; onSelect?: (id: string) => void; height?: number; label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [view, setView] = useState<{ zoom: number; x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const all = useMemo(() => [...markers.map((m) => m.point), ...paths.flatMap((p) => p.points)], [markers, paths]);
  const fitted = useMemo(() => {
    if (!all.length) return { zoom: 11, x: project({ lat: 53.4, lng: -2.9 }, 11).x, y: project({ lat: 53.4, lng: -2.9 }, 11).y };
    for (let zoom = MAX_ZOOM - 1; zoom >= MIN_ZOOM; zoom--) {
      const pts = all.map((p) => project(p, zoom));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      if (Math.max(...xs) - Math.min(...xs) <= width - 80 && Math.max(...ys) - Math.min(...ys) <= height - 80) {
        return { zoom, x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 };
      }
    }
    return { zoom: MIN_ZOOM, ...project(all[0], MIN_ZOOM) };
  }, [all, width, height]);
  const current = view ?? fitted;
  const left = current.x - width / 2;
  const top = current.y - height / 2;
  const at = (p: MapPoint) => { const q = project(p, current.zoom); return { x: q.x - left, y: q.y - top }; };

  const tiles = [];
  const count = 2 ** current.zoom;
  for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + height) / TILE); ty++) {
    if (ty < 0 || ty >= count) continue;
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width) / TILE); tx++) {
      const wrapped = ((tx % count) + count) % count;
      tiles.push({ key: `${current.zoom}-${tx}-${ty}`, src: OSM_TILE_URL.replace('{z}', String(current.zoom)).replace('{x}', String(wrapped)).replace('{y}', String(ty)), x: tx * TILE - left, y: ty * TILE - top });
    }
  }

  const zoomBy = (delta: number) => {
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, current.zoom + delta));
    const factor = 2 ** (zoom - current.zoom);
    setView({ zoom, x: current.x * factor, y: current.y * factor });
  };

  return (
    <figure className="relative mt-4 border-2 border-foreground">
      <div
        ref={box}
        role="group"
        aria-label={label}
        className="relative cursor-grab touch-none overflow-hidden bg-border/20 select-none"
        style={{ height }}
        onPointerDown={(e) => {
          if (e.target instanceof HTMLButtonElement) return;
          drag.current = { x: e.clientX, y: e.clientY, cx: current.x, cy: current.y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d) setView({ zoom: current.zoom, x: d.cx - (e.clientX - d.x), y: d.cy - (e.clientY - d.y) });
        }}
        onPointerUp={() => { drag.current = null; }}
      >
        {tiles.map((t) => <img key={t.key} src={t.src} alt="" width={TILE} height={TILE} draggable={false} className="absolute max-w-none" style={{ left: t.x, top: t.y }} />)}
        <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden>
          {paths.map((p) => (
            <polyline key={p.id} points={p.points.map((pt) => { const q = at(pt); return `${q.x},${q.y}`; }).join(' ')} fill="none" stroke={PATH_COLOURS[p.tone % PATH_COLOURS.length]} strokeWidth={4} strokeLinejoin="round" strokeDasharray={p.tone % 2 ? '10 6' : undefined} />
          ))}
        </svg>
        {markers.map((m) => {
          const q = at(m.point);
          const selected = m.id === selectedId;
          return (
            <button
              key={m.id}
              type="button"
              title={m.title}
              aria-label={m.title}
              aria-pressed={selected}
              onClick={() => onSelect?.(m.id)}
              className={`absolute flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center border-2 border-foreground text-xs font-extrabold ${TONE[m.tone]} ${selected ? 'z-10 scale-125 shadow-[3px_3px_0_var(--foreground)]' : ''}`}
              style={{ left: q.x, top: q.y }}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      <div className="absolute top-2 right-2 flex flex-col border-2 border-foreground bg-background">
        <button type="button" onClick={() => zoomBy(1)} aria-label="Zoom In" className="min-h-10 min-w-10 font-bold">+</button>
        <button type="button" onClick={() => zoomBy(-1)} aria-label="Zoom Out" className="min-h-10 min-w-10 border-t-2 border-foreground font-bold">−</button>
        <button type="button" onClick={() => setView(null)} aria-label="Fit Route" className="min-h-10 min-w-10 border-t-2 border-foreground text-xs font-bold">Fit</button>
      </div>
      <figcaption className="absolute right-0 bottom-0 bg-background/90 px-2 py-0.5 text-[11px]">
        © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors ·{' '}
        <a className="underline" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Report A Map Issue</a>
      </figcaption>
    </figure>
  );
}
