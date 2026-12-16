// @ts-check
import { defineConfig } from 'astro/config';

// BASE_PATH: '/' su unfoldinvites.com; '/unfoldinvites-inviti/landing/' per l'anteprima su GitHub Pages.
const base = process.env.BASE_PATH || '/';
const site = process.env.SITE_URL || 'https://unfoldinvites.com';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
});
