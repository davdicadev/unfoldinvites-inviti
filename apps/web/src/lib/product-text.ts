/**
 * Testi che cambiano per prodotto: per il Save the Date si usa la chiave "std.<chiave>"
 * dello stesso gruppo di testi, se esiste; altrimenti quella dell'invito.
 * Esempio: publish.title → "Pubblicate l'invito", publish.std.title → "Pubblicate il Save the Date".
 */
type Translator = {
  (key: never, values?: never): string;
  has: (key: never) => boolean;
};

export function productText(t: Translator, product: string) {
  const call = t as unknown as (key: string, values?: Record<string, string | number | Date>) => string;
  const has = t.has as unknown as (key: string) => boolean;
  return (key: string, values?: Record<string, string | number | Date>): string =>
    product !== "invitation" && has(`std.${key}`) ? call(`std.${key}`, values) : call(key, values);
}
