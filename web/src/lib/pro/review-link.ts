import "server-only";
import { createHash, createHmac } from "node:crypto";
import { base32, linkSecret } from "@/lib/guests/links";

/**
 * Codice del link di approvazione (160 bit). Si ricava da un segreto dell'ambiente e dall'id del
 * collegamento: nel database c'è solo l'impronta, e un promemoria manda lo stesso link.
 */
export async function reviewToken(accessId: string): Promise<string> {
  return base32(createHmac("sha256", await linkSecret()).update(`approva:${accessId}`).digest().subarray(0, 20));
}
export const reviewHash = (token: string) => createHash("sha256").update(token).digest("hex");
export const REVIEW_TOKEN = /^[a-z2-7]{32}$/;

export async function reviewUrl(accessId: string): Promise<string> {
  return `${process.env.APP_ORIGIN ?? "https://unfoldinvites.com"}/app/approva/${await reviewToken(accessId)}`;
}
