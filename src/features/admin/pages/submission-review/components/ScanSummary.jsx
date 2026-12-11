import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiList } from "react-icons/fi";
import styles from "../page/SubmissionReview.module.css";

export default function ScanSummary({ summary, compact = false }) {
  if (!summary) return <span className={styles.none}>No scan result</span>;
  return (
    <span className={`${styles.summary} ${compact ? styles.summaryCompact : ""}`}>
      <span title="Rules checked">
        <FiList aria-hidden="true" />
        {summary.totalRules}
        {compact ? null : <span> rules</span>}
      </span>
      <span className={styles.passed} title="Passed">
        <FiCheckCircle aria-hidden="true" />
        {summary.passed}
        {compact ? null : <span> passed</span>}
      </span>
      <span className={styles.warning} title="Warnings">
        <FiAlertTriangle aria-hidden="true" />
        {summary.warnings}
        {compact ? null : <span> warnings</span>}
      </span>
      <span className={styles.error} title="Errors">
        <FiAlertCircle aria-hidden="true" />
        {summary.errors}
        {compact ? null : <span> errors</span>}
      </span>
      {summary.truncated ? <strong title="The scanner cut its list of findings short">Truncated</strong> : null}
    </span>
  );
}
