// Legge la prima pagina di un file Excel (.xlsx) o un CSV nel browser, senza librerie: il file non
// lascia il dispositivo, al server arrivano solo le righe da aggiungere (ricontrollate lì).

const MAX_FILE = 2 * 1024 * 1024;
const MAX_XML = 20 * 1024 * 1024; // contro file compressi in modo malevolo
const MAX_ROWS = 1001;
const MAX_COLS = 40;

export class SpreadsheetError extends Error {
  constructor(public code: "format" | "tooBig") {
    super(code);
  }
}

export async function readSpreadsheet(file: File): Promise<string[][]> {
  if (file.size > MAX_FILE) throw new SpreadsheetError("tooBig");
  const buf = new Uint8Array(await file.arrayBuffer());
  const zip = buf[0] === 0x50 && buf[1] === 0x4b;
  if (!zip && !/\.(csv|txt)$/i.test(file.name)) throw new SpreadsheetError("format");
  const rows = zip ? await readXlsx(buf) : parseCsv(decode(buf));
  return rows.map((r) => r.slice(0, MAX_COLS).map((c) => c.trim())).filter((r) => r.some(Boolean)).slice(0, MAX_ROWS);
}

/** UTF-8, altrimenti la codifica di Excel in Windows. */
function decode(buf: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder("windows-1252").decode(buf);
  }
}

export function parseCsv(text: string): string[][] {
  const first = text.slice(0, text.search(/[\r\n]|$/));
  const sep = [";", "\t", ","].reduce((a, b) => (first.split(b).length > first.split(a).length ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length && rows.length < MAX_ROWS; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

type Entry = { at: number; size: number; method: number };

/** Elenco dei file dello ZIP, dalla directory in fondo. */
function zipEntries(buf: Uint8Array): Map<string, Entry> {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let end = buf.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new SpreadsheetError("format");
  const out = new Map<string, Entry>();
  let at = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0 && v.getUint32(at, true) === 0x02014b50; n--) {
    const name = v.getUint16(at + 28, true);
    out.set(new TextDecoder().decode(buf.subarray(at + 46, at + 46 + name)), { method: v.getUint16(at + 10, true), size: v.getUint32(at + 20, true), at: v.getUint32(at + 42, true) });
    at += 46 + name + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return out;
}

async function readEntry(buf: Uint8Array, e: Entry | undefined): Promise<Document | null> {
  if (!e) return null;
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const start = e.at + 30 + v.getUint16(e.at + 26, true) + v.getUint16(e.at + 28, true);
  const raw = buf.slice(start, start + e.size);
  let xml: string;
  if (e.method === 0) xml = new TextDecoder().decode(raw);
  else {
    const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    const text = new TextDecoder();
    xml = "";
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      xml += text.decode(part.value, { stream: true });
      if (xml.length > MAX_XML) {
        await reader.cancel();
        throw new SpreadsheetError("tooBig");
      }
    }
  }
  return new DOMParser().parseFromString(xml, "application/xml");
}

const all = (el: Document | Element, tag: string) => [...el.getElementsByTagNameNS("*", tag)];
/** Testo di una cella o di una stringa condivisa, senza le letture fonetiche. */
const textOf = (el: Element) => all(el, "t").filter((t) => t.parentElement?.localName !== "rPh").map((t) => t.textContent ?? "").join("");
const column = (ref: string) => [...ref.replace(/\d+$/, "")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

async function readXlsx(buf: Uint8Array): Promise<string[][]> {
  try {
    const files = zipEntries(buf);
    const sheets = [...files.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    const [shared, sheet] = await Promise.all([readEntry(buf, files.get("xl/sharedStrings.xml")), readEntry(buf, files.get(sheets[0]))]);
    if (!sheet) throw new SpreadsheetError("format");
    const strings = shared ? all(shared, "si").map(textOf) : [];
    return all(sheet, "row").slice(0, MAX_ROWS).map((r) => {
      const out: string[] = [];
      all(r, "c").forEach((c, i) => {
        const at = c.getAttribute("r") ? column(c.getAttribute("r")!) : i;
        if (at < 0 || at >= MAX_COLS) return;
        const value = all(c, "v")[0]?.textContent ?? "";
        const type = c.getAttribute("t");
        out[at] = type === "s" ? (strings[Number(value)] ?? "") : type === "inlineStr" ? textOf(c) : value;
      });
      return Array.from(out, (x) => x ?? "");
    });
  } catch (e) {
    throw e instanceof SpreadsheetError ? e : new SpreadsheetError("format");
  }
}
