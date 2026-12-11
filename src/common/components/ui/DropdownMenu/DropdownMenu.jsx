import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./DropdownMenu.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/**
 * Menu button (WAI-ARIA menu pattern).
 * items: [{ label, icon?, to?, onSelect?, danger?, disabled? } | { divider: true } | { heading }]
 * renderTrigger({ open, ...props }) must spread props onto a <button>.
 * @param {"start"|"end"} align
 */
export function DropdownMenu({ items, renderTrigger, align = "end", label, className }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    menuRef.current?.querySelector('[role="menuitem"]:not([aria-disabled="true"])')?.focus();
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const onMenuKeyDown = (event) => {
    const entries = [
      ...menuRef.current.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])'),
    ];
    const index = entries.indexOf(document.activeElement);
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      entries[(index + 1) % entries.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      entries[(index - 1 + entries.length) % entries.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      entries[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      entries[entries.length - 1]?.focus();
    } else if (event.key === "Tab") {
      close(false);
    }
  };

  return (
    <div ref={rootRef} className={cx(styles.root, className)}>
      {renderTrigger({
        open,
        ref: triggerRef,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": open ? menuId : undefined,
        onClick: () => setOpen((value) => !value),
        onKeyDown: (event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        },
      })}
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          className={cx(styles.menu, styles[align])}
          onKeyDown={onMenuKeyDown}
        >
          {items.map((item, index) => {
            if (item.divider) {
              return <div key={`divider-${index}`} role="separator" className={styles.divider} />;
            }
            if (item.heading) {
              return (
                <div key={`heading-${index}`} className={styles.heading} role="presentation">
                  {item.heading}
                </div>
              );
            }
            const content = (
              <>
                {item.icon && (
                  <span className={styles.icon} aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
              </>
            );
            const itemClass = cx(styles.item, item.danger && styles.danger);
            if (item.to && !item.disabled) {
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  role="menuitem"
                  tabIndex={-1}
                  className={itemClass}
                  onClick={() => close(false)}
                >
                  {content}
                </Link>
              );
            }
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={item.disabled || undefined}
                className={itemClass}
                onClick={() => {
                  if (item.disabled) return;
                  close();
                  item.onSelect?.();
                }}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
