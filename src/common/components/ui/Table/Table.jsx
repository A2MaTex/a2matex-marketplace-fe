import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { Skeleton, EmptyState, ErrorState } from "../Feedback/Feedback";
import styles from "./Table.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/**
 * Data table with built-in loading, empty and error rows.
 *
 * columns: [{ key, header, render?(row), align?: "left"|"right"|"center",
 *             width?, sortable?, mono? }]
 * sort: { key, direction: "asc"|"desc" } (controlled; call onSortChange)
 * onRowClick(row): makes rows keyboard-activatable links.
 */
export function Table({
  columns,
  rows = [],
  rowKey = "id",
  caption,
  loading = false,
  error,
  onRetry,
  empty,
  sort,
  onSortChange,
  onRowClick,
  skeletonRows = 5,
  className,
}) {
  const getKey = (row, index) =>
    typeof rowKey === "function" ? rowKey(row, index) : (row[rowKey] ?? index);

  const toggleSort = (column) => {
    if (!column.sortable || !onSortChange) return;
    const direction =
      sort?.key === column.key && sort.direction === "asc" ? "desc" : "asc";
    onSortChange({ key: column.key, direction });
  };

  const renderBody = () => {
    if (loading) {
      return Array.from({ length: skeletonRows }, (_, rowIndex) => (
        <tr key={`skeleton-${rowIndex}`}>
          {columns.map((column) => (
            <td key={column.key} className={styles.cell}>
              <Skeleton height={14} />
            </td>
          ))}
        </tr>
      ));
    }

    if (error) {
      return (
        <tr>
          <td colSpan={columns.length} className={styles.stateCell}>
            <ErrorState
              message={typeof error === "string" ? error : undefined}
              onRetry={onRetry}
              compact
            />
          </td>
        </tr>
      );
    }

    if (!rows.length) {
      return (
        <tr>
          <td colSpan={columns.length} className={styles.stateCell}>
            {empty ?? <EmptyState title="No data yet" compact />}
          </td>
        </tr>
      );
    }

    return rows.map((row, index) => (
      <tr
        key={getKey(row, index)}
        className={cx(onRowClick && styles.clickable)}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        onKeyDown={
          onRowClick
            ? (event) => {
                if (event.key === "Enter") onRowClick(row);
              }
            : undefined
        }
        tabIndex={onRowClick ? 0 : undefined}
      >
        {columns.map((column) => (
          <td
            key={column.key}
            className={cx(
              styles.cell,
              styles[column.align ?? "left"],
              column.mono && styles.mono,
            )}
          >
            {column.render ? column.render(row, index) : row[column.key]}
          </td>
        ))}
      </tr>
    ));
  };

  return (
    <div className={cx(styles.wrapper, className)}>
      <table className={styles.table} aria-busy={loading || undefined}>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort?.key === column.key;
              const ariaSort = active
                ? sort.direction === "asc"
                  ? "ascending"
                  : "descending"
                : undefined;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={column.sortable ? (ariaSort ?? "none") : undefined}
                  className={cx(styles.headCell, styles[column.align ?? "left"])}
                  style={column.width ? { width: column.width } : undefined}
                >
                  {column.sortable && onSortChange ? (
                    <button
                      type="button"
                      className={styles.sortButton}
                      onClick={() => toggleSort(column)}
                    >
                      {column.header}
                      <span className={styles.sortIcon} aria-hidden="true">
                        {active && sort.direction === "desc" ? (
                          <FiChevronDown />
                        ) : (
                          <FiChevronUp />
                        )}
                      </span>
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{renderBody()}</tbody>
      </table>
    </div>
  );
}
