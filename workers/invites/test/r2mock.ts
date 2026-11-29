// R2 finto, in memoria, per i test del Worker in Node.
type Stored = { body: Uint8Array; contentType?: string };

export class MemoryR2 {
  store = new Map<string, Stored>();

  async put(key: string, value: string | ArrayBuffer | Uint8Array, opts?: { httpMetadata?: { contentType?: string } }) {
    const body = typeof value === "string" ? new TextEncoder().encode(value) : new Uint8Array(value as ArrayBuffer);
    this.store.set(key, { body, contentType: opts?.httpMetadata?.contentType });
    return {};
  }
  async head(key: string) {
    return this.store.has(key) ? { key } : null;
  }
  async get(key: string) {
    const s = this.store.get(key);
    if (!s) return null;
    return {
      body: new Blob([s.body]).stream(),
      httpEtag: `"${key.length}-${s.body.length}"`,
      writeHttpMetadata(h: Headers) { if (s.contentType) h.set("Content-Type", s.contentType); },
      async json() { return JSON.parse(new TextDecoder().decode(s.body)); },
      async text() { return new TextDecoder().decode(s.body); },
    };
  }
  async delete(keys: string | string[]) {
    for (const k of Array.isArray(keys) ? keys : [keys]) this.store.delete(k);
  }
  async list(opts: { prefix?: string; delimiter?: string; cursor?: string }) {
    const prefix = opts.prefix ?? "";
    const keys = [...this.store.keys()].filter((k) => k.startsWith(prefix)).sort();
    if (opts.delimiter) {
      const prefixes = new Set<string>();
      const objects: { key: string }[] = [];
      for (const k of keys) {
        const rest = k.slice(prefix.length);
        const i = rest.indexOf(opts.delimiter);
        if (i === -1) objects.push({ key: k });
        else prefixes.add(prefix + rest.slice(0, i + 1));
      }
      return { objects, delimitedPrefixes: [...prefixes], truncated: false };
    }
    return { objects: keys.map((key) => ({ key })), delimitedPrefixes: [], truncated: false };
  }
}
