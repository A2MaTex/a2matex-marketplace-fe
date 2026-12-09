import { useState } from "react";
import { SummernoteEditor } from "@eaeao/summernote-react";
import "@eaeao/summernote-react/styles.css";
import "@eaeao/summernote-react/icons.css";
import { Alert, Button, Dialog, FormField, Select, TextField } from "@/common/components/ui";
import { useTheme } from "@/common/theme/useTheme";
import { termApi } from "@/features/term/termApi";
import TERM_TYPE from "@/constants/term";
import { TERM_TYPE_OPTIONS } from "./termTypeOptions";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/TermsPage.module.css";


const TOOLBAR = [
  ["style", ["bold", "italic", "underline", "strikethrough"]],
  ["para", ["ul", "ol"]],
  ["misc", ["codeview", "link", "table"]],
  ["history", ["undo", "redo"]],
];

const isBlank = (html) => !html || !html.replace(/<[^>]*>|&nbsp;/g, "").trim();

export default function CreateTermModal({ defaultType, onClose, onCreated }) {
  const { theme } = useTheme();
  const [form, setForm] = useState({
    type: defaultType ?? TERM_TYPE.PUBLISHER_TERMS,
    version: "",
    title: "",
    content: "",
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [failed, setFailed] = useState(false);

  const setField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: null }));
    setFailed(false);
  };

  const save = async (event) => {
    event.preventDefault();
    const found = {};
    if (!form.version.trim()) found.version = "Enter a version, for example v1.1.0.";
    if (!form.title.trim()) found.title = "Enter a title.";
    if (isBlank(form.content)) found.content = "Write the text of the document.";
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setSaving(true);
    try {
      const res = await termApi.createNewTerm({
        type: form.type,
        version: form.version.trim(),
        title: form.title.trim(),
        content: form.content,
      });
      const created = res?.data?.data ?? res?.data ?? {};
      const now = new Date().toISOString();
      onCreated({
        type: form.type,
        version: form.version.trim(),
        title: form.title.trim(),
        content: form.content,
        status: "DRAFT",
        createdAt: now,
        updatedAt: now,
        publishedAt: null,
        ...created,
      });
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!saving}
      size="lg"
      title="New draft"
      description="Only admins see a draft. Users see it once you publish it."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="create-term-form" loading={saving}>
            Save draft
          </Button>
        </>
      }
    >
      <form id="create-term-form" onSubmit={save} className={frame.stackLg} noValidate>
        <div className={styles.twoCol}>
          <FormField label="Document" required>
            <Select
              value={form.type}
              options={TERM_TYPE_OPTIONS}
              onChange={(event) => setField("type", event.target.value)}
            />
          </FormField>
          <TextField
            label="Version"
            required
            value={form.version}
            onChange={(event) => setField("version", event.target.value)}
            placeholder="v1.1.0"
            error={errors.version}
          />
        </div>
        <TextField
          label="Title"
          required
          data-autofocus
          value={form.title}
          onChange={(event) => setField("title", event.target.value)}
          placeholder="Publisher terms: stricter malware rules"
          error={errors.title}
        />
        <FormField label="Text" required error={errors.content}>
          <div className={`${styles.editor} ${errors.content ? styles.editorError : ""}`}>
            <SummernoteEditor
              value={form.content}
              onChange={(html) => setField("content", html)}
              toolbar={TOOLBAR}
              colorScheme={theme === "dark" ? "dark" : "light"}
              theme="lite"
              placeholder="Write the document here…"
              disableResize={false}
            />
          </div>
        </FormField>
        {failed ? <Alert tone="danger">The draft couldn't be saved. Try again.</Alert> : null}
      </form>
    </Dialog>
  );
}
