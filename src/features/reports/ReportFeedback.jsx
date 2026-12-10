import { FiCheckCircle, FiX } from "react-icons/fi";
import { Link } from "react-router-dom";
import { REPORT_STATUSES } from "./reportPresentation";
import styles from "./Reports.module.css";

export function ReportStatus({ status }) {
  return <span className={styles.status} data-status={status}>{REPORT_STATUSES[status]}</span>;
}

export function ReportToast({ message, link, onClose }) {
  return (
    <div className={styles.toast} role="status">
      <FiCheckCircle aria-hidden="true" />
      <div><strong>{message}</strong>{link ? <Link to={link}>View report</Link> : null}</div>
      <button type="button" className={styles.iconButton} aria-label="Dismiss notification" onClick={onClose}>
        <FiX aria-hidden="true" />
      </button>
    </div>
  );
}
