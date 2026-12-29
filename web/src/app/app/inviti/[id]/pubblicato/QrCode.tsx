"use client";

import qrcode from "qrcode-generator";
import { useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button, Icon } from "@/components/ui";
import { saveBlob } from "@/lib/client/download";
import styles from "./page.module.css";

/** QR del link, da mostrare o da scaricare in PNG per un biglietto stampato. */
export function QrCode({ url, name }: { url: string; name: string }) {
  const t = useTranslations("published");
  const dialog = useRef<HTMLDialogElement>(null);
  const { size, path, dark } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(url);
    qr.make();
    const n = qr.getModuleCount();
    const cells: Array<[number, number]> = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) cells.push([x + 4, y + 4]);
    return { size: n + 8, dark: cells, path: cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("") };
  }, [url]);

  const download = () => {
    const px = Math.ceil(1600 / size);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = px * size;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = "#26362d";
    for (const [x, y] of dark) c.fillRect(x * px, y * px, px, px);
    canvas.toBlob((blob) => blob && saveBlob(blob, `qr-${name}.png`), "image/png");
  };

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        <span className={styles.shareIcon}>
          <Icon name="qr" size={20} />
        </span>
        QR
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-label={t("qrTitle")}>
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={t("qrTitle")} shapeRendering="crispEdges">
          <path d={path} fill="currentColor" />
        </svg>
        <p>{t("qrText")}</p>
        <Button block onClick={download}>
          {t("qrDownload")}
        </Button>
        <Button block variant="secondary" onClick={() => dialog.current?.close()}>
          {t("qrClose")}
        </Button>
      </dialog>
    </>
  );
}
