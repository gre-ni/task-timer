import { Modal } from "./Modal";

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: "Anywhere",
    items: [
      ["S", "Start a timer on the last project"],
      ["/", "Search projects"],
      ["?", "Show this list"],
    ],
  },
  {
    title: "While a timer is running",
    items: [
      ["Space", "Pause or resume"],
      ["Esc", "Minimise (the timer keeps running)"],
    ],
  },
];

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[2rem] h-7 px-2 rounded-md border border-line-strong bg-canvas text-[12px] font-medium text-ink">
      {children}
    </kbd>
  );
}

/** The `?` overlay. A shortcut nobody can discover may as well not exist. */
export function ShortcutsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <div className="space-y-5">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <div className="text-[11px] uppercase tracking-wider text-faint mb-2">
              {group.title}
            </div>
            <ul className="space-y-1.5">
              {group.items.map(([key, label]) => (
                <li key={key} className="flex items-center justify-between gap-4">
                  <span className="text-sm text-ink">{label}</span>
                  <Key>{key}</Key>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Modal>
  );
}
