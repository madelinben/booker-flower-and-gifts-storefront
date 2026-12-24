import { resetDemo } from '~/demo/demo-store';

/** Always-visible flags for the public demo: a hazard banner, a corner badge and a faint TEST DATA watermark. */
export function DemoOverlay() {
  return (
    <>
      <aside aria-label="Demo notice" className="demo-hazard border-b-2 border-foreground text-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 bg-blush px-4 py-3 text-sm">
          <p className="min-w-0 basis-full sm:basis-0 sm:flex-1">
            <strong className="mr-2 inline-block bg-foreground px-2 py-0.5 text-blush uppercase">Test data</strong>
            Portfolio demo of the Booker Flowers &amp; Gifts delivery manager by Ben Madelin. Every name, address, van and order is made up. Nothing is emailed or delivered.
          </p>
          <button type="button" onClick={() => { resetDemo(); window.location.reload(); }} className="min-h-10 font-bold underline">Reset Test Data</button>
        </div>
      </aside>
      <p aria-hidden className="demo-badge pointer-events-none fixed right-3 bottom-3 z-50 border-2 border-foreground bg-accent px-3 py-1 text-xs font-bold tracking-widest text-white uppercase">Test data</p>
      <div aria-hidden className="demo-watermark pointer-events-none fixed inset-0 z-40" />
    </>
  );
}
