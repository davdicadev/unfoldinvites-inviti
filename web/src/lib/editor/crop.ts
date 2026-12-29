/** Ritaglio di una foto nella cornice: punto da tenere (0–100) e ingrandimento (1–3). */
export type Crop = { x: number; y: number; zoom: number };
type Size = { w: number; h: number };

/** Sposta la foto di dx, dy pixel dentro la cornice, senza mai lasciare spazi vuoti. */
export function panCrop(crop: Crop, dx: number, dy: number, frame: Size, photo: Size): Crop {
  const cover = Math.max(frame.w / photo.w, frame.h / photo.h) * crop.zoom;
  const along = (at: number, delta: number, room: number) => {
    // room: quanto la foto è più grande della cornice. Se combacia, su quel lato non si muove.
    if (room < 0.5) return at;
    return Math.round(Math.min(100, Math.max(0, at - (delta / room) * 100)) * 100) / 100;
  };
  return { ...crop, x: along(crop.x, dx, photo.w * cover - frame.w), y: along(crop.y, dy, photo.h * cover - frame.h) };
}
