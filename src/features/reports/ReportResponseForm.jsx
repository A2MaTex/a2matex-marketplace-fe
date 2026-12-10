import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FiSend } from "react-icons/fi";
import RichTextEditor from "@/features/publisher/pages/components/RichTextEditor";
import { answerReport } from "./reportApi";
import ReportImageUploader from "./ReportImageUploader";
import {
  reportErrorInfo, reportErrorMessage, REPORT_EDITOR_TOOLBAR, sanitizeReportHtml, visibleReportLength,
} from "./reportPresentation";
import { useReportImages } from "./useReportImages";
import styles from "./Reports.module.css";

export default function ReportResponseForm({
  id, refreshing, detailUnavailable, onClose, onRefresh, onAnswered, onChanged, onDraftChange, onBusyChange,
}) {
  const [content, setContent] = useState("");
  const [failure, setFailure] = useState(null);
  const [needsCheck, setNeedsCheck] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const fieldId = useId();
  const images = useReportImages();
  const sanitized = useMemo(() => sanitizeReportHtml(content), [content]);
  const length = useMemo(() => visibleReportLength(sanitized), [sanitized]);
  const dirty = length > 0 || images.items.length > 0;
  const ready = length > 0 && length <= 10_000 && images.items.every((image) => image.state === "uploaded");
  const contentError = length > 10_000 ? "Enter no more than 10,000 visible characters."
    : failure?.code === "INVALID_REPORT_CONTENT" ? failure.message : null;
  const imageError = failure?.code === "INVALID_REPORT_IMAGES" ? failure.message : null;

  useEffect(() => {
    onDraftChange(dirty);
    return () => onDraftChange(false);
  }, [dirty, onDraftChange]);

  const finish = () => {
    inFlight.current = false;
    setBusy(false);
    onBusyChange(false);
  };

  const begin = () => {
    inFlight.current = true;
    setBusy(true);
    onBusyChange(true);
  };

  const checkStatus = async () => {
    const current = await onRefresh();
    if (current) {
      setNeedsCheck(false);
      onChanged?.();
    }
    return current;
  };

  const recheck = async () => {
    if (inFlight.current || refreshing) return;
    begin();
    try {
      const current = await checkStatus();
      if (current?.permissions.canAnswer) {
        setFailure({ message: "This report is still awaiting a response. You can submit your draft again." });
      } else if (!current) {
        setFailure({ message: "Could not confirm the current report status. Your draft is still here." });
      }
    } finally {
      finish();
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || refreshing || detailUnavailable || needsCheck || inFlight.current
      || !window.confirm("Submit this response? It cannot be edited after submission.")) return;
    begin();
    setFailure(null);
    try {
      await answerReport(id, {
        content: sanitized,
        imageIds: images.items.map((image) => image.staticId),
      });
      await onAnswered();
    } catch (error) {
      const { code, status, ambiguous } = reportErrorInfo(error);
      const conflict = status === 409;
      if (ambiguous || conflict || status === 403 || status === 404) {
        setNeedsCheck(true);
        const current = await checkStatus();
        if (ambiguous && current?.permissions.canAnswer) {
          setFailure({ message: "This report is still awaiting a response. Your draft is ready to submit again." });
        } else {
          setFailure({ code, message: reportErrorMessage(error,
            "Could not confirm submission. Check the current report status before trying again.") });
        }
      } else {
        setFailure({ code, message: reportErrorMessage(error, "Unable to submit the response.") });
      }
    } finally {
      finish();
    }
  };

  return (
    <form className={`${styles.form} ${styles.responseForm}`} onSubmit={submit} aria-busy={busy}>
      <h3>Respond to report</h3>
      <p className={styles.guidelines}>You can only respond once. Your response cannot be edited after submission.</p>
      <div className={styles.field}>
        <div className={styles.fieldHeading}>
          <strong>Response content</strong><span>{length.toLocaleString()} / 10,000</span>
        </div>
        <RichTextEditor
          value={content} onChange={(value) => {
            setContent(value);
            if (failure?.code === "INVALID_REPORT_CONTENT") setFailure(null);
          }}
          toolbar={REPORT_EDITOR_TOOLBAR} sanitize={sanitizeReportHtml} ariaLabel="Response content"
          ariaRequired ariaInvalid={!!contentError} ariaDescribedBy={contentError ? fieldId : undefined}
          placeholder="Write your response" rows={6} disabled={busy}
        />
        {contentError ? <p id={fieldId} className={styles.fieldError} role="alert">{contentError}</p> : null}
      </div>
      <ReportImageUploader images={images} disabled={busy} serverError={imageError} />
      {failure && !contentError && !imageError ? <p className={styles.fieldError} role="alert">{failure.message}</p> : null}
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={onClose} disabled={busy}>Close</button>
        {needsCheck ? (
          <button type="button" className={styles.button} onClick={recheck} disabled={busy || refreshing}>
            Check report status
          </button>
        ) : null}
        <button type="submit" className={`${styles.button} ${styles.primary}`} disabled={!ready || busy || refreshing || detailUnavailable || needsCheck}>
          <FiSend aria-hidden="true" /> {busy && !needsCheck ? "Submitting…" : "Submit response"}
        </button>
      </div>
    </form>
  );
}
