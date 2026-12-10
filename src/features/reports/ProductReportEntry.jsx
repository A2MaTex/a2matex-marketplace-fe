import { useState } from "react";
import { Link } from "react-router-dom";
import { FiFlag, FiRefreshCw } from "react-icons/fi";
import ReportComposer from "./ReportComposer";
import { ReportToast } from "./ReportFeedback";
import { reportErrorMessage, reportLink, reportMessage } from "./reportPresentation";
import { useReportEligibility } from "./useReportResource";
import styles from "./Reports.module.css";

export default function ProductReportEntry({ product, purchaseRevision }) {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState(null);
  const eligibility = useReportEligibility(product.id, true, purchaseRevision);
  const data = eligibility.data;
  const allowed = data?.receivers.ADMIN.allowed || data?.receivers.PUBLISHER.allowed;
  const reason = reportMessage(data?.receivers.ADMIN.reason, data);

  return (
    <div className={styles.productEntry}>
      {eligibility.error ? (
        <button
          type="button" className={styles.button} onClick={eligibility.refresh}
          title={reportErrorMessage(eligibility.error, "Could not check report eligibility.")}
        >
          <FiRefreshCw aria-hidden="true" /> Check report eligibility
        </button>
      ) : !eligibility.loading && data?.hasEntitlement ? (
        <>
          <span className={styles.reportTrigger} title={!allowed ? reason : undefined} tabIndex={allowed ? undefined : 0} aria-label={!allowed ? reason : undefined}>
            <button type="button" className={styles.button} disabled={!allowed} onClick={() => setOpen(true)}>
              <FiFlag aria-hidden="true" /> Report
            </button>
            {!allowed && reason ? <span className={styles.tooltip}>{reason}</span> : null}
          </span>
          {data.pendingReportId ? <Link className={styles.pendingLink} to={reportLink(data.pendingReportId)}>View pending report</Link> : null}
        </>
      ) : null}
      {open ? (
        <ReportComposer product={product} eligibility={eligibility} onCancel={() => setOpen(false)}
          onCreated={(report) => { setOpen(false); setCreated(report); eligibility.refresh(); }} />
      ) : null}
      {created ? <ReportToast message="Report submitted" link={reportLink(created.id)} onClose={() => setCreated(null)} /> : null}
    </div>
  );
}
