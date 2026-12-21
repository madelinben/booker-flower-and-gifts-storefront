import { defineConfig, loadEnv } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const SOURCE = new URL('./src', import.meta.url).pathname;

/**
 * Demo build (GitHub Pages): set DEMO_BASE to the Pages sub-path. It builds a static single-page app and swaps every
 * server data action for its in-browser test-data twin in `src/demo/` (same file name, same exports). See docs/ARCHITECTURE.md.
 */
const DEMO_ACTIONS = /^~\/data\/\w+\/((?:catalog|order|customer|route|staff)-actions|fetch-staff)$/;

export default defineConfig(({ mode }) => {
  const demoBase = loadEnv(mode, '.', 'DEMO_').DEMO_BASE;
  return {
    base: demoBase || '/',
    // GitHub Pages runs Jekyll unless the site root has .nojekyll, and Jekyll drops files starting with "_" (dynamic
    // routes such as `$id.tsx` build to `_id-*.js`). PR previews live in a sub-folder, so prefix every demo chunk.
    ...(demoBase ? { build: { rollupOptions: { output: { chunkFileNames: 'assets/chunk-[name]-[hash].js' } } } } : {}),
    resolve: {
      alias: [
        ...(demoBase ? [{ find: DEMO_ACTIONS, replacement: `${SOURCE}/demo/$1.ts` }, { find: 'cloudflare:workers', replacement: `${SOURCE}/demo/cloudflare-workers.ts` }] : []),
        { find: '~', replacement: SOURCE },
      ],
    },
    plugins: [
      demoBase ? null : cloudflare({ viteEnvironment: { name: 'ssr' } }),
      tanstackStart(demoBase ? { spa: { enabled: true, prerender: { outputPath: '/index.html' } } } : undefined),
      viteReact(),
      tailwindcss(),
    ],
  };
});
