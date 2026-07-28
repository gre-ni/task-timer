import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { useReturnFocus } from "../hooks/useReturnFocus";
import { Button } from "./Button";
import { Field, TextInput } from "./Field";
import { overlayClass, panelClass } from "./dialogStyles";

/**
 * A confirmation the app owns, rather than browser `confirm()`.
 *
 * Native confirm is unstyled, unlocalisable, untestable, detached from the
 * content it refers to, and indistinguishable from a scam popup. It also can't
 * state a consequence in more than one sentence, which is exactly what a
 * destructive action needs to do.
 *
 * `confirmPhrase` adds type-to-confirm for the genuinely irreversible: the
 * user has to type the thing's name before the button activates. Reserve it —
 * asked for too often it becomes the same reflex as an unread confirm.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  confirmPhrase,
  tone = "default",
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  confirmPhrase?: string;
  tone?: "default" | "danger";
  busy?: boolean;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  const returnFocus = useReturnFocus(open);

  // Reopening must not inherit a phrase already satisfied last time.
  useEffect(() => {
    if (open) setTyped("");
  }, [open]);

  const unlocked = !confirmPhrase || typed.trim() === confirmPhrase;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlayClass} />
        <Dialog.Content
          className={`${panelClass} max-w-[26rem]`}
          onCloseAutoFocus={returnFocus}
        >
          <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
          <Dialog.Description asChild>
            <div className="text-sm text-muted mt-2 leading-relaxed">
              {description}
            </div>
          </Dialog.Description>

          {confirmPhrase && (
            <form
              className="mt-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (unlocked && !busy) onConfirm();
              }}
            >
              <Field label={`Type “${confirmPhrase}” to confirm`}>
                <TextInput
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
              </Field>
            </form>
          )}

          <div className="mt-6 flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </Dialog.Close>
            <Button
              type="button"
              variant={tone === "danger" ? "danger-solid" : "primary"}
              disabled={!unlocked || busy}
              onClick={onConfirm}
            >
              {busy ? "Working…" : confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
