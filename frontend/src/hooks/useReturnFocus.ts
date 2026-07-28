import { useRef } from "react";

/**
 * Give a controlled dialog its focus-restore back.
 *
 * Radix's Dialog restores focus on close by calling `triggerRef.current.focus()`
 * — the ref behind `<Dialog.Trigger>`. Our dialogs are driven by an `open` prop
 * from the parent instead of a Trigger, so that ref is always null and focus
 * lands on <body> when the dialog closes. A keyboard user loses their place in
 * the page entirely, which is the failure the focus trap existed to prevent.
 *
 * The trigger is captured during render, not in an effect: the content's own
 * focus-scope runs its layout effect before the parent's effects, so by the
 * time any effect here could read document.activeElement, focus has already
 * been moved inside the panel.
 */
export function useReturnFocus(open: boolean) {
  const wasOpen = useRef(false);
  const target = useRef<HTMLElement | null>(null);

  if (open && !wasOpen.current) {
    target.current = document.activeElement as HTMLElement | null;
  }
  wasOpen.current = open;

  return (event: Event) => {
    const el = target.current;
    // If the trigger has since been unmounted there is nothing sensible to
    // return to; let Radix's default run rather than focusing a detached node.
    if (el?.isConnected && typeof el.focus === "function") {
      event.preventDefault();
      el.focus();
    }
  };
}
