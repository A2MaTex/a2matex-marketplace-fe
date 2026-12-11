import { useMemo, useState } from "react";
import { FiCreditCard, FiHash, FiUser } from "react-icons/fi";
import { Alert, Button, Dialog, TextField } from "@/common/components/ui";
import { formatBalance } from "@/features/commerce/model/money";
import { earningsApi } from "./api/earningsApi";
import { parseWithdrawalMutation } from "./model/earningsContract";
import { toEarningsError } from "./model/earningsError";
import styles from "./EarningsPage.module.css";

const EMPTY = { amount: "", bankName: "", bankAccountNumber: "", bankAccountHolder: "" };

const validate = (form, balance) => {
  const errors = {};
  const amount = form.amount.replace(/[.\s]/g, "");
  if (!amount) errors.amount = "Enter an amount.";
  else if (!/^\d+$/.test(amount) || BigInt(amount) === 0n) errors.amount = "Enter a whole amount in VND.";
  else if (BigInt(amount) > BigInt(balance)) errors.amount = "The amount is more than your withdrawable sales earnings.";
  if (!form.bankName.trim()) errors.bankName = "Enter the bank name.";
  if (!form.bankAccountNumber.trim()) errors.bankAccountNumber = "Enter the account number.";
  else if (!/^[\d\s-]+$/.test(form.bankAccountNumber.trim())) {
    errors.bankAccountNumber = "Use digits only.";
  }
  if (!form.bankAccountHolder.trim()) errors.bankAccountHolder = "Enter the account holder's name.";
  return { errors, amount };
};

/**
 * Withdrawal request. One idempotency key per set of details: retrying unchanged
 * details after a network error cannot create a second request.
 */
export default function RequestWithdrawalDialog({ open, onClose, balance, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const { errors, amount } = useMemo(() => validate(form, balance), [form, balance]);
  const shown = touched ? errors : {};

  const reset = () => {
    setForm(EMPTY);
    setTouched(false);
    setServerError(null);
    setIdempotencyKey(crypto.randomUUID());
  };

  const close = () => {
    if (submitting) return;
    reset();
    onClose();
  };

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    // New details need a new key; the old one belongs to the previous claim.
    setIdempotencyKey(crypto.randomUUID());
    setServerError(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const response = await earningsApi.createWithdrawal(
        {
          amount,
          bankName: form.bankName.trim(),
          bankAccountNumber: form.bankAccountNumber.replace(/[\s-]/g, ""),
          bankAccountHolder: form.bankAccountHolder.trim(),
        },
        { idempotencyKey },
      );
      const withdrawal = parseWithdrawalMutation(response.data);
      reset();
      onCreated(withdrawal);
    } catch (error) {
      setServerError(toEarningsError(error, "We could not send your withdrawal request."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      dismissible={!submitting}
      title="Request withdrawal"
      description="The amount is held from your sales earnings until an admin pays it to your bank account."
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="withdrawal-form" loading={submitting}>
            Send request
          </Button>
        </>
      }
    >
      <form id="withdrawal-form" className={styles.form} onSubmit={submit} noValidate>
        <p className={styles.available}>
          Withdrawable <strong>{formatBalance(balance)} VND</strong>
        </p>
        {serverError ? <Alert tone="danger">{serverError.message}</Alert> : null}
        <TextField
          label="Amount (VND)"
          name="amount"
          inputMode="numeric"
          required
          value={form.amount}
          onChange={change}
          error={shown.amount}
          placeholder="e.g. 200000"
          autoComplete="off"
        />
        <TextField
          label="Bank"
          name="bankName"
          required
          value={form.bankName}
          onChange={change}
          error={shown.bankName}
          leftIcon={<FiCreditCard />}
          placeholder="e.g. Vietcombank"
          maxLength={255}
        />
        <TextField
          label="Account number"
          name="bankAccountNumber"
          inputMode="numeric"
          required
          value={form.bankAccountNumber}
          onChange={change}
          error={shown.bankAccountNumber}
          leftIcon={<FiHash />}
          maxLength={50}
          autoComplete="off"
        />
        <TextField
          label="Account holder"
          name="bankAccountHolder"
          required
          value={form.bankAccountHolder}
          onChange={change}
          error={shown.bankAccountHolder}
          leftIcon={<FiUser />}
          hint="As printed on the bank account."
          maxLength={255}
          autoComplete="off"
        />
      </form>
    </Dialog>
  );
}
