/** URL di una foto dell'invito: asset del template, foto caricata (storage privato) o URL esterno. */
export function photoUrl(src: string, assetBase: string): string {
  if (src.startsWith("assets/")) return `${assetBase}${src}`;
  if (src.startsWith("upload://")) return `/frame/media/${src.slice(9)}`;
  return src;
}
