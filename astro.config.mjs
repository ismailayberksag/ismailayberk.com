import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// Pages stay static; only routes that opt out of prerendering (e.g. /api/youtube) run as Vercel functions.
export default defineConfig({
  site: 'https://ismailayberk.com',
  trailingSlash: 'ignore',
  adapter: vercel(),
});
