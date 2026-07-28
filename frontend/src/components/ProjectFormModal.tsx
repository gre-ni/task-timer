import { useState } from "react";

import { useCreateProject } from "../api/hooks";
import type { Project } from "../api/types";
import { Button } from "./Button";
import { ColorPicker } from "./ColorPicker";
import { Field, TextArea, TextInput } from "./Field";
import { FormError } from "./FormError";
import { IconPicker } from "./IconPicker";
import { Modal } from "./Modal";
import { toast } from "./Toast";
import { DEFAULT_ICON_KEY } from "./projectIcons";

export function ProjectFormModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (project: Project) => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("sky");
  const [icon, setIcon] = useState(DEFAULT_ICON_KEY);
  const [description, setDescription] = useState("");
  const create = useCreateProject();
  const [error, setError] = useState<unknown>(null);

  const reset = () => {
    setName("");
    setColor("sky");
    setIcon(DEFAULT_ICON_KEY);
    setDescription("");
    setError(null);
    create.reset();
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      const project = await create.mutateAsync({
        name: name.trim(),
        color,
        icon,
        description: description.trim() || null,
      });
      toast({ title: `${project.name} created` });
      onCreated?.(project);
      close();
    } catch (err) {
      // Held open so the form the user filled in survives a failed save.
      setError(err);
    }
  };

  // Cancel is a deliberate discard and closes straight away; the × and the
  // backdrop are the accidental exits, so those ask first (NN/g, Cancel vs
  // Close). Colour and icon count as work — the user picked them.
  const dirty =
    name.trim() !== "" ||
    description.trim() !== "" ||
    color !== "sky" ||
    icon !== DEFAULT_ICON_KEY;

  return (
    <Modal open={open} onClose={close} title="New project" dirty={dirty}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Name">
          <TextInput
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Writing the novel"
            maxLength={120}
          />
        </Field>
        <Field label="Colour">
          <ColorPicker value={color} onChange={setColor} />
        </Field>
        <Field label="Icon">
          <IconPicker value={icon} color={color} onChange={setIcon} />
        </Field>
        <Field label="Description (optional)">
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
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!name.trim() || create.isPending}>
            {create.isPending ? "Creating…" : "Create project"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
