import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="main narrow">
        <section className="scallop-card">
          <p className="caps">404</p>
          <h1 className="title">Pagina non trovata</h1>
        </section>
      </main>
    </>
  );
}
