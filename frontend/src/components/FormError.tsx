import { AlertIcon } from "./Icons";

/**
 * A failed save, reported where the save was attempted.
 *
 * This exists because of how modal dialogs and toasts interact: an open Radix
 * dialog marks everything outside it aria-hidden, which includes the toast
 * viewport. A corner toast announcing "couldn't save · retry" is therefore
 * invisible to assistive technology in precisely the case it matters most —
 * a submission that failed from inside the dialog.
 *
 * It is also simply the better place for it. NN/g puts error messages next to
 * the control that caused them, not in the far corner of the screen.
 */
export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : String(error);

  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/[0.06] px-3.5 py-3"
    >
      <AlertIcon width={17} className="mt-px shrink-0 text-danger" />
      <div className="min-w-0 text-[13px] leading-snug">
        <span className="font-semibold text-danger">Couldn’t save.</span>{" "}
        <span className="text-ink/80">{message}</span>
      </div>
    </div>
  );
}
