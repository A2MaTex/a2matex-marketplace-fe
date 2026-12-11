import { useEffect, useMemo, useState } from "react";
import { adminProductApi } from "../api/adminProductApi";
import { loadAllProductReleases } from "../hooks/useAdminProductGovernance";
import {
  ADMIN_RELEASE_REASON_MAX_LENGTH,
  buildDisableReleaseRequest,
  parseAdminProductDetailEnvelope,
  parseAdminProductReleaseDetailEnvelope,
} from "../model/adminProductContract";
import { toAdminProductError } from "../model/adminProductError";
import GovernanceDialog from "./GovernanceDialog";
import { Alert, Button, FormField, Select, Textarea } from "@/common/components/ui";
import frame from "../../../components/layout/AdminPage.module.css";

export default function DisableReleaseDialog({
  product,
  release,
  onClose,
  onSuccess,
  onVerify,
}) {
  const replacementRequired = product.status === "ACTIVE" && release.isCurrent;
  const [reason, setReason] = useState("");
  const [replacementReleaseId, setReplacementReleaseId] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(replacementRequired);
  const [busy, setBusy] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!replacementRequired) return undefined;
    const controller = new AbortController();
    loadAllProductReleases(product.id, { signal: controller.signal })
      .then((items) =>
        Promise.all(
          items
            .filter(
              (candidate) =>
                candidate.id !== release.id && candidate.status === "PUBLISHED",
            )
            .map((candidate) =>
              adminProductApi
                .releaseDetail(product.id, candidate.id, { signal: controller.signal })
                .then((response) =>
                  parseAdminProductReleaseDetailEnvelope(response.data, product.id),
                ),
            ),
        ),
      )
      .then((details) => {
        setCandidates(
          details.filter(
            (candidate) =>
              Boolean(candidate.packageHash) && Boolean(candidate.downloadUrl),
          ),
        );
      })
      .catch((caught) => {
        if (caught?.code !== "ERR_CANCELED") {
          setError(toAdminProductError(caught, "Unable to load replacement releases."));
        }
      })
      .finally(() => setLoadingCandidates(false));
    return () => controller.abort();
  }, [product.id, release.id, replacementRequired]);

  const selectedCandidate = useMemo(
    () => candidates.find((candidate) => candidate.id === replacementReleaseId),
    [candidates, replacementReleaseId],
  );

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (replacementRequired && !selectedCandidate) {
      setError({ field: "replacementReleaseId", message: "Choose a replacement release." });
      return;
    }
    let request;
    try {
      request = buildDisableReleaseRequest({ reason, replacementReleaseId });
    } catch (caught) {
      setError(toAdminProductError(caught));
      return;
    }
    setBusy(true);
    setError(null);
    let mutationAccepted = false;
    try {
      await adminProductApi.disableRelease(product.id, release.id, request);
      mutationAccepted = true;
      const [productResponse, releaseResponse] = await Promise.all([
        adminProductApi.detail(product.id),
        adminProductApi.releaseDetail(product.id, release.id),
      ]);
      const verifiedProduct = parseAdminProductDetailEnvelope(productResponse.data);
      const verifiedRelease = parseAdminProductReleaseDetailEnvelope(
        releaseResponse.data,
        product.id,
      );
      const expectedPointer = replacementRequired
        ? replacementReleaseId
        : release.isCurrent
          ? null
          : product.currentReleaseId;
      if (
        verifiedRelease.status !== "DISABLED" ||
        verifiedProduct.currentReleaseId !== expectedPointer
      ) {
        setVerificationPending(true);
        setError({
          message: "The request completed, but the disabled state or current-release pointer could not be verified. Refresh before retrying.",
        });
        onVerify();
        return;
      }
      onSuccess();
    } catch (caught) {
      if (mutationAccepted) {
        setVerificationPending(true);
        setError({
          message: "The server accepted the disable action, but the final release state could not be verified. Close this dialog and review the refreshed records before retrying.",
        });
        onVerify();
        return;
      }
      const mapped = toAdminProductError(caught, "Unable to disable this release.");
      setError(mapped);
      if (mapped.conflict || mapped.uncertain) onVerify();
    } finally {
      setBusy(false);
    }
  };

  const noReplacement = replacementRequired && !loadingCandidates && candidates.length === 0;

  return (
    <GovernanceDialog
      title={`Disable v${release.version}?`}
      description={
        replacementRequired
          ? "This is the live release of an active product, so pick another published release to replace it. A disabled release can't be turned back on."
          : release.isCurrent
            ? "The product will have no current release, since it isn't active. A disabled release can't be turned back on."
            : "Customers can no longer download it. A disabled release can't be turned back on."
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
            form="disable-release-form"
            variant="danger"
            loading={busy}
            disabled={verificationPending || loadingCandidates || noReplacement}
          >
            Disable release
          </Button>
        </>
      }
    >
      <form id="disable-release-form" onSubmit={submit} noValidate className={frame.stackLg}>
        {replacementRequired ? (
          <FormField
            label="Replace with"
            required
            hint={noReplacement ? "There is no other packaged release, so this one can't be disabled while the product is active." : undefined}
            error={error?.field === "replacementReleaseId" ? error.message : undefined}
          >
            <Select
              data-autofocus
              value={replacementReleaseId}
              disabled={loadingCandidates || busy}
              placeholder={loadingCandidates ? "Loading releases…" : "Choose a published release"}
              options={candidates.map((candidate) => ({
                value: candidate.id,
                label: `v${candidate.version}${candidate.isCurrent ? " (current)" : ""}`,
              }))}
              onChange={(event) => {
                setReplacementReleaseId(event.target.value);
                setError(null);
              }}
            />
          </FormField>
        ) : null}
        <FormField
          label="Reason"
          required
          hint={`${reason.length} / ${ADMIN_RELEASE_REASON_MAX_LENGTH}`}
          error={error?.field === "reason" ? error.message : undefined}
        >
          <Textarea
            data-autofocus={!replacementRequired ? true : undefined}
            rows={4}
            value={reason}
            maxLength={ADMIN_RELEASE_REASON_MAX_LENGTH}
            onChange={(event) => {
              setReason(event.target.value);
              setError(null);
            }}
          />
        </FormField>
        {error && !["reason", "replacementReleaseId"].includes(error.field) ? (
          <Alert tone="danger">{error.message}</Alert>
        ) : null}
      </form>
    </GovernanceDialog>
  );
}
