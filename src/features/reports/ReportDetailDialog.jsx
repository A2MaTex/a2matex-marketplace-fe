import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiBox, FiFileText, FiImage } from "react-icons/fi";
import { getReport, withdrawReport } from "./reportApi";
import ReportDialog from "./ReportDialog";
import { ReportStatus } from "./ReportFeedback";
import ReportResponseForm from "./ReportResponseForm";
import {
  formatReportDate, recipientLabel, reportErrorInfo, reportErrorMessage,
  REPORT_STATUS_MESSAGES, sanitizeReportHtml,
} from "./reportPresentation";
import useReportResource from "./useReportResource";
import styles from "./Reports.module.css";

function ReportImage({ image, label, onOpen, onError }) {
  const [failed, setFailed] = useState(false);
  return (
    <button type="button" className={styles.thumbnail} onClick={() => onOpen(image)} aria-label={`Enlarge ${label}`}>
      {failed ? <FiImage aria-hidden="true" /> : <img
        src={image.url} alt="" loading="lazy"
        onError={() => { setFailed(true); onError(image); }}
      />}
    </button>
  );
}

function ReportImages({ images, onOpen, onError, label }) {
  if (!images.length) return null;
  return (
    <div className={styles.imageStrip} aria-label={label}>
      {images.map((image, index) => (
        <ReportImage key={`${image.staticId}:${image.url}`} image={image} label={`${label} ${index + 1}`} onOpen={onOpen} onError={onError} />
      ))}
    </div>
  );
}

export default function ReportDetailDialog({ id, inbox, onClose, onWithdrawn, onAnswered, onChanged, notification }) {
  const load = useCallback((signal) => getReport(id, signal), [id]);
  const { data, error, loading, refresh } = useReportResource(id, load);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewFailure, setPreviewFailure] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [responding, setResponding] = useState(false);
  const [responseConfirmed, setResponseConfirmed] = useState(false);
  const responseDraft = useRef(false);
  const actionRunning = useRef(false);
  const refreshedImages = useRef(new Set());
  const preview = [...(data?.images ?? []), ...(data?.response?.images ?? [])]
    .find((image) => image.staticId === selectedImage);
  const hasTransientError = !!inbox && !!error && reportErrorInfo(error).ambiguous;
  const visibleReport = data && (!error || hasTransientError);
  const effectiveStatus = responseConfirmed ? "ANSWERED" : data?.status;

  useEffect(() => {
    if (!preview || loading || error) return undefined;
    const remaining = new Date(preview.expiresAt).getTime() - Date.now();
    const timer = window.setTimeout(refresh, Math.max(0, remaining));
    return () => window.clearTimeout(timer);
  }, [preview, loading, error, refresh]);

  const imageFailed = (image) => {
    if (loading || refreshedImages.current.has(image.staticId)) return;
    refreshedImages.current.add(image.staticId);
    refresh();
  };

  const openImage = (image) => {
    if (responding) return;
    setSelectedImage(image.staticId);
    setPreviewFailure(null);
    if (Date.parse(image.expiresAt) <= Date.now() || refreshedImages.current.has(image.staticId)) refresh();
  };

  const close = () => {
    if (actionRunning.current || responding) return;
    if (selectedImage) setSelectedImage(null);
    else if (!responseDraft.current || window.confirm("Discard your unsaved response?")) onClose();
  };

  const draftChanged = useCallback((dirty) => { responseDraft.current = dirty; }, []);

  const responseSaved = async () => {
    setResponseConfirmed(true);
    onAnswered?.();
    await refresh();
  };

  const withdraw = async () => {
    if (actionRunning.current || !data?.permissions.canCancel || !window.confirm("Withdraw this report?")) return;
    actionRunning.current = true;
    setWithdrawing(true);
    setActionError(null);
    try {
      await withdrawReport(id);
      await refresh();
      onWithdrawn?.();
    } catch (err) {
      const { status, ambiguous } = reportErrorInfo(err);
      setActionError(reportErrorMessage(err, "Could not confirm withdrawal. Check the current report status."));
      if (status === 409 || ambiguous) {
        await refresh();
        onChanged?.();
      }
    } finally {
      actionRunning.current = false;
      setWithdrawing(false);
    }
  };

  return (
    <ReportDialog title={selectedImage ? "Report image" : "Report details"} onClose={close} busy={withdrawing || responding}>
      {selectedImage ? (
        <div className={styles.imagePreview}>
          <button type="button" className={styles.button} onClick={close}><FiArrowLeft aria-hidden="true" /> Back to report</button>
          {loading ? <p role="status">Refreshing image…</p> : null}
          {error || (!loading && (!preview || previewFailure === preview.url)) ? (
            <p role="alert" className={styles.fieldError}>Could not load this image.{" "}
              <button type="button" className={styles.textButton} onClick={() => { setPreviewFailure(null); refresh(); }}>Retry image</button>
            </p>
          ) : null}
          {preview && !loading && !error && previewFailure !== preview.url ? (
            <img src={preview.url} alt="Report attachment" onError={() => { setPreviewFailure(preview.url); imageFailed(preview); }} />
          ) : null}
        </div>
      ) : null}
      <div hidden={!!selectedImage}>
          {loading && !data ? <p role="status">Loading report…</p> : null}
          {error ? (
            <p role="alert" className={styles.fieldError}>
              {reportErrorMessage(error, "Unable to load this report.")}{" "}
              <button type="button" className={styles.textButton} onClick={refresh}>Try again</button>
            </p>
          ) : null}
          {visibleReport ? (
            <div className={styles.detail}>
              <div className={styles.detailHeading}>
                <code className={styles.reportId}>{data.id}</code>
                <ReportStatus status={effectiveStatus} />
              </div>
              <div className={styles.productCard}>
                {data.product ? <FiBox aria-hidden="true" /> : <FiFileText aria-hidden="true" />}
                <strong>{data.product ? (
                  <Link to={`${inbox ? `/${inbox}` : ""}/products/${data.product.id}`}>{data.product.name ?? "Product report"}</Link>
                ) : "System report"}</strong>
              </div>
              <dl className={styles.metadata}>
                <div><dt>Recipient</dt><dd>{recipientLabel(data.receiver)}</dd></div>
                {inbox ? <div><dt>Reporter</dt><dd>@{data.reporter.username}</dd></div> : null}
                <div><dt>Created</dt><dd>{formatReportDate(data.createdAt)}</dd></div>
                <div><dt>Response deadline</dt><dd>{formatReportDate(data.expiresAt)}</dd></div>
              </dl>
              <section>
                <h3>Report</h3>
                <div className={styles.richContent} dangerouslySetInnerHTML={{ __html: sanitizeReportHtml(data.content) }} />
                <ReportImages images={data.images} label="Report image" onOpen={openImage} onError={imageFailed} />
              </section>
              {data.status === "ANSWERED" && data.response ? (
                <section className={styles.response}>
                  <h3>Response</h3>
                  <p className={styles.muted}>@{data.response.respondedBy.username} · {formatReportDate(data.response.respondedAt)}</p>
                  <div className={styles.richContent} dangerouslySetInnerHTML={{ __html: sanitizeReportHtml(data.response.content) }} />
                  <ReportImages images={data.response.images} label="Response image" onOpen={openImage} onError={imageFailed} />
                </section>
              ) : null}
              {REPORT_STATUS_MESSAGES[effectiveStatus] ? <p className={styles.guidelines}>{REPORT_STATUS_MESSAGES[effectiveStatus]}</p> : null}
              {actionError ? <p className={styles.fieldError} role="alert">{actionError}</p> : null}
              {inbox && data.permissions.canAnswer && !responseConfirmed ? (
                <ReportResponseForm id={id} refreshing={loading} detailUnavailable={hasTransientError}
                  onClose={close} onRefresh={refresh} onAnswered={responseSaved}
                  onChanged={onChanged} onDraftChange={draftChanged} onBusyChange={setResponding} />
              ) : null}
              {data.permissions.canCancel ? (
                <div className={styles.actions}>
                  <button type="button" className={`${styles.button} ${styles.danger}`} onClick={withdraw} disabled={withdrawing || loading}>
                    {withdrawing ? "Withdrawing…" : "Withdraw report"}
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
      </div>
      {notification}
    </ReportDialog>
  );
}
