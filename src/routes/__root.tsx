import { HeadContent, Link, Outlet, Scripts, createRootRoute } from '@tanstack/react-router';
import { Ladybird } from '~/components/Ladybird';
import { DemoOverlay } from '~/features/demo-mode/DemoOverlay/DemoOverlay';
import { IS_DEMO } from '~/features/demo-mode/is-demo';
import appCss from '~/styles/global.css?url';

/** Staff-only delivery manager: there is no public site, so nothing is indexed. */
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Delivery Manager | Booker Flowers & Gifts' },
      { name: 'description', content: 'Orders, customers, vans and delivery routes for Booker Flowers & Gifts.' },
      { name: 'theme-color', content: '#ffffff' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
    links: [{ rel: 'icon', type: 'image/svg+xml', href: `${import.meta.env.BASE_URL}favicon.svg` }, { rel: 'stylesheet', href: appCss }],
  }),
  component: Root,
});

const nav = [['/admin', 'Admin'], ['/driver', 'Driver']] as const;

function Root() {
  return (
    <html lang="en-GB">
      <head><HeadContent /></head>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3">Skip To Content</a>
        {IS_DEMO && <DemoOverlay />}
        <header className="border-b-2 border-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4">
            <Link to="/admin" className="flex items-center gap-3 font-display text-2xl font-extrabold leading-none" aria-label="Booker Flowers & Gifts delivery manager home">
              <Ladybird className="size-9" />
              <span translate="no">Booker <span className="block text-[0.7rem] tracking-[0.3em] text-muted uppercase">Delivery Manager</span></span>
            </Link>
            <nav aria-label="Main" className="flex gap-2 text-sm font-bold uppercase">
              {nav.map(([to, label]) => <Link key={to} to={to} className="min-h-10 content-center border-2 border-foreground px-4" activeProps={{ className: 'bg-foreground text-background' }}>{label}</Link>)}
            </nav>
          </div>
        </header>
        <main id="main" className="scroll-mt-4"><Outlet /></main>
        <footer className="mt-24 border-t-2 border-foreground">
          <p className="mx-auto max-w-6xl px-4 py-6 text-sm"><span translate="no">Booker Flowers &amp; Gifts</span> · Delivery Manager · Staff only</p>
        </footer>
        <Scripts />
      </body>
    </html>
  );
}
