// Le richieste al server si possono falsificare: ogni "src" dei contenuti deve essere un
// asset del template o una foto caricata in questo invito. Mai indirizzi esterni.

/** Percorsi dei campi "src" non ammessi. */
export function mediaProblems(value: unknown, ownPrefix: string, path = ""): string[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => mediaProblems(v, ownPrefix, `${path}/${i}`));
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) => {
    if (k === "src" && typeof v === "string") {
      const templateAsset = /^assets\/[a-z0-9/_.-]+$/i.test(v) && !v.includes("..");
      const ownUpload = v.startsWith(`upload://${ownPrefix}`) && /^upload:\/\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(v);
      return templateAsset || ownUpload ? [] : [`${path}/src`];
    }
    return mediaProblems(v, ownPrefix, `${path}/${k}`);
  });
}
