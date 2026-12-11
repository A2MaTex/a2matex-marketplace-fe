import { FiRotateCcw, FiSave } from "react-icons/fi";
import { Alert, Badge, Button, Card, TextField } from "@/common/components/ui";
import { commissionPercent, isSystemSettingDraftDirty } from "../model/systemSettingForm";
import {
  settingDescription,
  settingFieldLabel,
  settingPresentation,
} from "../model/systemSettingPresentation";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/AdminSystemSettingsPage.module.css";

const fieldHint = (field, value) => {
  if (field.type === "integer") return `Between ${field.min ?? "any"} and ${field.max ?? "any"}.`;
  if (field.maxLength !== undefined) return `${value.length} / ${field.maxLength}`;
  return undefined;
};

export default function SystemSettingCard({ setting, draft, validation, busy, onChange, onDiscard, onSave }) {
  const dirty = isSystemSettingDraftDirty(draft);
  const supported = setting.schema.supported && setting.valueState.valid;

  return (
    <Card
      title={settingPresentation(setting.key).label}
      description={settingDescription(setting)}
      actions={dirty ? <Badge tone="warning">Unsaved</Badge> : null}
    >
      <div className={frame.stackLg}>
        {!supported ? (
          <Alert tone="warning" title="Read only">
            {setting.schema.reason ?? setting.valueState.reason}
          </Alert>
        ) : (
          <div className={styles.fields}>
            {setting.schema.fields.map((field) => {
              const value = draft?.values[field.name] ?? "";
              return (
                <TextField
                  key={field.name}
                  label={settingFieldLabel(setting, field)}
                  type={field.type === "integer" ? "number" : "text"}
                  step={field.type === "integer" ? 1 : undefined}
                  min={field.min}
                  max={field.max}
                  maxLength={field.maxLength}
                  value={value}
                  onChange={(event) => onChange(field.name, event.target.value)}
                  error={validation?.errors[field.name]}
                  hint={fieldHint(field, value)}
                  autoComplete="off"
                  disabled={busy}
                />
              );
            })}
            {setting.key === "COMMISSION_RATE_BPS" ? (
              <div className={styles.preview}>
                <span className={frame.sub}>That is</span>
                <strong>{commissionPercent(validation?.value?.rateBps)}</strong>
              </div>
            ) : null}
          </div>
        )}

        {draft?.stale ? (
          <Alert tone="warning">Someone else changed this setting. Discard your change and check the new value.</Alert>
        ) : null}

        {setting.editable ? (
          <div className={styles.cardFooter}>
            <Button variant="ghost" leftIcon={<FiRotateCcw />} onClick={onDiscard} disabled={!dirty || busy}>
              Discard
            </Button>
            <Button
              leftIcon={<FiSave />}
              onClick={onSave}
              loading={busy}
              disabled={!dirty || !validation?.valid || draft?.stale}
            >
              Save
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
