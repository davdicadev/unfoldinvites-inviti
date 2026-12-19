export type Health = { status: "ok"; service: "unfold-web" };

export function health(): Health {
  return { status: "ok", service: "unfold-web" };
}
