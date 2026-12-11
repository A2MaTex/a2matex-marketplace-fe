import { useState } from "react";
import { Alert, Button, Dialog, FormField, Textarea } from "@/common/components/ui";
import { adminUserApi } from "../api/adminUserApi";
import { buildAdminUserStatusRequest } from "../model/adminUserModel";
import { toAdminUserError } from "../model/adminUserError";
import frame from "../../../components/layout/AdminPage.module.css";

export default function UserStatusDialog({ user, onClose, onSuccess, onConflict }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const isBan = user.identity.status === "ACTIVE";
  const nextStatus = isBan ? "BANNED" : "ACTIVE";
  const name = user.profile?.fullName || user.identity.username;

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    let request;
    try {
      request = buildAdminUserStatusRequest({ status: nextStatus, reason });
    } catch (caught) {
      setError(toAdminUserError(caught));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminUserApi.updateStatus(user.identity.id, request);
      onSuccess(nextStatus);
    } catch (caught) {
      const mapped = toAdminUserError(caught, `Unable to ${isBan ? "ban" : "unban"} this user.`);
      setError(mapped);
      if (mapped.conflict) onConflict();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      title={`${isBan ? "Ban" : "Unban"} ${name}?`}
      description={
        isBan
          ? "They are signed out on every device right away and can't sign in again until unbanned."
          : "They can sign in again. Sessions ended by the ban stay ended."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="user-status-form"
            variant={isBan ? "danger" : "primary"}
            loading={busy}
          >
            {isBan ? "Ban user" : "Unban user"}
          </Button>
        </>
      }
    >
      <form id="user-status-form" onSubmit={submit} noValidate className={frame.stackLg}>
        <FormField
          label="Reason"
          required
          hint="Saved in the account's history."
          error={error?.field === "reason" ? error.message : undefined}
        >
          <Textarea
            data-autofocus
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError(null);
            }}
            rows={4}
            placeholder={`Why is this account being ${isBan ? "banned" : "unbanned"}?`}
          />
        </FormField>
        {error && error.field !== "reason" ? <Alert tone="danger">{error.message}</Alert> : null}
      </form>
    </Dialog>
  );
}
