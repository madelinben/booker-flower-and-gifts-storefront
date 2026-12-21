import { Link } from '@tanstack/react-router';
import { resetDemo } from '~/demo/demo-store';

/** Always-visible flags for the public demo: a hazard banner, a corner badge and a faint TEST DATA watermark. */
export function DemoOverlay() {
  return (
    <>
      <aside aria-label="Demo notice" className="demo-hazard border-b-2 border-foreground text-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 bg-blush px-4 py-3 text-sm">
          <p className="min-w-0 flex-1">
            <strong className="mr-2 inline-block bg-foreground px-2 py-0.5 text-blush uppercase">Test data</strong>
            Portfolio demo of the Booker Flowers &amp; Gifts system by Ben Madelin. Every name, address and order is made up. Nothing is paid for, emailed or delivered.
          </p>
          <nav aria-label="Demo" className="flex flex-wrap gap-x-4 font-bold">
            <Link to="/admin" className="min-h-10 content-center underline">Dashboard</Link>
            <Link to="/driver" className="min-h-10 content-center underline">Driver portal</Link>
            <button type="button" onClick={() => { resetDemo(); window.location.reload(); }} className="min-h-10 underline">Reset test data</button>
          </nav>
        </div>
      </aside>
      <p aria-hidden className="pointer-events-none fixed right-3 bottom-3 z-50 border-2 border-foreground bg-accent px-3 py-1 text-xs font-bold tracking-widest text-white uppercase shadow-[3px_3px_0_var(--foreground)]">Test data</p>
      <div aria-hidden className="demo-watermark pointer-events-none fixed inset-0 z-40" />
    </>
  );
}

/** Stand-in shop details for the demo, so no one rings the real shop about a test order. */
export function DemoShopAddress({ className = '' }: { className?: string }) {
  return (
    <address className={`not-italic ${className}`}>
      Demo shop, not a real address<br />93 Diagon Alley, Liverpool L1 0HP<br />0151 496 0000 (fictional number)
    </address>
  );
}
