import { useState } from "react";
import { Alert, Button, Dialog, FormField, Textarea, TextField } from "@/common/components/ui";
import { formatBalance } from "@/features/commerce/model/money";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { adminWithdrawalApi } from "./api/adminWithdrawalApi";
import { parseAdminWithdrawal } from "./model/adminWithdrawalContract";
import { toAdminWithdrawalError } from "./model/adminWithdrawalError";
import styles from "./AdminWithdrawalsPage.module.css";

const COPY = {
  approve: {
    title: "Approve this withdrawal?",
    description:
      "Approving confirms the request is valid. Transfer the money next, then mark it as paid.",
    confirm: "Approve",
    tone: "primary",
  },
  reject: {
    title: "Reject this withdrawal",
    description: "The amount goes back to the publisher's balance. They will see your reason.",
    confirm: "Reject request",
    tone: "danger",
  },
  markPaid: {
    title: "Mark as paid",
    description:
      "Only do this after the bank transfer has gone through. This cannot be undone.",
    confirm: "Mark as paid",
    tone: "primary",
  },
};

function BankDetails({ withdrawal }) {
  return (
    <dl className={styles.details}>
      <div>
        <dt>Publisher</dt>
        <dd>
          {withdrawal.publisher.fullName}
          {withdrawal.publisher.email ? (
            <span className={styles.muted}> · {withdrawal.publisher.email}</span>
          ) : null}
        </dd>
      </div>
      <div>
        <dt>Amount</dt>
        <dd className={styles.mono}>{formatBalance(withdrawal.amount)} VND</dd>
      </div>
      <div>
        <dt>Bank</dt>
        <dd>{withdrawal.bankName}</dd>
      </div>
      <div>
        <dt>Account number</dt>
        <dd className={styles.mono}>{withdrawal.bankAccountNumber}</dd>
      </div>
      <div>
        <dt>Account holder</dt>
        <dd>{withdrawal.bankAccountHolder}</dd>
      </div>
      <div>
        <dt>Requested</dt>
        <dd>{formatCommerceDate(withdrawal.createdAt, { withTime: true })}</dd>
      </div>
    </dl>
  );
}

/**
 * Approve, reject (with a reason) or mark paid (with the bank transfer reference).
 * `action` is "approve" | "reject" | "markPaid"; the dialog is open while both are set.
 */
export default function WithdrawalActionDialog({ withdrawal, action, onClose, onDone }) {
  const [text, setText] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const open = Boolean(withdrawal && action);
  const copy = COPY[action] ?? COPY.approve;
  const needsText = action === "reject" || action === "markPaid";
  const textError =
    needsText && touched && !text.trim()
      ? action === "reject"
        ? "Enter a reason for the publisher."
        : "Enter the bank transfer reference."
      : null;

  const close = () => {
    if (submitting) return;
    setText("");
    setTouched(false);
    setServerError(null);
    onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (needsText && !text.trim()) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const request =
        action === "approve"
          ? adminWithdrawalApi.approve(withdrawal.id)
          : action === "reject"
            ? adminWithdrawalApi.reject(withdrawal.id, text.trim())
            : adminWithdrawalApi.markPaid(withdrawal.id, text.trim());
      const response = await request;
      const updated = parseAdminWithdrawal({ ...withdrawal, ...response.data?.data });
      setText("");
      setTouched(false);
      onDone(updated, action);
    } catch (error) {
      setServerError(toAdminWithdrawalError(error, "The request failed. Please try again.").message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={copy.title}
      description={copy.description}
      dismissible={!submitting}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="withdrawal-action-form"
            variant={copy.tone === "danger" ? "danger" : "primary"}
            loading={submitting}
          >
            {copy.confirm}
          </Button>
        </>
      }
    >
      {open ? (
        <form id="withdrawal-action-form" className={styles.form} onSubmit={submit} noValidate>
          <BankDetails withdrawal={withdrawal} />
          {action === "reject" ? (
            <FormField label="Reason" required error={textError} hint="Shown to the publisher.">
              <Textarea
                rows={3}
                maxLength={1000}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="e.g. The account holder does not match the publisher's name."
                data-autofocus
              />
            </FormField>
          ) : null}
          {action === "markPaid" ? (
            <TextField
              label="Bank transfer reference"
              required
              maxLength={255}
              value={text}
              onChange={(event) => setText(event.target.value)}
              error={textError}
              hint="The reference from your bank, so the publisher can match the transfer."
              placeholder="e.g. FT2612080001"
              data-autofocus
            />
          ) : null}
          {serverError ? <Alert tone="danger">{serverError}</Alert> : null}
        </form>
      ) : null}
    </Dialog>
  );
}
