import * as RT from "@radix-ui/react-toast";
import { useSyncExternalStore } from "react";

import { AlertIcon, CloseIcon } from "./Icons";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  title: string;
  description?: string;
  action?: ToastAction;
  tone?: "default" | "error";
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: number;
}

const DEFAULT_DURATION = 5000;
/** Undo needs long enough to notice, read, and reach — NN/g's guidance for a
 *  destructive action that skips its confirmation dialog. */
export const UNDO_DURATION = 8000;

// A module-level store rather than context, so `toast()` can be called from
// outside the React tree — which is how the query client's global mutation
// error handler reports a failure without every call site wiring it up.
let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function toast(options: ToastOptions): number {
  const id = nextId++;
  items = [...items, { ...options, id }];
  emit();
  return id;
}

export function dismissToast(id: number) {
  const next = items.filter((t) => t.id !== id);
  if (next.length !== items.length) {
    items = next;
    emit();
  }
}

function ToastRow({ item }: { item: ToastItem }) {
  const isError = item.tone === "error";
  return (
    <RT.Root
      // An undoable action gets the longer window; everything else is a
      // confirmation the user does not need to act on.
      duration={item.duration ?? (item.action ? UNDO_DURATION : DEFAULT_DURATION)}
      onOpenChange={(open) => {
        if (!open) dismissToast(item.id);
      }}
      // Errors interrupt the screen reader; confirmations wait their turn.
      type={isError ? "foreground" : "background"}
      // `on-ink` flips the global focus indicator to the light token — a
      // 2px --ink outline is invisible against an ink-filled surface.
      className="on-ink flex items-start gap-3 rounded-xl bg-ink px-4 py-3 shadow-lift data-[state=open]:animate-toast-in data-[state=closed]:animate-toast-out data-[swipe=end]:animate-toast-out"
    >
      {isError && (
        <AlertIcon width={18} className="mt-px shrink-0 text-danger-on-ink" />
      )}

      <div className="min-w-0 flex-1">
        <RT.Title className="text-[13px] font-semibold text-canvas leading-snug">
          {item.title}
        </RT.Title>
        {item.description && (
          <RT.Description className="mt-0.5 text-[12px] text-canvas/70 leading-snug">
            {item.description}
          </RT.Description>
        )}
      </div>

      {item.action && (
        <RT.Action asChild altText={item.action.label}>
          <button
            onClick={item.action.onClick}
            className="shrink-0 h-7 rounded-full px-2.5 text-[13px] font-semibold text-canvas hover:bg-canvas/15 transition-colors"
          >
            {item.action.label}
          </button>
        </RT.Action>
      )}

      <RT.Close
        aria-label="Dismiss"
        className="shrink-0 rounded-full p-1 text-canvas/60 hover:text-canvas hover:bg-canvas/10 transition-colors"
      >
        <CloseIcon width={16} />
      </RT.Close>
    </RT.Root>
  );
}

/**
 * Mounted once at the app root. Radix owns the live region, the swipe
 * gesture, and the pause-on-hover/focus behaviour that keeps a toast on
 * screen while the user is reaching for its Undo.
 */
export function Toaster() {
  const list = useSyncExternalStore(
    subscribe,
    () => items,
    () => items
  );

  return (
    <RT.Provider swipeDirection="right" duration={DEFAULT_DURATION}>
      {list.map((item) => (
        <ToastRow key={item.id} item={item} />
      ))}
      <RT.Viewport className="fixed bottom-0 right-0 z-[60] m-4 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 outline-none" />
    </RT.Provider>
  );
}
