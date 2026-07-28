// Shared by Modal and ConfirmDialog. Kept in their own module because Modal
// renders a ConfirmDialog (for the discard-changes path) and ConfirmDialog
// needs the same surface — importing them from each other would be a cycle.

export const overlayClass =
  "fixed inset-0 z-50 bg-ink/20 backdrop-blur-[2px] data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out";

// Centred with a translate rather than flexbox so Radix's own Content node
// stays the positioned element — the dialog animations carry the translate
// through every frame for the same reason.
export const panelClass =
  "fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 " +
  "max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl bg-surface shadow-lift border border-line p-6 " +
  "data-[state=open]:animate-dialog-in data-[state=closed]:animate-dialog-out";
