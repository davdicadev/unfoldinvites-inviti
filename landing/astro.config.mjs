// @ts-check
import { defineConfig } from 'astro/config';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';

// BASE_PATH: '/' su unfoldinvites.com; '/unfoldinvites-inviti/landing/' per l'anteprima su GitHub Pages.
const base = process.env.BASE_PATH || '/';
const site = process.env.SITE_URL || 'https://unfoldinvites.com';

// Browser supportati: vedi "browserslist" in package.json.
const browsers = browserslist();

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  vite: {
    css: {
      transformer: 'lightningcss',
      lightningcss: { targets: browserslistToTargets(browsers) },
    },
    build: {
      cssMinify: 'lightningcss',
      // JavaScript compatibile con Safari/iOS 15 e successivi.
      target: ['chrome111', 'edge111', 'firefox115', 'safari15'],
    },
  },
});
