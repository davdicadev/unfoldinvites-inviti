import { Icon } from "./Icon";

export function FormError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="error">
      <Icon name="alert" size={18} />
      <span>{message}</span>
    </p>
  );
}
