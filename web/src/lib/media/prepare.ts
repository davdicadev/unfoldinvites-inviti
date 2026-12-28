// Nel browser: prima di caricare, la foto si rimpicciolisce alla misura finale (lato lungo
// 1600 px, come lib/media/encode.ts) e diventa JPEG. Così dal telefono si manda meno di 1 MB,
// l'EXIF (con il GPS) non parte nemmeno e il server non deve ridimensionare: su Cloudflare
// ogni richiesta ha 128 MB di memoria e il ridimensionamento di una foto grande li superava.
// La ricodifica vera, quella che conta per la sicurezza, la rifà comunque il server.

const MAX_SIDE = 1600;
export const ACCEPT = "image/jpeg,image/png,image/webp";

export class PrepareError extends Error {
  constructor(public code: "format") {
    super(code);
  }
}

export async function preparePhoto(file: File): Promise<Blob> {
  if (!ACCEPT.split(",").includes(file.type)) throw new PrepareError("format");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PrepareError("format");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  return blob ?? file;
}

export type UploadedPhoto = { src: string; width: number; height: number };
export type UploadError = "format" | "too_big" | "damaged" | "limit" | "auth" | "generic";

export async function uploadPhoto(invitationId: string, file: File): Promise<UploadedPhoto> {
  const body = new FormData();
  body.append("file", await preparePhoto(file), "foto.jpg");
  const res = await fetch(`/api/inviti/${invitationId}/foto`, { method: "POST", body, credentials: "same-origin" });
  if (res.ok) return (await res.json()) as UploadedPhoto;
  const { error } = (await res.json().catch(() => ({}))) as { error?: string };
  const known: UploadError[] = ["format", "too_big", "damaged", "limit", "auth"];
  throw new Error(known.includes(error as UploadError) ? error : "generic");
}
