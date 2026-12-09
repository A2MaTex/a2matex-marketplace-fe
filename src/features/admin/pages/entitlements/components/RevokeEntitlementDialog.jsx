import { useState } from "react";
import { Alert, Button, Dialog, FormField, Textarea } from "@/common/components/ui";
import { adminEntitlementApi } from "../api/adminEntitlementApi";
import {
  ADMIN_ENTITLEMENT_REASON_MAX_LENGTH,
  buildRevokeEntitlementRequest,
} from "../model/adminEntitlementRequest";
import { toAdminEntitlementError } from "../model/adminEntitlementError";
import { parseAdminEntitlementEnvelope } from "../model/adminEntitlementContract";
import frame from "../../../components/layout/AdminPage.module.css";

export default function RevokeEntitlementDialog({
  entitlement,
  customerReference,
  productReference,
  onClose,
  onSuccess,
  onVerify,
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    let request;
    try {
      request = buildRevokeEntitlementRequest({ reason });
    } catch (caught) {
      setError(toAdminEntitlementError(caught));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await adminEntitlementApi.revoke(entitlement.id, request);
      parseAdminEntitlementEnvelope(response.data);
      onSuccess();
    } catch (caught) {
      const mapped = toAdminEntitlementError(caught, "Unable to revoke this access.");
      setError(mapped);
      if (mapped.verifyRequired) onVerify(mapped.conflict);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      title="Revoke access?"
      description="The customer can no longer run this product, starting now."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="revoke-entitlement-form" variant="danger" loading={busy}>
            Revoke access
          </Button>
        </>
      }
    >
      <form id="revoke-entitlement-form" onSubmit={submit} noValidate className={frame.stackLg}>
        <dl className={frame.facts}>
          <div>
            <dt>Customer</dt>
            <dd>{customerReference?.name ?? entitlement.customerId}</dd>
          </div>
          <div>
            <dt>Product</dt>
            <dd>{productReference?.name ?? entitlement.productId}</dd>
          </div>
        </dl>
        <FormField
          label="Reason"
          required
          hint={`${reason.length} / ${ADMIN_ENTITLEMENT_REASON_MAX_LENGTH}. Saved in the access history.`}
          error={error?.field === "reason" ? error.message : undefined}
        >
          <Textarea
            data-autofocus
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError(null);
            }}
            maxLength={ADMIN_ENTITLEMENT_REASON_MAX_LENGTH}
            rows={4}
          />
        </FormField>
        {error && error.field !== "reason" ? (
          <Alert tone="danger">
            {error.message}
            {error.conflict ? " The list is being refreshed." : ""}
          </Alert>
        ) : null}
      </form>
    </Dialog>
  );
}
