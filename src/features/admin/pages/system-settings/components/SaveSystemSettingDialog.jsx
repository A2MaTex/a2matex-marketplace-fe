import { Alert, Button, Dialog } from "@/common/components/ui";
import { settingPresentation } from "../model/systemSettingPresentation";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/AdminSystemSettingsPage.module.css";

const show = (value) =>
  Object.values(value)
    .map((entry) => String(entry))
    .join(", ") || "—";

export default function SaveSystemSettingDialog({ action, saving, error, onCancel, onConfirm }) {
  const bank = action.kind === "sepay-group";
  const changes = bank ? action.changes : [{ setting: action.setting, value: action.value }];
  const affectsTopUps = bank || action.setting.key.startsWith("SEPAY_");

  return (
    <Dialog
      open
      onClose={onCancel}
      dismissible={!saving}
      title={bank ? "Save the top-up bank account?" : `Save ${settingPresentation(action.setting.key).label.toLowerCase()}?`}
      description={
        affectsTopUps
          ? "New top-up requests use these details straight away."
          : "The new value is saved straight away."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={onConfirm} loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <div className={frame.stackLg}>
        <table className={styles.changes}>
          <thead>
            <tr>
              <th scope="col">Setting</th>
              <th scope="col">Now</th>
              <th scope="col">New</th>
            </tr>
          </thead>
          <tbody>
            {changes.map(({ setting, value }) => (
              <tr key={setting.key}>
                <th scope="row">{settingPresentation(setting.key).label}</th>
                <td>{show(setting.value)}</td>
                <td>
                  <strong>{show(value)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {bank ? (
          <p className={frame.sub}>
            The fields are saved one at a time. If one fails, the ones before it may already be saved.
          </p>
        ) : null}
        {error ? <Alert tone="danger">{error.message}</Alert> : null}
      </div>
    </Dialog>
  );
}
