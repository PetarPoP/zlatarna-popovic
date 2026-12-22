import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';
import react from '@astrojs/react';
import { d1, r2 } from '@emdash-cms/cloudflare';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';

/** The public address. Admin passkeys work only on this address, so a new domain means signing up again. */
const site = 'https://zlatarna-popovic.pop-sites.workers.dev';

export default defineConfig({
  site,
  output: 'server',
  adapter: cloudflare(),
  // Finished pages stay in Cloudflare's cache until something is published in the CMS.
  cache: { provider: cacheCloudflare() },
  // Addresses of the previous site.
  redirects: {
    '/admin': '/_emdash/admin',
    '/admin/login': '/_emdash/admin',
    '/usluge/lasersko-graviranje': '/#graviranje',
    '/usluge/prstenje-po-zelji': '/#vere',
    '/usluge/ekskluzivni-satovi': '/#satovi',
  },
  integrations: [
    react(),
    emdash({
      database: d1({ binding: 'DB', session: 'auto', coalesce: true }),
      storage: r2({ binding: 'MEDIA' }),
      siteUrl: site,
      // Decoding every photo costs too much CPU for Workers Free, and the site has no blurred placeholders.
      imagePlaceholders: false,
      plugins: [
        {
          id: 'termini',
          version: '1.0.0',
          format: 'native',
          entrypoint: '/src/plugins/termini.ts',
          adminPages: [{ path: '/termini', label: 'Termini', icon: 'calendar' }],
        },
      ],
    }),
  ],
  devToolbar: { enabled: false },
});
