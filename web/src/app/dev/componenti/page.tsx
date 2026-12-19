import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Showcase } from "./Showcase";

export const metadata: Metadata = { title: "Componenti" };

// Vetrina dei componenti base: in locale e nelle anteprime, mai in produzione.
export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <Showcase />;
}
