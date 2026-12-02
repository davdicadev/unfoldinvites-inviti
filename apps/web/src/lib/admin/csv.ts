/** Una cella CSV: tra virgolette, e senza formule (un testo che inizia con = + - @ non viene eseguito da Excel). */
export function csvCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
