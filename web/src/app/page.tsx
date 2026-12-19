import { redirect } from "next/navigation";

// In produzione la radice del dominio è la landing (instradata da Cloudflare).
// Qui serve solo in locale e nelle anteprime: porta all'area sposi.
export default function Home() {
  redirect("/app");
}
