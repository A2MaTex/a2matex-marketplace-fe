import { useState } from "react";
import { Button, Dialog, FormField, Select, TextField, Textarea } from "@/common/components/ui";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../pages/PermissionRolePage.module.css";

import { HTTP_METHODS } from "./httpMethods";

const SCOPE_OPTIONS = [
  { value: "", label: "None" },
  { value: "OWN", label: "Own records only" },
];

export default function CreatePermissionDialog({ module = "", onClose, onCreate }) {
  const [form, setForm] = useState({ name: "", description: "", module, path: "", method: "GET", scope: "" });
  const [busy, setBusy] = useState(false);
  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const ready = form.name.trim() && form.description.trim() && form.module.trim() && form.path.trim();

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    const ok = await onCreate({
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      module: form.module.trim(),
      path: form.path.trim(),
      scope: form.scope || null,
    });
    if (!ok) setBusy(false);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      title="New permission"
      description="A permission allows one API endpoint. Roles get it once you tick it for them."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="create-permission-form" loading={busy} disabled={!ready}>
            Create permission
          </Button>
        </>
      }
    >
      <form id="create-permission-form" onSubmit={submit} className={frame.stackLg} noValidate>
        <div className={styles.twoCol}>
          <TextField
            label="Module"
            required
            value={form.module}
            readOnly={Boolean(module)}
            onChange={set("module")}
            placeholder="PROJECT"
          />
          <TextField
            label="Name"
            required
            data-autofocus
            value={form.name}
            onChange={set("name")}
            placeholder="List projects"
          />
          <FormField label="Method" required>
            <Select value={form.method} options={HTTP_METHODS.map((method) => ({ value: method, label: method }))} onChange={set("method")} />
          </FormField>
          <FormField label="Scope">
            <Select value={form.scope} options={SCOPE_OPTIONS} onChange={set("scope")} />
          </FormField>
        </div>
        <TextField label="Path" required value={form.path} onChange={set("path")} placeholder="/projects" />
        <FormField label="Description" required>
          <Textarea rows={3} value={form.description} onChange={set("description")} placeholder="What this allows" />
        </FormField>
      </form>
    </Dialog>
  );
}
