import { useState } from "react";
import { adminProductApi } from "../api/adminProductApi";
import {
  ADMIN_PRODUCT_REASON_MAX_LENGTH,
  buildProductModerationRequest,
  hasEligibleSubscriptionOffer,
  parseAdminProductDetailEnvelope,
} from "../model/adminProductContract";
import { toAdminProductError } from "../model/adminProductError";
import GovernanceDialog from "./GovernanceDialog";
import { Alert, Button, FormField, StatusBadge, Textarea } from "@/common/components/ui";
import frame from "../../../components/layout/AdminPage.module.css";

export default function ProductModerationDialog({
  product,
  currentRelease,
  currentReleaseLoading,
  onClose,
  onSuccess,
  onVerify,
}) {
  const isSuspend = product.status === "ACTIVE";
  const action = isSuspend ? "SUSPEND" : "REACTIVATE";
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [error, setError] = useState(null);
  const releaseReady =
    currentRelease?.status === "PUBLISHED" &&
    Boolean(currentRelease.packageHash) &&
    Boolean(currentRelease.downloadUrl);
  const offerReady = hasEligibleSubscriptionOffer(product.offers);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    let request;
    try {
      request = buildProductModerationRequest({
        status: product.status,
        action,
        reason,
      });
    } catch (caught) {
      setError(toAdminProductError(caught));
      return;
    }
    setBusy(true);
    setError(null);
    let mutationAccepted = false;
    try {
      await adminProductApi.moderate(product.id, request);
      mutationAccepted = true;
      const response = await adminProductApi.detail(product.id);
      const verifiedProduct = parseAdminProductDetailEnvelope(response.data);
      const expectedStatus = isSuspend ? "SUSPENDED" : "ACTIVE";
      if (verifiedProduct.status !== expectedStatus) {
        setVerificationPending(true);
        setError({
          message: "The request completed, but the authoritative Product state did not change as expected. Refresh before retrying.",
        });
        onVerify();
        return;
      }
      const retainedPriorReason =
        isSuspend && verifiedProduct.statusReason !== request.reason;
      onSuccess(
        retainedPriorReason
          ? "Product suspended. The earlier suspension reason was kept."
          : isSuspend
            ? "Product suspended"
            : "Product reactivated",
      );
    } catch (caught) {
      if (mutationAccepted) {
        setVerificationPending(true);
        setError({
          message: "The server accepted the action, but its final state could not be verified. Close this dialog and review the refreshed Product before taking another action.",
        });
        onVerify();
        return;
      }
      const mapped = toAdminProductError(
        caught,
        `Unable to ${isSuspend ? "suspend" : "reactivate"} this Product.`,
      );
      setError(mapped);
      if (mapped.conflict || mapped.uncertain) onVerify();
    } finally {
      setBusy(false);
    }
  };

  const blocked = !currentReleaseLoading && (!releaseReady || !offerReady);

  return (
    <GovernanceDialog
      title={isSuspend ? "Suspend this product?" : "Reactivate this product?"}
      description={
        isSuspend
          ? "Customers can no longer find or buy it. Existing releases and purchases are kept."
          : "The product goes back on the marketplace if it has a ready release and a subscription offer."
      }
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="product-moderation-form"
            variant={isSuspend ? "danger" : "primary"}
            loading={busy}
            disabled={currentReleaseLoading || verificationPending}
            data-autofocus={!isSuspend ? true : undefined}
          >
            {isSuspend ? "Suspend product" : "Reactivate product"}
          </Button>
        </>
      }
    >
      <form id="product-moderation-form" onSubmit={submit} noValidate className={frame.stackLg}>
        {isSuspend ? (
          <FormField
            label="Reason"
            required
            hint={`${reason.length} / ${ADMIN_PRODUCT_REASON_MAX_LENGTH}. Shown to the publisher.`}
            error={error?.field === "reason" ? error.message : undefined}
          >
            <Textarea
              data-autofocus
              rows={4}
              value={reason}
              maxLength={ADMIN_PRODUCT_REASON_MAX_LENGTH}
              onChange={(event) => {
                setReason(event.target.value);
                setError(null);
              }}
            />
          </FormField>
        ) : (
          <>
            <dl className={frame.facts}>
              <div>
                <dt>Current release</dt>
                <dd>
                  <StatusBadge
                    status={currentReleaseLoading ? "PENDING" : releaseReady ? "READY" : "FAILED"}
                    label={currentReleaseLoading ? "Checking…" : releaseReady ? "Ready" : "Missing"}
                  />
                </dd>
              </div>
              <div>
                <dt>Subscription offer</dt>
                <dd>
                  <StatusBadge
                    status={offerReady ? "READY" : "FAILED"}
                    label={offerReady ? "Ready" : "Missing"}
                  />
                </dd>
              </div>
            </dl>
            {blocked ? (
              <Alert tone="warning">
                Reactivation will probably be refused until the product has a packaged current
                release and a subscription offer.
              </Alert>
            ) : null}
          </>
        )}
        {error && error.field !== "reason" ? <Alert tone="danger">{error.message}</Alert> : null}
      </form>
    </GovernanceDialog>
  );
}
