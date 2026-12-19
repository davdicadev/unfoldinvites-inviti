import { health } from "@/lib/health";

export function GET() {
  return Response.json(health(), { headers: { "Cache-Control": "no-store" } });
}
