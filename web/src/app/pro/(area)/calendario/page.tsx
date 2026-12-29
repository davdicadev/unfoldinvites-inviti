import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHead } from "@/components/pro/PageHead";
import styles from "@/components/pro/Pro.module.css";
import { cn } from "@/lib/cn";
import { todayInRome } from "@/lib/invitations/start-rules";
import { requirePartner } from "@/lib/pro/partner";
import { loadWeddings, type Wedding } from "@/lib/pro/weddings";

export async function generateMetadata() {
  return { title: (await getTranslations("pro"))("calendar.title") };
}

/** Le date dei matrimoni, mese per mese: da oggi in poi, poi quelli passati. */
export default async function CalendarPage() {
  await requirePartner();
  const [t, locale, weddings] = await Promise.all([getTranslations("pro"), getLocale(), loadWeddings()]);
  const today = todayInRome();
  const dated = weddings.filter((w): w is Wedding & { date: string } => !!w.date);
  const months = new Map<string, typeof dated>();
  for (const w of [...dated.filter((w) => w.date >= today), ...dated.filter((w) => w.date < today).reverse()]) months.set(w.date.slice(0, 7), [...(months.get(w.date.slice(0, 7)) ?? []), w]);
  const fmt = (o: Intl.DateTimeFormatOptions, d: string) => new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" }).format(new Date(d));
  return (
    <main className={styles.page}>
      <PageHead title={t("calendar.title")} intro={t("calendar.intro")} />
      {!dated.length && <p className={styles.empty}>{t("calendar.empty")}</p>}
      <div className={styles.months}>
        {[...months].map(([month, list]) => (
          <section key={month} aria-labelledby={`mese-${month}`}>
            <h2 id={`mese-${month}`}>{fmt({ month: "long", year: "numeric" }, `${month}-01`)}</h2>
            <ul>
              {list.map((w) => (
                <li key={w.id}>
                  <Link href={`/pro/matrimoni/${w.id}`}>
                    <time dateTime={w.date}>
                      <strong>{Number(w.date.slice(8))}</strong>
                      {fmt({ weekday: "short" }, w.date)}
                    </time>
                    <span>
                      <strong>{w.names}</strong>
                      <small>{w.place}</small>
                    </span>
                    <span className={cn(styles.chip, styles[`chip_${w.state}`])}>{t(`state.${w.state}`)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
