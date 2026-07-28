import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { useRef, useState } from "react";

import { useReturnFocus } from "../hooks/useReturnFocus";
import { ConfirmDialog } from "./ConfirmDialog";
import { CloseIcon } from "./Icons";
import { overlayClass, panelClass } from "./dialogStyles";

/**
 * Radix owns the parts that were missing when this was hand-rolled: the focus
 * trap, body scroll lock, Escape, role and aria-labelledby, and marking the
 * rest of the page aria-hidden. (It hides outside content rather than setting
 * aria-modal — the stronger of the two, since aria-modal support is uneven.)
 *
 * `dirty` guards against the data-loss case — a user who typed a long note and
 * clicked 4px outside the panel used to lose all of it silently. When the form
 * has unsaved input, both the backdrop and Escape route through an explicit
 * discard confirmation instead of closing.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  dirty = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  dirty?: boolean;
  children: ReactNode;
}) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const returnFocus = useReturnFocus(open);
  const contentRef = useRef<HTMLDivElement>(null);

  const requestClose = () => {
    if (dirty) setConfirmDiscard(true);
    else onClose();
  };

  // Radix focuses the first tabbable node, which here is the × — so a keyboard
  // user opening "Add time" would land on Close rather than on the field they
  // came to fill in. Every one of these dialogs is a form, so aim at its first
  // control instead.
  const focusFirstField = (event: Event) => {
    const field = contentRef.current?.querySelector<HTMLElement>(
      "input:not([type='hidden']), textarea, select"
    );
    if (field) {
      event.preventDefault();
      field.focus();
    }
  };

  return (
    <>
      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          if (!next) requestClose();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className={overlayClass} />
          <Dialog.Content
            ref={contentRef}
            className={panelClass}
            // Radix warns when Content has no description. Passing the
            // attribute as explicitly undefined is its documented way of
            // saying "there deliberately isn't one".
            {...(description ? {} : { "aria-describedby": undefined })}
            onOpenAutoFocus={focusFirstField}
            onCloseAutoFocus={returnFocus}
            onInteractOutside={(e) => {
              // Let requestClose decide. Without this the dialog would close
              // first and only then ask whether to discard.
              if (dirty) e.preventDefault();
              if (dirty) setConfirmDiscard(true);
            }}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="min-w-0">
                <Dialog.Title className="text-lg font-semibold">
                  {title}
                </Dialog.Title>
                {description && (
                  <Dialog.Description className="text-sm text-muted mt-1">
                    {description}
                  </Dialog.Description>
                )}
              </div>
              {/* Redundant with Cancel on purpose: an explicit × is the only
                  exit that is visible without knowing the keyboard. */}
              <Dialog.Close
                aria-label="Close"
                className="shrink-0 -mr-1 -mt-1 rounded-full p-2 text-muted hover:bg-ink/5 hover:text-ink transition-colors"
              >
                <CloseIcon width={18} />
              </Dialog.Close>
            </div>
            {children}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard your changes?"
        description="What you typed here has not been saved, and closing will lose it."
        confirmLabel="Discard"
        tone="danger"
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose();
        }}
      />
    </>
  );
}
