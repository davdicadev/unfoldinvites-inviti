import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Su Cloudflare Workers Ajv non può compilare a runtime: si usano i validatori generati.
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "@unfold/templates", importNames: ["createValidator"], message: "Usate validatorFor (codice generato in anticipo, funziona su Cloudflare Workers)." }] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Asset dei template copiati da scripts/sync-templates.mjs.
    "public/t/**",
    // Compilazione per Cloudflare (OpenNext, wrangler).
    ".open-next/**",
    ".wrangler/**", ".published/**",
  ]),
]);

export default eslintConfig;
