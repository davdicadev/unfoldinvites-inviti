import qrcode from "qrcode-generator";

/** QR come celle scure su una griglia con il margine bianco, e come tracciato SVG. */
export function qrCells(text: string): { size: number; dark: Array<[number, number]>; path: string } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const dark: Array<[number, number]> = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) dark.push([x + 4, y + 4]);
  return { size: n + 8, dark, path: dark.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("") };
}
