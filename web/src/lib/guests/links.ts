import "server-only";
import { createHash, createHmac } from "node:crypto";
import { cloudflareEnv } from "@/lib/publish/store";

/** Segreto da cui si ricavano link personali e PIN: se cambia, quelli già mandati non valgono più. */
export async function linkSecret(): Promise<string> {
  if (process.env.GUEST_LINK_SECRET) return process.env.GUEST_LINK_SECRET;
  if (await cloudflareEnv()) throw new Error("GUEST_LINK_SECRET mancante");
  return "solo-in-locale";
}

/**
 * Codice del link personale di un nucleo: /<slug>?i=<codice>. Si ricava da un segreto
 * dell'ambiente e dall'id del nucleo, quindi non si salva: su R2 ne va solo l'impronta.
 */
export async function guestCoder(invitationId: string): Promise<(guestId: string) => string> {
  const secret = await linkSecret();
  return (guestId) => base32(createHmac("sha256", secret).update(`ospite:${invitationId}:${guestId}`).digest().subarray(0, 10));
}

export const codeHash = (code: string) => createHash("sha256").update(code).digest("hex");

/** 5 bit per carattere, minuscoli, senza segni ambigui per un link (10 byte: 16 caratteri). */
export function base32(bytes: Uint8Array): string {
  const abc = "abcdefghijklmnopqrstuvwxyz234567";
  const bits = [...bytes].map((b) => b.toString(2).padStart(8, "0")).join("");
  return bits.match(/.{5}/g)!.map((b) => abc[parseInt(b, 2)]).join("");
}
