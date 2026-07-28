import { useEffect, useState } from "react";

import { Button } from "./Button";
import { Field, TextArea, TextInput } from "./Field";
import { FormError } from "./FormError";
import { Modal } from "./Modal";

/** Add or edit a duration (hours + minutes) with an optional note. */
export function DurationModal({
  open,
  onClose,
  title,
  initialSeconds = 0,
  initialNote = "",
  submitLabel,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  initialSeconds?: number;
  initialNote?: string;
  submitLabel: string;
  onSubmit: (seconds: number, note: string) => Promise<unknown> | void;
}) {
  const [hours, setHours] = useState(Math.floor(initialSeconds / 3600));
  const [minutes, setMinutes] = useState(
    Math.round((initialSeconds % 3600) / 60)
  );
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // The modal stays mounted between openings, so without this it reopens
  // showing whatever the user typed and then cancelled.
  useEffect(() => {
    if (!open) return;
    setHours(Math.floor(initialSeconds / 3600));
    setMinutes(Math.round((initialSeconds % 3600) / 60));
    setNote(initialNote);
    setSaving(false);
    setError(null);
  }, [open, initialSeconds, initialNote]);

  const totalSeconds = hours * 3600 + minutes * 60;
  const dirty =
    totalSeconds !== initialSeconds || note.trim() !== initialNote.trim();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalSeconds <= 0) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit(totalSeconds, note.trim());
      onClose();
    } catch (err) {
      setError(err);
      // Held open with the user's values intact so Save can simply be
      // pressed again — closing here would silently discard what they typed.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} dirty={dirty}>
      <form onSubmit={submit} className="space-y-5">
        <div className="flex gap-3">
          <div className="flex-1">
            <Field label="Hours">
              <TextInput
                type="number"
                min={0}
                max={99}
                value={hours}
                onChange={(e) => setHours(Math.max(0, Number(e.target.value)))}
              />
            </Field>
          </div>
          <div className="flex-1">
            <Field label="Minutes">
              <TextInput
                type="number"
                min={0}
                max={59}
                value={minutes}
                onChange={(e) =>
                  setMinutes(Math.min(59, Math.max(0, Number(e.target.value))))
                }
              />
            </Field>
          </div>
        </div>
        <Field label="Note (optional)">
          <TextArea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="What did you work on?"
          />
        </Field>
        <FormError error={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={totalSeconds <= 0 || saving}
          >
            {saving ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
