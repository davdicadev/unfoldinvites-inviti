"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { zonedIso } from "@unfold/templates/client";
import { FormError } from "@/components/FormError";
import { effectivePrice, formatEur, type PriceRow } from "@/lib/pricing";
import { savePrice, type PriceState } from "./actions";

const euros = (c: number | null) => (c == null ? "" : (c / 100).toFixed(c % 100 ? 2 : 0).replace(".", ","));
const day = (iso: string | null, end: boolean) => {
  if (!iso) return "";
  // Data del giorno in Italia (la fine è alle 23:59 di quel giorno).
  const d = new Date(Date.parse(iso) - (end ? 60_000 : 0));
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
};

export function PriceForm({ row, locale, nowMs }: { row: PriceRow; locale: string; nowMs: number }) {
  const t = useTranslations("priceAdmin");
  const [state, action, pending] = useActionState<PriceState, FormData>(savePrice, undefined);
  const [list, setList] = useState(euros(row.list_price_cents));
  const [sale, setSale] = useState(euros(row.sale_price_cents));
  const [label, setLabel] = useState(row.sale_label ?? "");
  const [starts, setStarts] = useState(day(row.sale_starts_at, false));
  const [ends, setEnds] = useState(day(row.sale_ends_at, true));
  const [complete, setComplete] = useState(euros(row.complete_price_cents ?? null));
  const isStd = row.id === "save_the_date" || row.id === "save_the_date_popup";

  // Anteprima con i valori che si stanno scrivendo.
  const cents = (v: string) => (/^\d{1,4}([.,]\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v.trim().replace(",", ".")) * 100) : null);
  const draft: PriceRow = {
    ...row,
    list_price_cents: cents(list) ?? row.list_price_cents,
    sale_price_cents: sale.trim() ? cents(sale) : null,
    sale_label: label || null,
    sale_starts_at: starts ? zonedIso(starts, "00:00", "Europe/Rome") : null,
    sale_ends_at: ends ? zonedIso(ends, "23:59", "Europe/Rome") : null,
  };
  const p = effectivePrice(draft, nowMs);
  const hasSale = draft.sale_price_cents != null;
  const status = !hasSale ? t("noSale") : p.listCents ? t("active")
    : draft.sale_starts_at && Date.parse(draft.sale_starts_at) > nowMs ? t("scheduled") : t("expired");
  const name = t(`products.${row.id}` as "products.save_the_date");

  return (
    <form action={action} className="card price-card" aria-label={name}>
      <input type="hidden" name="id" value={row.id} />
      <div className="price-card__head">
        <h2 className="price-card__name">{name}</h2>
        <span className={`tag${p.listCents ? "" : " tag-archived"}`}>{status}</span>
      </div>
      <div className="grid-2">
        <label className="label">{t("list")}
          <span className="input-euro"><input className="input" name="list" inputMode="decimal" value={list} onChange={(e) => setList(e.target.value)} required /></span>
        </label>
        <label className="label">{t("sale")}
          <span className="input-euro"><input className="input" name="sale" inputMode="decimal" value={sale} onChange={(e) => setSale(e.target.value)} /></span>
        </label>
      </div>
      <p className="small">{t("saleHint")}</p>
      {hasSale ? (
        <>
          <label className="label">{t("label")}
            <input className="input" name="label" maxLength={40} placeholder={t("labelPlaceholder")} value={label} onChange={(e) => setLabel(e.target.value)} />
          </label>
          <div className="grid-2">
            <label className="label">{t("starts")}<input className="input" type="date" name="starts" value={starts} onChange={(e) => setStarts(e.target.value)} /></label>
            <label className="label">{t("ends")}<input className="input" type="date" name="ends" value={ends} onChange={(e) => setEnds(e.target.value)} /></label>
          </div>
        </>
      ) : null}
      {isStd ? (
        <>
          <label className="label">{t("complete")}
            <span className="input-euro"><input className="input" name="complete" inputMode="decimal" value={complete} onChange={(e) => setComplete(e.target.value)} /></span>
          </label>
          <p className="small">{t("completeHint")}</p>
        </>
      ) : null}
      <div className="price-card__preview" aria-live="polite">
        <span>{t("preview")}</span>
        <span>
          {p.label ? <b>{p.label} · </b> : null}
          {p.listCents ? <s>{formatEur(p.listCents, locale)}</s> : null} <b>{formatEur(p.cents, locale)}</b>
          {p.percentOff ? ` (−${p.percentOff}%)` : null}
        </span>
      </div>
      <FormError id={`err-${row.id}`} message={state?.error ? t(`errors.${state.error}`) : null} />
      <div className="row-between">
        <span className="small" role="status">{state?.ok && !pending ? t("saved") : ""}</span>
        <button type="submit" className="pill pill-sm" disabled={pending}>{t("save")}</button>
      </div>
    </form>
  );
}
