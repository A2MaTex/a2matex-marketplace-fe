import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useBeforeUnload } from "react-router-dom";
import { FiBox, FiSend } from "react-icons/fi";
import RichTextEditor from "@/features/publisher/pages/components/RichTextEditor";
import { createReport } from "./reportApi";
import ReportDialog from "./ReportDialog";
import ReportImageUploader from "./ReportImageUploader";
import { useReportImages } from "./useReportImages";
import {
  reportErrorInfo, reportErrorMessage, reportLink, reportMessage, REPORT_EDITOR_TOOLBAR, sanitizeReportHtml, visibleReportLength,
} from "./reportPresentation";
import styles from "./Reports.module.css";

export default function ReportComposer({ product, eligibility, onCancel, onCreated }) {
  const [receiver, setReceiver] = useState("ADMIN");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submission, setSubmission] = useState(null);
  const active = useRef(false);
  const leaving = useRef(false);
  const fieldId = useId();
  const images = useReportImages();
  const sanitized = useMemo(() => sanitizeReportHtml(content), [content]);
  const length = useMemo(() => visibleReportLength(sanitized), [sanitized]);
  const dirty = !!length || images.items.length > 0 || receiver !== "ADMIN";
  const shouldBlock = useCallback(({ currentLocation, nextLocation }) =>
    !leaving.current && (dirty || active.current)
    && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  [dirty]);
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (!active.current && window.confirm("Discard this unsaved report?")) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useBeforeUnload(useCallback((event) => {
    if (!leaving.current && (dirty || active.current)) {
      event.preventDefault();
      event.returnValue = "";
    }
  }, [dirty]));

  const data = eligibility.data;
  const decision = data?.receivers[receiver];
  const payload = {
    productId: product?.id ?? null,
    receiverType: receiver,
    content: sanitized,
    imageIds: images.items.map((item) => item.staticId).filter(Boolean),
  };
  const signature = JSON.stringify(payload);
  const unchanged = submission?.signature === signature;
  const failure = submission?.failure;
  const retryUnconfirmed = unchanged && failure?.ambiguous;
  const keyConflict = unchanged && failure?.code === "IDEMPOTENCY_KEY_CONFLICT";
  const blocked = eligibility.loading || !!eligibility.error || !decision?.allowed;
  const cannotSubmit = submitting || keyConflict || (!retryUnconfirmed && blocked)
    || length === 0 || length > 10_000 || images.items.some((item) => item.state !== "uploaded");
  const contentError = length > 10_000
    ? "Enter no more than 10,000 visible characters."
    : unchanged && failure?.code === "INVALID_REPORT_CONTENT" ? failure.message : null;
  const imageError = unchanged && failure?.code === "INVALID_REPORT_IMAGES" ? failure.message : null;

  const cancel = () => {
    if (active.current || (dirty && !window.confirm("Discard this unsaved report?"))) return;
    leaving.current = true;
    onCancel();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (cannotSubmit || active.current) return;
    const key = unchanged ? submission.key : crypto.randomUUID();
    active.current = true;
    setSubmitting(true);
    setSubmission({ signature, key });
    try {
      const report = await createReport(payload, key);
      leaving.current = true;
      onCreated(report);
    } catch (error) {
      const info = reportErrorInfo(error);
      const message = reportErrorMessage(error, info.ambiguous
        ? "We could not confirm submission. Retry to check this same request safely."
        : "Unable to submit the report. Try again.");
      setSubmission({ signature, key, failure: { ...info, message } });
      if (info.status === 409 || info.status === 429 || info.code === "ENTITLEMENT_REQUIRED") {
        eligibility.refresh();
      }
    } finally {
      active.current = false;
      setSubmitting(false);
    }
  };

  const form = (
    <form className={styles.form} onSubmit={submit} aria-busy={submitting}>
      {product ? (
        <div className={styles.productCard}>
          {product.thumbnail ? <img src={product.thumbnail} alt="" /> : <FiBox aria-hidden="true" />}
          <div><strong>{product.name}</strong><small>{product.publisher}</small></div>
        </div>
      ) : null}
      {product ? (
        <fieldset className={styles.recipients} disabled={submitting}>
          <legend>Recipient</legend>
          {[["ADMIN", "Admin"], ["PUBLISHER", "Publisher"]].map(([value, label]) => {
            const option = data?.receivers[value];
            return (
              <label key={value}>
                <input
                  type="radio" name={`${fieldId}-receiver`} value={value}
                  checked={receiver === value} disabled={!option?.allowed || !!eligibility.error}
                  onChange={() => setReceiver(value)}
                />
                <span><strong>{label}</strong>{option?.reason ? <small>{reportMessage(option.reason, data)}</small> : null}</span>
              </label>
            );
          })}
        </fieldset>
      ) : <p className={styles.fixedRecipient}><span>Recipient</span><strong>Admin</strong></p>}
      <div className={styles.guidelines}>
        <div>Five reports per day{product ? " · One pending report per product" : ""}.</div>
        <div>Recipients have five days to respond. Submitted reports cannot be edited.</div>
        {data ? <strong>{data.remainingReportsToday} of {data.dailyLimit} submissions remaining today</strong> : null}
      </div>
      {eligibility.loading ? <p role="status" className={styles.muted}>Checking report eligibility…</p> : null}
      {eligibility.error ? (
        <p className={styles.fieldError} role="alert">
          {reportErrorMessage(eligibility.error, "Could not check report eligibility.")}{" "}
          <button type="button" className={styles.textButton} onClick={eligibility.refresh}>Retry eligibility</button>
        </p>
      ) : null}
      {!product && decision?.reason ? <p role="status" className={styles.fieldError}>{reportMessage(decision.reason, data)}</p> : null}
      {data?.pendingReportId ? <Link to={reportLink(data.pendingReportId)}>View your pending report</Link> : null}
      <div className={styles.field}>
        <div className={styles.fieldHeading}><strong>Report content</strong><span>{length.toLocaleString()} / 10,000</span></div>
        <RichTextEditor
          value={content} onChange={setContent} toolbar={REPORT_EDITOR_TOOLBAR} sanitize={sanitizeReportHtml}
          placeholder="Describe the issue" ariaLabel="Report content"
          ariaRequired ariaInvalid={!!contentError} ariaDescribedBy={contentError ? fieldId : undefined}
          rows={6} disabled={submitting}
        />
        {contentError ? <p id={fieldId} className={styles.fieldError} role="alert">{contentError}</p> : null}
      </div>
      <ReportImageUploader images={images} disabled={submitting} serverError={imageError} />
      {failure && !["INVALID_REPORT_CONTENT", "INVALID_REPORT_IMAGES"].includes(failure.code) ? (
        <p className={styles.fieldError} role="alert">{reportMessage(failure.code, data) ?? failure.message}</p>
      ) : null}
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={cancel} disabled={submitting}>Cancel</button>
        <button type="submit" className={`${styles.button} ${styles.primary}`} disabled={cannotSubmit}>
          <FiSend aria-hidden="true" /> {submitting ? "Submitting…" : retryUnconfirmed ? "Retry submission" : "Submit report"}
        </button>
      </div>
    </form>
  );

  return product ? <ReportDialog title="Report product" onClose={cancel} busy={submitting}>{form}</ReportDialog> : form;
}
