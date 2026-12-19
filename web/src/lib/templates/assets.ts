import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { TemplateDefinition } from "@unfold/templates";

let manifest: Record<string, string> | null = null;

/**
 * Cartella degli asset di un template, con l'impronta del contenuto ("v2-1a2b3c4d5e").
 * La scrive scripts/sync-templates.mjs prima di dev e build.
 */
export function assetDir(t: TemplateDefinition): string {
  if (!manifest || process.env.NODE_ENV === "development") {
    manifest = JSON.parse(readFileSync(path.join(process.cwd(), "public", "t", "manifest.json"), "utf8")) as Record<string, string>;
  }
  const dir = manifest[t.id];
  if (!dir) throw new Error(`Asset del template ${t.id} mancanti: npm run templates:sync`);
  return dir;
}
