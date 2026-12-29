import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { linkSecret } from "@/lib/guests/links";
import { publishStore } from "@/lib/publish/store";

/** Le 4 cifre del PIN: ricavate dal segreto dell'ambiente, mai salvate. */
export async function invitationPin(invitationId: string, version: number | null): Promise<string | null> {
  if (!version) return null;
  const n = createHmac("sha256", await linkSecret()).update(`pin:${invitationId}:${version}`).digest().readUInt32BE(0);
  return String(n % 10_000).padStart(4, "0");
}

/** Accende, cambia o spegne il PIN nel Worker degli inviti (workers/inviti/src/pin.js): vale subito. */
export async function writeLock(invitationId: string, pin: string | null): Promise<void> {
  const key = randomBytes(24).toString("hex");
  const lock = pin ? { pin: createHash("sha256").update(`${key}:${pin}`).digest("hex"), key } : { pin: null };
  await (await publishStore()).put(`k/${invitationId}.json`, JSON.stringify(lock), "application/json");
}
