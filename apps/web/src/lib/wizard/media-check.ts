// Controllo delle foto nei contenuti salvati: le richieste al server si possono falsificare,
// quindi ogni "src" deve essere un asset del template o una foto caricata in questo invito.

export /** Percorsi dei campi "src" che non sono asset del template né foto caricate in questo invito. */
function mediaProblems(value: unknown, ownPrefix: string, path = ""): string[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => mediaProblems(v, ownPrefix, `${path}/${i}`));
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) => {
    if (k === "src" && path !== "/music" && typeof v === "string") {
      const ok = /^assets\/[a-z0-9/_.-]+$/i.test(v) && !v.includes("..")
        || (v.startsWith(`upload://${ownPrefix}`) && /^upload:\/\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(v));
      return ok ? [] : [`${path}/src`];
    }
    return mediaProblems(v, ownPrefix, `${path}/${k}`);
  });
}

