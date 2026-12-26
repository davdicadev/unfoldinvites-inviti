import "server-only";

/** Dove gli ospiti aprono gli inviti: unfoldinvites.com in produzione, lo staging sul suo dominio. */
export function inviteOrigin(): string {
  return process.env.INVITE_ORIGIN ?? process.env.APP_ORIGIN ?? "https://unfoldinvites.com";
}

export function inviteUrl(slug: string): string {
  return `${inviteOrigin()}/${slug}`;
}

/** Come si mostra agli sposi: senza https://. */
export function inviteLabel(slug: string): string {
  return inviteUrl(slug).replace(/^https?:\/\//, "");
}
