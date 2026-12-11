import { useMemo, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  FormField,
  Input,
  TextField,
  Textarea,
} from "@/common/components/ui";
import { isCommerceUuid } from "@/features/commerce/model/commerceContract";
import { adminEntitlementApi } from "../api/adminEntitlementApi";
import { useAdminEntitlementReferences } from "../hooks/useAdminEntitlementReferences";
import {
  ADMIN_ENTITLEMENT_REASON_MAX_LENGTH,
  buildGrantEntitlementRequest,
} from "../model/adminEntitlementRequest";
import { toAdminEntitlementError } from "../model/adminEntitlementError";
import { parseAdminEntitlementEnvelope } from "../model/adminEntitlementContract";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../EntitlementManagementPage.module.css";

const initialForm = (defaults) => ({
  customerId: defaults.customerId ?? "",
  productId: defaults.productId ?? "",
  lifetime: true,
  expiresAt: "",
  reason: "",
});

const referenceHint = (reference, kind) => {
  if (!reference) return `Paste the ${kind} ID.`;
  if (reference.status === "loading") return `Looking up the ${kind}…`;
  const name = reference.name || `${kind} not found`;
  return reference.secondary ? `${name} · ${reference.secondary}` : name;
};

/** Two steps: fill the form, then confirm what will be sent. */
export default function GrantEntitlementDialog({ defaults, onClose, onSuccess, onVerify }) {
  const [form, setForm] = useState(() => initialForm(defaults));
  const [request, setRequest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const timezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "local time",
    [],
  );
  const customerId = form.customerId.trim();
  const productId = form.productId.trim();
  const references = useAdminEntitlementReferences([
    {
      customerId: isCommerceUuid(customerId) ? customerId : null,
      productId: isCommerceUuid(productId) ? productId : null,
    },
  ]);
  const customerReference = references.customers[customerId];
  const productReference = references.products[productId];
  const fieldError = (field) => (error?.field === field ? error.message : undefined);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setRequest(null);
    setError(null);
  };

  const review = (event) => {
    event.preventDefault();
    try {
      setRequest(buildGrantEntitlementRequest(form));
      setError(null);
    } catch (caught) {
      setError(toAdminEntitlementError(caught));
    }
  };

  const submit = async () => {
    if (!request || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await adminEntitlementApi.grant(request);
      parseAdminEntitlementEnvelope(response.data);
      onSuccess();
    } catch (caught) {
      const mapped = toAdminEntitlementError(caught, "Unable to grant this access.");
      setError(mapped);
      if (mapped.verifyRequired) onVerify();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      size="lg"
      title="Grant access"
      description="Give a customer access to a product without a purchase, or reset the access they have."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          {request ? (
            <Button onClick={submit} loading={busy}>
              Confirm and grant
            </Button>
          ) : (
            <Button type="submit" form="grant-entitlement-form">
              Review
            </Button>
          )}
        </>
      }
    >
      <form id="grant-entitlement-form" onSubmit={review} noValidate className={frame.stackLg}>
        <div className={styles.twoCol}>
          <TextField
            label="Customer ID"
            required
            value={form.customerId}
            onChange={(event) => update("customerId", event.target.value)}
            autoComplete="off"
            placeholder="00000000-0000-4000-8000-000000000000"
            hint={referenceHint(customerReference, "customer")}
            error={fieldError("customerId")}
            data-autofocus
          />
          <TextField
            label="Product ID"
            required
            value={form.productId}
            onChange={(event) => update("productId", event.target.value)}
            autoComplete="off"
            placeholder="00000000-0000-4000-8000-000000000000"
            hint={referenceHint(productReference, "product")}
            error={fieldError("productId")}
          />
        </div>

        <fieldset className={styles.choice}>
          <legend className={frame.sectionTitle}>How long</legend>
          <label>
            <input
              type="radio"
              name="expiry-mode"
              checked={form.lifetime}
              onChange={() => update("lifetime", true)}
            />
            No expiry
          </label>
          <label>
            <input
              type="radio"
              name="expiry-mode"
              checked={!form.lifetime}
              onChange={() => update("lifetime", false)}
            />
            Until a date
          </label>
        </fieldset>
        {!form.lifetime ? (
          <FormField label={`Expires (${timezone})`} required error={fieldError("expiresAt")}>
            <Input
              type="datetime-local"
              value={form.expiresAt}
              onChange={(event) => update("expiresAt", event.target.value)}
            />
          </FormField>
        ) : null}

        <FormField
          label="Reason"
          required
          hint={`${form.reason.length} / ${ADMIN_ENTITLEMENT_REASON_MAX_LENGTH}. Saved in the access history.`}
          error={fieldError("reason")}
        >
          <Textarea
            value={form.reason}
            onChange={(event) => update("reason", event.target.value)}
            maxLength={ADMIN_ENTITLEMENT_REASON_MAX_LENGTH}
            rows={3}
            placeholder="Why is this access being granted?"
          />
        </FormField>

        {request ? (
          <Alert tone="warning" title="This replaces their current access">
            <p className={frame.prose}>
              If they already have access, its end date is set to the one below, even if that is
              sooner. Revoked access is restored.
            </p>
            <dl className={frame.facts}>
              <div>
                <dt>Customer</dt>
                <dd>{customerReference?.name ?? request.customerId}</dd>
              </div>
              <div>
                <dt>Product</dt>
                <dd>{productReference?.name ?? request.productId}</dd>
              </div>
              <div>
                <dt>Expires</dt>
                <dd>{request.expiresAt ? new Date(request.expiresAt).toLocaleString("en-GB") : "Never"}</dd>
              </div>
            </dl>
          </Alert>
        ) : null}

        {error && !["customerId", "productId", "expiresAt", "reason"].includes(error.field) ? (
          <Alert tone="danger">{error.message}</Alert>
        ) : null}
      </form>
    </Dialog>
  );
}
