import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import styles from "./Pagination.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/** Pages to show, with "…" gaps: 1 … 4 5 6 … 20 */
const pageWindow = (page, pageCount) => {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= pageCount)
    .sort((a, b) => a - b);
  return sorted.flatMap((p, i) =>
    i > 0 && p - sorted[i - 1] > 1 ? ["gap-" + p, p] : [p],
  );
};

/** 1-based pagination. Optional `total` + `pageSize` show "21–40 of 132". */
export function Pagination({
  page,
  pageCount,
  onChange,
  total,
  pageSize,
  className,
}) {
  if (!pageCount || pageCount < 1) return null;

  const from = total != null && pageSize ? (page - 1) * pageSize + 1 : null;
  const to = from != null ? Math.min(page * pageSize, total) : null;

  return (
    <nav className={cx(styles.pagination, className)} aria-label="Pagination">
      {from != null && (
        <p className={styles.summary}>
          {total === 0 ? "No results" : `${from}–${to} of ${total}`}
        </p>
      )}
      <div className={styles.pages}>
        <button
          type="button"
          className={styles.pageButton}
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <FiChevronLeft aria-hidden="true" />
        </button>
        {pageWindow(page, pageCount).map((item) =>
          typeof item === "string" ? (
            <span key={item} className={styles.gap} aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={cx(styles.pageButton, item === page && styles.current)}
              onClick={() => onChange(item)}
              aria-current={item === page ? "page" : undefined}
              aria-label={`Page ${item}`}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className={styles.pageButton}
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
        >
          <FiChevronRight aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
