import { cloneElement, isValidElement, useId } from "react";
import styles from "./Tooltip.module.css";

/**
 * Short hint on hover and keyboard focus. Not for essential information:
 * touch users may never see it. The child must be a focusable element.
 * @param {"top"|"bottom"} placement
 */
export function Tooltip({ content, placement = "top", children }) {
  const id = useId();
  if (!content || !isValidElement(children)) return children;
  return (
    <span className={styles.wrapper}>
      {cloneElement(children, { "aria-describedby": id })}
      <span id={id} role="tooltip" className={`${styles.tooltip} ${styles[placement]}`}>
        {content}
      </span>
    </span>
  );
}
