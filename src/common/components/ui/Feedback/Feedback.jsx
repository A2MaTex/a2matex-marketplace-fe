import { FiAlertTriangle, FiInbox } from "react-icons/fi";
import { Button } from "../Button/Button";
import styles from "./Feedback.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/** Loading placeholder that keeps the final layout size (no layout shift). */
export function Skeleton({ width = "100%", height = 16, radius, className }) {
  return (
    <span
      className={cx(styles.skeleton, className)}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

/** Shown when a list or page has no data. Always offer the next action when there is one. */
export function EmptyState({
  icon = <FiInbox />,
  title,
  description,
  action,
  compact = false,
  className,
}) {
  return (
    <div className={cx(styles.state, compact && styles.compact, className)}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {title && <p className={styles.title}>{title}</p>}
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}

/** Shown when loading failed. */
export function ErrorState({
  title = "Something went wrong",
  message = "We couldn't load this content. Please try again.",
  onRetry,
  compact = false,
  className,
}) {
  return (
    <div
      className={cx(styles.state, styles.error, compact && styles.compact, className)}
      role="alert"
    >
      <span className={styles.icon} aria-hidden="true">
        <FiAlertTriangle />
      </span>
      <p className={styles.title}>{title}</p>
      {message && <p className={styles.description}>{message}</p>}
      {onRetry && (
        <div className={styles.action}>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

/** Inline message banner. @param {"info"|"success"|"warning"|"danger"} tone */
export function Alert({ tone = "info", title, children, action, className }) {
  return (
    <div
      className={cx(styles.alert, styles[`alert-${tone}`], className)}
      role={tone === "danger" ? "alert" : "status"}
    >
      <div className={styles.alertBody}>
        {title && <p className={styles.alertTitle}>{title}</p>}
        {children && <div className={styles.alertText}>{children}</div>}
      </div>
      {action && <div className={styles.alertAction}>{action}</div>}
    </div>
  );
}
