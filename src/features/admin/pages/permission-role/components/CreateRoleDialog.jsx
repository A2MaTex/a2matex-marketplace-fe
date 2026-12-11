import { useState } from "react";
import { Button, Dialog, FormField, TextField, Textarea } from "@/common/components/ui";
import frame from "../../../components/layout/AdminPage.module.css";

export default function CreateRoleDialog({ onClose, onCreate }) {
  const [role, setRole] = useState({ name: "", description: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!role.name.trim() || busy) return;
    setBusy(true);
    const ok = await onCreate({ name: role.name.trim(), description: role.description.trim() });
    if (!ok) setBusy(false);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      title="New role"
      description="Start with no permissions, then tick the ones it needs."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="create-role-form" loading={busy} disabled={!role.name.trim()}>
            Create role
          </Button>
        </>
      }
    >
      <form id="create-role-form" onSubmit={submit} className={frame.stackLg} noValidate>
        <TextField
          label="Name"
          required
          data-autofocus
          value={role.name}
          onChange={(event) => setRole((current) => ({ ...current, name: event.target.value }))}
          placeholder="MODERATOR"
        />
        <FormField label="Description">
          <Textarea
            rows={3}
            value={role.description}
            onChange={(event) => setRole((current) => ({ ...current, description: event.target.value }))}
            placeholder="What people with this role do"
          />
        </FormField>
      </form>
    </Dialog>
  );
}
