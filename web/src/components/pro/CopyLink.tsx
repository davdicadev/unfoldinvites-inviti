"use client";

import { Button, useToast, type ButtonVariant } from "@/components/ui";

export function CopyLink({ url, label, done, variant = "primary" }: { url: string; label: string; done: string; variant?: ButtonVariant }) {
  const toast = useToast();
  // Senza appunti il link resta scritto accanto al pulsante.
  return (
    <Button size="sm" variant={variant} onClick={() => void navigator.clipboard?.writeText(url).then(() => toast.show(done), () => undefined)}>
      {label}
    </Button>
  );
}
