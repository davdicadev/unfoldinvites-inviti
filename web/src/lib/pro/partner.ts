import "server-only";
import { redirect } from "next/navigation";
import { requireStudio } from "./server";

/** Pagine che servono solo a uno studio già approvato. */
export async function requirePartner() {
  const s = await requireStudio();
  if (s.studio.status === "pending") redirect("/pro");
  return s;
}
