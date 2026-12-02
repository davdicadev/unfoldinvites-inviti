import { getCurrentUser } from "@/lib/auth/session";
import { collectUserData } from "../data";

/** "Scarica i vostri dati": un file JSON con tutto quello che riguarda l'account. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Accesso richiesto", { status: 401 });
  const data = await collectUserData(user.id, user.email);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="unfold-dati-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
