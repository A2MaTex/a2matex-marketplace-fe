import { useId, useRef } from "react";
import styles from "./Tabs.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/**
 * Controlled tab list (WAI-ARIA tabs pattern, arrow keys move between tabs).
 * items: [{ id, label, count?, disabled? }]
 * Render the active panel yourself inside <TabPanel tabsId={...} id={value}>.
 */
export function Tabs({ items, value, onChange, label, id, className }) {
  const autoId = useId();
  const baseId = id ?? autoId;
  const listRef = useRef(null);

  const enabled = items.filter((item) => !item.disabled);

  const onKeyDown = (event) => {
    const index = enabled.findIndex((item) => item.id === value);
    let next = null;
    if (event.key === "ArrowRight") next = enabled[(index + 1) % enabled.length];
    if (event.key === "ArrowLeft")
      next = enabled[(index - 1 + enabled.length) % enabled.length];
    if (event.key === "Home") next = enabled[0];
    if (event.key === "End") next = enabled[enabled.length - 1];
    if (!next) return;
    event.preventDefault();
    onChange(next.id);
    listRef.current
      ?.querySelector(`[data-tab-id="${CSS.escape(String(next.id))}"]`)
      ?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={cx(styles.list, className)}
      onKeyDown={onKeyDown}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-controls={`${baseId}-panel-${item.id}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            disabled={item.disabled}
            data-tab-id={item.id}
            className={cx(styles.tab, selected && styles.selected)}
            onClick={() => onChange(item.id)}
          >
            {item.label}
            {item.count != null && (
              <span className={styles.count}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ tabsId, id, className, children }) {
  return (
    <div
      role="tabpanel"
      id={`${tabsId}-panel-${id}`}
      aria-labelledby={`${tabsId}-tab-${id}`}
      tabIndex={0}
      className={cx(styles.panel, className)}
    >
      {children}
    </div>
  );
}
