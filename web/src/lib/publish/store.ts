import "server-only";

/**
 * Dove finiscono gli inviti pubblicati. Su Cloudflare è il bucket R2 collegato al Worker
 * con il nome INVITI; in locale (next dev/start, test) una cartella su disco, PUBLISH_DIR.
 *
 * Chiavi (le legge anche il Worker che serve gli inviti su /<slug>):
 *   s/<slug>.json                       → quale invito e quale versione mostrare (o un redirect)
 *   i/<invito>/<versione>/index.html    → pagina nella lingua principale; <lingua>.html per le altre
 *   r/<invito>.json                     → regole per le risposte degli ospiti (RSVP)
 *   g/<invito>.json                     → lista invitati: impronte dei link personali e giorni
 *   k/<invito>.json                     → PIN dell'invito, solo come impronta
 *   n/<invito>.json                     → a chi mandare l'avviso delle nuove risposte
 *   x/<invito>.json                     → foto online da cancellare dopo la scadenza (deleteAfter)
 *   e/<invito>.json                     → promemoria un mese prima della scadenza (deleteAfter: quando mandarlo)
 *   p/<proprietario>/<invito>/<foto>.webp → foto caricate (immutabili: il nome è un uuid)
 *   m/<brano>.mp3                       → brani della libreria
 *   t/<template>/<impronta>/…           → file del template (immutabili per impronta)
 */
export type PublishStore = {
  has(key: string): Promise<boolean>;
  /** deleteAfter (AAAA-MM-GG): dopo quel giorno il Worker degli inviti cancella il file, di notte. */
  put(key: string, body: ArrayBuffer | Uint8Array | string, contentType: string, immutable?: boolean, deleteAfter?: string): Promise<void>;
  /** Chiavi che iniziano con prefix (che finisce con "/"). */
  list(prefix: string): Promise<string[]>;
  remove(keys: string[]): Promise<void>;
};

type R2Like = {
  head(key: string): Promise<unknown>;
  put(key: string, body: ArrayBuffer | Uint8Array | string, options?: { httpMetadata?: { contentType?: string; cacheControl?: string }; customMetadata?: Record<string, string> }): Promise<unknown>;
  list(options: { prefix: string; cursor?: string }): Promise<{ objects: Array<{ key: string }>; truncated: boolean; cursor?: string }>;
  delete(keys: string[]): Promise<void>;
};
/** Il database D1 delle risposte (stesso del Worker degli inviti). */
export type D1Like = { prepare(sql: string): D1Statement };
export type D1Statement = {
  bind(...args: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
type AssetsLike = { fetch(input: string | URL): Promise<Response> };
export type CloudflareBindings = { INVITI?: R2Like; ASSETS?: AssetsLike; RSVP?: D1Like };

/** Binding di Cloudflare, se l'app gira su Workers (null con next dev/start). */
export async function cloudflareEnv(): Promise<CloudflareBindings | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    return getCloudflareContext().env as CloudflareBindings;
  } catch {
    return null;
  }
}

const CACHE_IMMUTABLE = "public, max-age=31536000, immutable";
const CACHE_SHORT = "no-cache";

function r2Store(bucket: R2Like): PublishStore {
  return {
    async has(key) {
      return (await bucket.head(key)) !== null;
    },
    async put(key, body, contentType, immutable = false, deleteAfter) {
      await bucket.put(key, body, { httpMetadata: { contentType, cacheControl: immutable ? CACHE_IMMUTABLE : CACHE_SHORT }, ...(deleteAfter && { customMetadata: { deleteAfter } }) });
    },
    async list(prefix) {
      const keys: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await bucket.list({ prefix, cursor });
        keys.push(...page.objects.map((o) => o.key));
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      return keys;
    },
    async remove(keys) {
      for (let i = 0; i < keys.length; i += 1000) await bucket.delete(keys.slice(i, i + 1000));
    },
  };
}

async function diskStore(root: string): Promise<PublishStore> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const file = (key: string) => {
    const full = path.resolve(root, key);
    if (!full.startsWith(path.resolve(root) + path.sep)) throw new Error("Chiave non valida");
    return full;
  };
  return {
    async has(key) {
      try {
        await fs.access(file(key));
        return true;
      } catch {
        return false;
      }
    },
    async put(key, body) {
      const f = file(key);
      await fs.mkdir(path.dirname(f), { recursive: true });
      await fs.writeFile(f, typeof body === "string" ? body : new Uint8Array(body as ArrayBuffer));
    },
    async list(prefix) {
      const names = await fs.readdir(file(prefix), { recursive: true, withFileTypes: true }).catch(() => []);
      return names.filter((n) => n.isFile()).map((n) => path.relative(root, path.join(n.parentPath, n.name)));
    },
    async remove(keys) {
      await Promise.all(keys.map((k) => fs.rm(file(k), { force: true })));
    },
  };
}

export async function publishStore(): Promise<PublishStore> {
  const env = await cloudflareEnv();
  if (env?.INVITI) return r2Store(env.INVITI);
  if (env) throw new Error("Bucket R2 INVITI non collegato al Worker");
  return diskStore(process.env.PUBLISH_DIR ?? `${process.cwd()}/.published`);
}

/** Un file del template come lo serve l'app (public/t/…): dagli asset del Worker o dal disco. */
export async function readPublicFile(pathname: string): Promise<ArrayBuffer> {
  const env = await cloudflareEnv();
  if (env?.ASSETS) {
    const res = await env.ASSETS.fetch(new URL(pathname, "https://assets.invalid"));
    if (!res.ok) throw new Error(`File del template mancante: ${pathname} (${res.status})`);
    return res.arrayBuffer();
  }
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const buf = await fs.readFile(path.join(process.cwd(), "public", pathname));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}
