import { useMemo, useState } from "react";
import { FiGrid, FiRotateCcw, FiSave } from "react-icons/fi";
import { Alert, Badge, Button, Card, StatusBadge, TextField } from "@/common/components/ui";
import { createVietQrImageUrl } from "@/features/commerce/model/vietQr";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { isSystemSettingDraftDirty } from "../model/systemSettingForm";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/AdminSystemSettingsPage.module.css";

const BANK_FIELDS = [
  { key: "SEPAY_BANK_ACCOUNT_NUMBER", label: "Account number" },
  { key: "SEPAY_BANK_NAME", label: "Bank" },
  { key: "SEPAY_BANK_ACCOUNT_HOLDER", label: "Account holder", wide: true },
];

const STATUS = { CONFIGURED: "Set up", INCOMPLETE: "Incomplete" };

export default function SepayBankAccountCard({
  settings,
  drafts,
  validations,
  status,
  busy,
  onChange,
  onDiscard,
  onSave,
}) {
  const [failedQrUrl, setFailedQrUrl] = useState("");
  const byKey = useMemo(() => new Map(settings.map((setting) => [setting.key, setting])), [settings]);
  const entries = BANK_FIELDS.map((config) => ({ ...config, setting: byKey.get(config.key) }));
  const complete = entries.every(({ setting }) => setting?.editable && setting.schema.fields.length === 1);
  const dirty = entries.some(({ setting }) => isSystemSettingDraftDirty(setting ? drafts[setting.key] : null));
  const stale = entries.some(({ setting }) => setting && drafts[setting.key]?.stale);
  const valid = complete && entries.every(({ setting }) => validations[setting.key]?.valid);

  const valueFor = (key) => {
    const field = byKey.get(key)?.schema.fields[0];
    return field ? (drafts[key]?.values[field.name] ?? "") : "";
  };
  const qrUrl = createVietQrImageUrl({
    accountNumber: valueFor("SEPAY_BANK_ACCOUNT_NUMBER"),
    bankName: valueFor("SEPAY_BANK_NAME"),
    accountHolder: valueFor("SEPAY_BANK_ACCOUNT_HOLDER"),
  });
  const qrFailed = Boolean(qrUrl) && failedQrUrl === qrUrl;
  const lastSaved = settings.map((setting) => setting.updatedAt).filter(Boolean).sort().at(-1);

  return (
    <Card
      title="Top-up bank account"
      description="Customers transfer money here when they top up. These details and the QR code appear on every top-up request."
      actions={
        <span className={frame.badges}>
          {dirty ? <Badge tone="warning">Unsaved</Badge> : null}
          <StatusBadge
            status={status === "CONFIGURED" ? "ACTIVE" : "PENDING"}
            label={STATUS[status] ?? "Unknown"}
          />
        </span>
      }
    >
      <div className={frame.stackLg}>
        <div className={styles.bank}>
          <div className={styles.bankFields}>
            {!complete ? (
              <Alert tone="warning" title="Not available">
                The server has not published all three bank settings, so they can't be edited.
              </Alert>
            ) : (
              entries.map(({ key, label, wide, setting }) => {
                const field = setting.schema.fields[0];
                const value = drafts[key]?.values[field.name] ?? "";
                return (
                  <TextField
                    key={key}
                    className={wide ? frame.wide : undefined}
                    label={label}
                    maxLength={field.maxLength}
                    value={value}
                    onChange={(event) => onChange(key, field.name, event.target.value)}
                    error={validations[key]?.errors[field.name]}
                    hint={field.maxLength !== undefined ? `${value.length} / ${field.maxLength}` : undefined}
                    autoComplete="off"
                    disabled={busy}
                  />
                );
              })
            )}
          </div>

          <figure className={styles.qr} aria-label="QR code preview">
            {qrUrl && !qrFailed ? (
              <img src={qrUrl} alt="VietQR code for this bank account" onError={() => setFailedQrUrl(qrUrl)} />
            ) : (
              <span className={styles.qrEmpty}>
                <FiGrid aria-hidden="true" />
                {qrFailed ? "The QR service can't be reached." : "Enter an account number and bank to see the QR code."}
              </span>
            )}
            <figcaption className={frame.sub}>Each top-up adds its own amount and reference.</figcaption>
          </figure>
        </div>

        {stale ? (
          <Alert tone="warning">Someone else changed these details. Discard your changes and check the new values.</Alert>
        ) : null}

        <div className={styles.cardFooter}>
          <span className={`${frame.sub} ${styles.footNote}`}>
            {lastSaved ? `Last saved ${formatCommerceDate(lastSaved, { withTime: true })}` : "Never saved"}
          </span>
          <Button variant="ghost" leftIcon={<FiRotateCcw />} onClick={onDiscard} disabled={!dirty || busy}>
            Discard
          </Button>
          <Button leftIcon={<FiSave />} onClick={onSave} loading={busy} disabled={!dirty || !valid || stale}>
            Save
          </Button>
        </div>
      </div>
    </Card>
  );
}
