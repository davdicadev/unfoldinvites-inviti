import "server-only";
import type { TemplateDefinition } from "@unfold/templates";
// Scritto da scripts/sync-templates.mjs prima di dev, build, typecheck e test. Si importa invece
// di leggerlo dal disco perché su Cloudflare Workers non c'è un file system.
import generated from "../../../public/t/manifest.json";

const manifest: Record<string, string> = generated;

/**
 * Cartella degli asset di un template, con l'impronta del contenuto ("v2-1a2b3c4d5e").
 * La scrive scripts/sync-templates.mjs prima di dev e build.
 */
export function assetDir(t: TemplateDefinition): string {
  const dir = manifest[t.id];
  if (!dir) throw new Error(`Asset del template ${t.id} mancanti: npm run templates:sync`);
  return dir;
}
