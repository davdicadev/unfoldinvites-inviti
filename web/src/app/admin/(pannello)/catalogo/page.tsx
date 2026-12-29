import type { Metadata } from "next";
import { ActionButton, ActionSwitch } from "@/components/admin/ActionButton";
import { MusicUpload } from "@/components/admin/MusicUpload";
import styles from "@/components/admin/Panel.module.css";
import { moveInCatalog, setCatalogFlag } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/server";
import { libraryUrl } from "@/lib/editor/music";

export const metadata: Metadata = { title: "Template e musica" };
const PRODUCT = { invitation: "Invito", save_the_date: "Save the Date", save_the_date_popup: "3D Pop-Up" };

export default async function CatalogPage() {
  const { supabase } = await requireAdmin();
  const [{ data: templates }, { data: tracks }] = await Promise.all([
    supabase.from("templates").select("id, name, product, is_published, is_featured").order("sort_order").order("id"),
    supabase.from("music_tracks").select("id, title, mood, file_path, duration_seconds, is_basic, is_published, rights_verified").order("sort_order").order("id"),
  ]);
  const move = (table: "templates" | "music_tracks", id: string) => (
    <span className={styles.action}>
      <ActionButton action={moveInCatalog.bind(null, table, id, -1)}>Su</ActionButton>
      <ActionButton action={moveInCatalog.bind(null, table, id, 1)}>Giù</ActionButton>
    </span>
  );
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">Catalogo</p>
          <h1 className="title">Template e musica</h1>
        </div>
      </div>
      <section className={styles.card}>
        <h2>Template</h2>
        <div className={styles.wrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Template</th>
                <th>Pubblicato</th>
                <th>In evidenza</th>
                <th>Ordine</th>
              </tr>
            </thead>
            <tbody>
              {templates?.map((t) => (
                <tr key={t.id}>
                  <td>
                    {t.name}
                    <small>{PRODUCT[t.product]}</small>
                  </td>
                  <td data-label="Pubblicato">
                    <ActionSwitch checked={t.is_published} label={`Pubblica ${t.name}`} action={setCatalogFlag.bind(null, "templates", t.id, "is_published")} />
                  </td>
                  <td data-label="In evidenza">
                    <ActionSwitch checked={t.is_featured} label={`Metti in evidenza ${t.name}`} action={setCatalogFlag.bind(null, "templates", t.id, "is_featured")} />
                  </td>
                  <td data-label="Ordine">{move("templates", t.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.note}>Un template nascosto non si può più scegliere; gli inviti già creati restano come sono.</p>
      </section>
      <section className={styles.card}>
        <h2>Libreria musicale</h2>
        <MusicUpload />
      </section>
      <section className={styles.card}>
        <h2>Brani</h2>
        <div className={styles.wrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Titolo</th>
                <th>Ascolto</th>
                <th>Pubblicato</th>
                <th>Anche Essential</th>
                <th>Ordine</th>
              </tr>
            </thead>
            <tbody>
              {tracks?.map((t) => (
                <tr key={t.id}>
                  <td>
                    {t.title}
                    <small>{[t.mood, t.duration_seconds && `${Math.floor(t.duration_seconds / 60)}:${String(t.duration_seconds % 60).padStart(2, "0")}`, !t.rights_verified && "diritti da verificare"].filter(Boolean).join(" · ")}</small>
                  </td>
                  <td>
                    <audio controls preload="none" src={libraryUrl(t.file_path)} aria-label={`Ascolta ${t.title}`} />
                  </td>
                  <td data-label="Pubblicato">
                    <ActionSwitch checked={t.is_published} label={`Pubblica ${t.title}`} action={setCatalogFlag.bind(null, "music_tracks", t.id, "is_published")} />
                  </td>
                  <td data-label="Anche Essential">
                    <ActionSwitch checked={t.is_basic} label={`${t.title} anche con Essential`} action={setCatalogFlag.bind(null, "music_tracks", t.id, "is_basic")} />
                  </td>
                  <td data-label="Ordine">{move("music_tracks", t.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.note}>Solo brani con i diritti di Unfold. Gli sposi non possono caricare audio.</p>
      </section>
    </>
  );
}
