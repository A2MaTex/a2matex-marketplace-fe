import { useState } from "react";
import { Alert, Button, Dialog, FormField, Textarea } from "@/common/components/ui";
import { adminPublisherApi } from "../api/adminPublisherApi";
import {
  ADMIN_PUBLISHER_REASON_MAX_LENGTH,
  buildAdminPublisherStatusRequest,
} from "../model/adminPublisherContract";
import { toAdminPublisherError } from "../model/adminPublisherError";
import frame from "../../../components/layout/AdminPage.module.css";

export default function PublisherStatusDialog({ publisher, onClose, onSuccess, onVerify }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const isBlock = publisher.status === "ACTIVE";
  const nextStatus = isBlock ? "BLOCKED" : "ACTIVE";
  const userUnavailable = publisher.user.status !== "ACTIVE";
  const displayName = publisher.profile?.fullName || publisher.user.username;

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    let request;
    try {
      request = buildAdminPublisherStatusRequest({
        currentStatus: publisher.status,
        nextStatus,
        reason,
      });
    } catch (caught) {
      setError(toAdminPublisherError(caught));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminPublisherApi.updateStatus(publisher.id, request);
      onSuccess(nextStatus);
    } catch (caught) {
      const mapped = toAdminPublisherError(
        caught,
        `Unable to ${isBlock ? "block" : "unblock"} this publisher.`,
      );
      setError(mapped);
      if (mapped.conflict || mapped.uncertain) onVerify();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      title={`${isBlock ? "Block" : "Unblock"} ${displayName}?`}
      description={
        isBlock
          ? "They lose the Publisher role and can't manage products or submissions. Their user account stays active."
          : "They get the Publisher role back. Their products still need a valid release to be on sale."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy} data-autofocus={!isBlock || undefined}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="publisher-status-form"
            variant={isBlock ? "danger" : "primary"}
            loading={busy}
          >
            {isBlock ? "Block publisher" : "Unblock publisher"}
          </Button>
        </>
      }
    >
      <form id="publisher-status-form" onSubmit={submit} noValidate className={frame.stackLg}>
        {!isBlock && userUnavailable ? (
          <Alert tone="warning">
            Their user account is {publisher.user.status.toLowerCase()}, so they still can't sign
            in until that is lifted.
          </Alert>
        ) : null}
        {isBlock ? (
          <FormField
            label="Reason"
            required
            hint={`${reason.length} / ${ADMIN_PUBLISHER_REASON_MAX_LENGTH}. Kept on the publisher record.`}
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
              maxLength={ADMIN_PUBLISHER_REASON_MAX_LENGTH}
            />
          </FormField>
        ) : (
          <p className={frame.muted}>The block reason and date will be cleared.</p>
        )}
        {error && error.field !== "reason" ? <Alert tone="danger">{error.message}</Alert> : null}
      </form>
    </Dialog>
  );
}
