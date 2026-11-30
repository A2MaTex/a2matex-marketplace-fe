import styles from "./Card.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/**
 * Surface container. Give `title` (and optionally `description`, `actions`)
 * to render a header row.
 * @param {"none"|"sm"|"md"|"lg"} padding
 */
export function Card({
  as: Tag = "section",
  title,
  description,
  actions,
  padding = "md",
  interactive = false,
  className,
  children,
  ...rest
}) {
  const hasHeader = title || actions;
  return (
    <Tag
      className={cx(
        styles.card,
        styles[`pad-${padding}`],
        interactive && styles.interactive,
        className,
      )}
      {...rest}
    >
      {hasHeader && (
        <header className={styles.header}>
          <div className={styles.heading}>
            {title && <h2 className={styles.title}>{title}</h2>}
            {description && (
              <p className={styles.description}>{description}</p>
            )}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}
