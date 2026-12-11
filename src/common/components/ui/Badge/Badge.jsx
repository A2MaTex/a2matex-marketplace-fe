import { statusLabel, statusTone } from "./statusTones";
import styles from "./Badge.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/** @param {"neutral"|"primary"|"success"|"warning"|"danger"|"info"} tone */
export function Badge({ tone = "neutral", dot = false, className, children }) {
  return (
    <span className={cx(styles.badge, styles[tone], className)}>
      {dot && <span className={styles.dot} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** Renders an API status such as "READY_FOR_REVIEW" as "Ready for review". */
export function StatusBadge({ status, label, className }) {
  if (!status) return null;
  return (
    <Badge tone={statusTone(status)} dot className={className}>
      {label ?? statusLabel(status)}
    </Badge>
  );
}
