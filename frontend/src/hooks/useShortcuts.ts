import { useEffect } from "react";

/**
 * True when a keystroke belongs to whatever the user is typing in, or to an
 * open dialog, rather than to the page.
 *
 * Without this, "/" would be unusable inside the search field it is meant to
 * focus, and Space would pause the timer while someone types a session note.
 */
function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

/** Radix owns Escape and focus while a dialog or menu is open. */
function overlayOpen(): boolean {
  return !!document.querySelector('[role="dialog"], [role="menu"]');
}

export interface Shortcut {
  /** `event.key`, compared case-insensitively. */
  key: string;
  run: (event: KeyboardEvent) => void;
  /** Allow the binding while a dialog or menu is open. Rare. */
  whileOverlayOpen?: boolean;
}

/**
 * Bind window-level shortcuts, ignoring anything with a modifier so browser
 * and OS bindings are never shadowed.
 */
export function useShortcuts(shortcuts: Shortcut[], enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;

      for (const s of shortcuts) {
        if (s.key.toLowerCase() !== e.key.toLowerCase()) continue;
        if (overlayOpen() && !s.whileOverlayOpen) continue;
        e.preventDefault();
        s.run(e);
        return;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcuts, enabled]);
}
