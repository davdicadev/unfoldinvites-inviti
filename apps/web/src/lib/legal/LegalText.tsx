import type { ReactNode } from "react";

/** Un campo del titolare: se manca, un segnaposto ben visibile da completare. */
export function Field({ value, placeholder }: { value: string | null; placeholder: string }): ReactNode {
  return value ? <>{value}</> : <mark className="legal-todo">[{placeholder}]</mark>;
}
