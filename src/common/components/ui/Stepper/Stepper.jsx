import { FiCheck } from "react-icons/fi";
import styles from "./Stepper.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/**
 * Progress through a fixed flow, e.g. Project → Product → Submission → Release.
 * steps: [{ id, label, description?, to? }]; `current` is the active step id.
 * Steps before `current` are complete.
 */
export function Stepper({ steps, current, label = "Progress", className }) {
  const currentIndex = steps.findIndex((step) => step.id === current);
  return (
    <ol className={cx(styles.stepper, className)} aria-label={label}>
      {steps.map((step, index) => {
        const state =
          index < currentIndex ? "complete" : index === currentIndex ? "current" : "upcoming";
        return (
          <li
            key={step.id}
            className={cx(styles.step, styles[state])}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className={styles.marker} aria-hidden="true">
              {state === "complete" ? <FiCheck /> : index + 1}
            </span>
            <span className={styles.text}>
              <span className={styles.label}>
                {step.label}
                <span className="visually-hidden">
                  {state === "complete" ? " (done)" : state === "current" ? " (current)" : ""}
                </span>
              </span>
              {step.description && (
                <span className={styles.description}>{step.description}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
