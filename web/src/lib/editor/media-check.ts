// Le richieste al server si possono falsificare: ogni "src" dei contenuti deve essere un
// asset del template o una foto caricata in questo invito. Mai indirizzi esterni.

export const PHOTO_BUCKET = "invitation-photos";
const UPLOAD = /^upload:\/\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

/** Percorso nello storage di una foto caricata in questo invito (null se non lo è). */
export function uploadPath(src: string, invitationId: string): string | null {
  const m = UPLOAD.exec(src);
  return m && m[2] === invitationId ? src.slice("upload://".length) : null;
}

/** Percorsi dei campi "src" non ammessi. */
export function mediaProblems(value: unknown, invitationId: string, path = ""): string[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => mediaProblems(v, invitationId, `${path}/${i}`));
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) => {
    if (k === "src" && typeof v === "string") {
      const templateAsset = /^assets\/[a-z0-9/_.-]+$/i.test(v) && !v.includes("..");
      const libraryTrack = path === "/music" && /^library:\/\/[a-z0-9][a-z0-9-]{0,80}\.mp3$/.test(v);
      return templateAsset || libraryTrack || uploadPath(v, invitationId) ? [] : [`${path}/src`];
    }
    return mediaProblems(v, invitationId, `${path}/${k}`);
  });
}

/** Tutte le foto caricate citate nei contenuti (percorsi nello storage). */
export function uploadRefs(value: unknown, invitationId: string, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => uploadRefs(v, invitationId, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k === "src" && typeof v === "string") {
        const p = uploadPath(v, invitationId);
        if (p) out.add(p);
      } else uploadRefs(v, invitationId, out);
    }
  }
  return out;
}
