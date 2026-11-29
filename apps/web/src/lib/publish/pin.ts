import "server-only";
import { pbkdf2Sync, randomBytes } from "node:crypto";

/** Hash del PIN per il Worker: PBKDF2-SHA256, 100.000 iterazioni, sale casuale (stesso schema del Worker). */
export function hashPin(pin: string): { hash: string; salt: string } {
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(pin, salt, 100_000, 32, "sha256");
  return { hash: hash.toString("hex"), salt: salt.toString("hex") };
}
