import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "./Toast";

function Trigger() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.show("Link copiato")}>
      Copia
    </button>
  );
}

describe("Toast", () => {
  it("annuncia il messaggio e lo toglie dopo qualche secondo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Copia" }));
    expect(screen.getByRole("status")).toHaveTextContent("Link copiato");
    act(() => {
      vi.advanceTimersByTime(4100);
    });
    expect(screen.getByRole("status")).not.toHaveTextContent("Link copiato");
    vi.useRealTimers();
  });
});
