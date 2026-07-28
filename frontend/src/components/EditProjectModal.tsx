import { useState } from "react";

import { useUpdateProject } from "../api/hooks";
import type { Project } from "../api/types";
import { Button } from "./Button";
import { ColorPicker } from "./ColorPicker";
import { Field, TextArea, TextInput } from "./Field";
import { FormError } from "./FormError";
import { IconPicker } from "./IconPicker";
import { Modal } from "./Modal";
import { toast } from "./Toast";

export function EditProjectModal({
  project,
  open,
  onClose,
}: {
  project: Project;
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState(project.name);
  const [color, setColor] = useState(project.color);
  const [icon, setIcon] = useState(project.icon);
  const [description, setDescription] = useState(project.description ?? "");
  const update = useUpdateProject(project.id);
  const [error, setError] = useState<unknown>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      await update.mutateAsync({
        name: name.trim(),
        color,
        icon,
        description: description.trim() || null,
      });
      toast({ title: "Project saved" });
      onClose();
    } catch (err) {
      // Kept on screen so the edits survive a failed save.
      setError(err);
    }
  };

  const dirty =
    name !== project.name ||
    color !== project.color ||
    icon !== project.icon ||
    description.trim() !== (project.description ?? "").trim();

  return (
    <Modal open={open} onClose={onClose} title="Edit project" dirty={dirty}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Name">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
          />
        </Field>
        <Field label="Colour">
          <ColorPicker value={color} onChange={setColor} />
        </Field>
        <Field label="Icon">
          <IconPicker value={icon} color={color} onChange={setIcon} />
        </Field>
        <Field label="Description">
          <TextArea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="One line about this project"
            rows={2}
            maxLength={280}
          />
        </Field>
        <FormError error={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={update.isPending}>
            {update.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
