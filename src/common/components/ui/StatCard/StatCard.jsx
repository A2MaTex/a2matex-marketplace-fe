import { Skeleton } from "../Feedback/Feedback";
import styles from "./StatCard.module.css";

/** Single metric tile: label, value, optional hint and icon. */
export function StatCard({ label, value, hint, icon, loading = false }) {
  return (
    <div className={styles.card}>
      <div className={styles.top}>
        <p className={styles.label}>{label}</p>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton width="60%" height={28} />
      ) : (
        <p className={styles.value}>{value}</p>
      )}
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
