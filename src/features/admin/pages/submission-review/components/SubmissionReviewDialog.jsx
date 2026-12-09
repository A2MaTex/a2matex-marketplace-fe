import { useId, useMemo, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import {
  Alert,
  Button,
  Dialog,
  FormField,
  IconButton,
  TextField,
  Textarea,
} from "@/common/components/ui";
import {
  buildReviewRequest,
  createReviewForm,
  REVIEW_LIMITS,
  reviewFeedbackBytes,
} from "../model/adminSubmissionReview";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/SubmissionReview.module.css";

const DECISIONS = [
  { value: "APPROVE", label: "Approve", eligibility: "canApprove" },
  { value: "REQUEST_CHANGES", label: "Request changes", eligibility: "canRequestChanges" },
  { value: "REJECT", label: "Reject", eligibility: "canReject" },
];

const SUBMIT_LABEL = {
  APPROVE: "Approve submission",
  REQUEST_CHANGES: "Send change request",
  REJECT: "Reject submission",
};

export default function SubmissionReviewDialog({
  submission,
  initialDecision,
  eligibility,
  busy,
  error,
  onSubmit,
  onClose,
}) {
  const formId = useId();
  const [decision, setDecision] = useState(initialDecision);
  const [form, setForm] = useState(createReviewForm);
  const [clientErrors, setClientErrors] = useState({});
  const fieldErrors = { ...clientErrors, ...(error?.fieldErrors ?? {}) };
  const bytes = useMemo(() => reviewFeedbackBytes(form), [form]);
  const feedbackRequired = decision !== "APPROVE";
  const overLimit = feedbackRequired && bytes > REVIEW_LIMITS.serializedBytes;

  const clearError = (key) =>
    setClientErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });

  const setSummary = (value) => {
    setForm((current) => ({ ...current, summary: value }));
    clearError("summary");
  };

  const updateItem = (index, field, value) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
    clearError(`items.${index}.${field}`);
  };

  const submit = (event) => {
    event.preventDefault();
    try {
      const request = buildReviewRequest(decision, form);
      setClientErrors({});
      onSubmit(request);
    } catch (validationError) {
      setClientErrors(validationError.fieldErrors ?? {});
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!busy}
      size="lg"
      title={`Review submission #${submission.number}`}
      description={`${submission.productSnapshot.name} · v${submission.releaseRequest.version}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={decision === "REJECT" ? "danger" : "primary"}
            loading={busy}
            disabled={overLimit}
          >
            {SUBMIT_LABEL[decision]}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className={frame.stackLg}>
        <div className={styles.segmented} role="radiogroup" aria-label="Decision">
          {DECISIONS.map(({ value, label, eligibility: key }) => (
            <button
              type="button"
              role="radio"
              aria-checked={decision === value}
              key={value}
              disabled={!eligibility[key] || busy}
              onClick={() => {
                setDecision(value);
                setClientErrors({});
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {decision === "APPROVE" ? (
          <Alert tone="info" title="Approving starts a release build">
            The package is built from this submission. The product is not published or made
            visible on the marketplace until that release is selected.
          </Alert>
        ) : (
          <>
            <FormField
              label="Message to the publisher"
              required
              hint={`${form.summary.length} / ${REVIEW_LIMITS.summary} characters. Explain the decision and what they should do next.`}
              error={fieldErrors.summary}
            >
              <Textarea
                value={form.summary}
                onChange={(event) => setSummary(event.target.value)}
                rows={5}
                maxLength={REVIEW_LIMITS.summary + 1}
                autoFocus
              />
            </FormField>

            <div className={styles.itemsHeader}>
              <div>
                <p className={frame.sectionTitle}>Specific issues (optional)</p>
                <p className={frame.sub}>
                  One issue per item. Add a node ID if it helps the publisher find the problem.
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<FiPlus />}
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    items: [...current.items, { message: "", nodeId: "" }],
                  }))
                }
                disabled={busy || form.items.length >= REVIEW_LIMITS.items}
              >
                Add issue
              </Button>
            </div>
            {fieldErrors.items ? <Alert tone="danger">{fieldErrors.items}</Alert> : null}

            {form.items.map((item, index) => (
              <fieldset key={index} className={styles.item}>
                <legend className={frame.sub}>Issue {index + 1}</legend>
                <FormField
                  label="Issue"
                  required
                  hint={`${item.message.length} / ${REVIEW_LIMITS.itemMessage}`}
                  error={fieldErrors[`items.${index}.message`]}
                >
                  <Textarea
                    value={item.message}
                    onChange={(event) => updateItem(index, "message", event.target.value)}
                    rows={2}
                    maxLength={REVIEW_LIMITS.itemMessage + 1}
                  />
                </FormField>
                <div className={styles.itemRow}>
                  <TextField
                    label="Node ID"
                    value={item.nodeId}
                    onChange={(event) => updateItem(index, "nodeId", event.target.value)}
                    maxLength={REVIEW_LIMITS.nodeId + 1}
                    placeholder="Optional"
                    error={fieldErrors[`items.${index}.nodeId`]}
                  />
                  <IconButton
                    icon={<FiTrash2 />}
                    label={`Remove issue ${index + 1}`}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        items: current.items.filter((_, itemIndex) => itemIndex !== index),
                      }))
                    }
                    disabled={busy}
                  />
                </div>
              </fieldset>
            ))}

            {overLimit || fieldErrors.feedback ? (
              <Alert tone="danger">
                {fieldErrors.feedback ??
                  `The feedback is too long (${bytes.toLocaleString("en")} of ${REVIEW_LIMITS.serializedBytes.toLocaleString("en")} bytes). Shorten it.`}
              </Alert>
            ) : null}
          </>
        )}

        {error ? <Alert tone="danger">{error.message}</Alert> : null}
      </form>
    </Dialog>
  );
}
