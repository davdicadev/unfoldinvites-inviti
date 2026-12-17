// @ts-check
import { defineConfig } from 'astro/config';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import { config } from './src/config.ts';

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
  // CSP rigorosa: Astro calcola gli hash degli script e degli stili della pagina e li mette
  // in un <meta http-equiv="Content-Security-Policy">. Gli altri header sono in public/_headers.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "media-src 'self'",
        // Worker della lista d'attesa e Cloudflare Web Analytics.
        `connect-src 'self' ${new URL(config.apiBase).origin} https://cloudflareinsights.com`,
        // Turnstile (controllo anti-robot) gira in un iframe di Cloudflare.
        'frame-src https://challenges.cloudflare.com',
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      scriptDirective: {
        resources: ["'self'", 'https://challenges.cloudflare.com', 'https://static.cloudflareinsights.com'],
      },
    },
  },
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
