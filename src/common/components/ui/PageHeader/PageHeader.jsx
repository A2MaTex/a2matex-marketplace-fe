import { Link } from "react-router-dom";
import { FiChevronRight } from "react-icons/fi";
import styles from "./PageHeader.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/** items: [{ label, to? }] — the last item is the current page. */
export function Breadcrumbs({ items, className }) {
  if (!items?.length) return null;
  return (
    <nav aria-label="Breadcrumb" className={cx(styles.breadcrumbs, className)}>
      <ol>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`}>
              {item.to && !last ? (
                <Link to={item.to}>{item.label}</Link>
              ) : (
                <span aria-current={last ? "page" : undefined}>{item.label}</span>
              )}
              {!last && <FiChevronRight aria-hidden="true" className={styles.separator} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Top of every page: breadcrumbs, title, description, primary actions. */
export function PageHeader({ title, description, breadcrumbs, actions, meta, className }) {
  return (
    <header className={cx(styles.header, className)}>
      <Breadcrumbs items={breadcrumbs} />
      <div className={styles.row}>
        <div className={styles.text}>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
          {meta && <div className={styles.meta}>{meta}</div>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </header>
  );
}
