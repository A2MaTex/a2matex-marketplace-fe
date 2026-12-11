import { useState } from "react";
import { adminProductApi } from "../api/adminProductApi";
import { parseAdminProductDetailEnvelope } from "../model/adminProductContract";
import { toAdminProductError } from "../model/adminProductError";
import GovernanceDialog from "./GovernanceDialog";
import { Alert, Button } from "@/common/components/ui";

export default function SelectCurrentReleaseDialog({
  product,
  release,
  currentRelease,
  onClose,
  onSuccess,
  onVerify,
}) {
  const [busy, setBusy] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    let mutationAccepted = false;
    try {
      await adminProductApi.selectCurrentRelease(product.id, {
        releaseId: release.id,
      });
      mutationAccepted = true;
      const response = await adminProductApi.detail(product.id);
      const verifiedProduct = parseAdminProductDetailEnvelope(response.data);
      if (verifiedProduct.currentReleaseId !== release.id) {
        setVerificationPending(true);
        setError({
          message: "The request completed, but the Product pointer could not be verified. Refresh before retrying.",
        });
        onVerify();
        return;
      }
      onSuccess();
    } catch (caught) {
      if (mutationAccepted) {
        setVerificationPending(true);
        setError({
          message: "The server accepted the action, but the current-release pointer could not be verified. Close this dialog and review the refreshed Product before retrying.",
        });
        onVerify();
        return;
      }
      const mapped = toAdminProductError(
        caught,
        "Unable to select this release as current.",
      );
      setError(mapped);
      if (mapped.conflict || mapped.uncertain) onVerify();
    } finally {
      setBusy(false);
    }
  };

  const from = currentRelease
    ? `v${currentRelease.version}`
    : product.currentReleaseId
      ? "another release"
      : "no release";

  return (
    <GovernanceDialog
      title={`Make v${release.version} the current release?`}
      description={`${product.name || "This product"} currently uses ${from}. Customers will get v${release.version} instead. A suspended product stays suspended until you reactivate it.`}
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            loading={busy}
            disabled={verificationPending}
            data-autofocus
          >
            Make current
          </Button>
        </>
      }
    >
      {error ? <Alert tone="danger">{error.message}</Alert> : null}
    </GovernanceDialog>
  );
}
