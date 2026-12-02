import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Client con la chiave di servizio: salta la RLS. Si usa SOLO per la pulizia notturna,
 * l'export dei dati e l'eliminazione dell'account, dopo aver controllato chi chiede.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY mancante");
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Tutti i file di una cartella dello storage (anche nelle sottocartelle). */
export async function listAll(admin: ReturnType<typeof createAdminClient>, bucket: string, prefix: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (dir: string) => {
    for (let offset = 0; ; offset += 1000) {
      const { data } = await admin.storage.from(bucket).list(dir, { limit: 1000, offset });
      if (!data?.length) return;
      for (const f of data) {
        const p = dir ? `${dir}/${f.name}` : f.name;
        if (f.id) out.push(p);
        else await walk(p);
      }
      if (data.length < 1000) return;
    }
  };
  await walk(prefix);
  return out;
}

export async function removeAll(admin: ReturnType<typeof createAdminClient>, bucket: string, prefix: string): Promise<number> {
  const files = await listAll(admin, bucket, prefix);
  for (let i = 0; i < files.length; i += 100) await admin.storage.from(bucket).remove(files.slice(i, i + 100));
  return files.length;
}
