import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiInfo,
  FiX,
  FiXCircle,
} from "react-icons/fi";
import styles from "./Toast.module.css";

const ToastContext = createContext(null);

const ICONS = {
  info: <FiInfo />,
  success: <FiCheckCircle />,
  warning: <FiAlertTriangle />,
  danger: <FiXCircle />,
};

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback(
    (id) => setToasts((current) => current.filter((toast) => toast.id !== id)),
    [],
  );

  const show = useCallback(
    ({ tone = "info", title, message, duration = 5000 }) => {
      const id = nextId++;
      setToasts((current) => [...current.slice(-3), { id, tone, title, message }]);
      if (duration > 0) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({
      show,
      dismiss,
      success: (title, message) => show({ tone: "success", title, message }),
      error: (title, message) => show({ tone: "danger", title, message }),
      info: (title, message) => show({ tone: "info", title, message }),
      warning: (title, message) => show({ tone: "warning", title, message }),
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className={styles.region} aria-live="polite" aria-relevant="additions">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`${styles.toast} ${styles[toast.tone]}`}
              role={toast.tone === "danger" ? "alert" : "status"}
            >
              <span className={styles.icon} aria-hidden="true">
                {ICONS[toast.tone]}
              </span>
              <div className={styles.content}>
                {toast.title && <p className={styles.title}>{toast.title}</p>}
                {toast.message && (
                  <p className={styles.message}>{toast.message}</p>
                )}
              </div>
              <button
                type="button"
                className={styles.close}
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
              >
                <FiX aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

/** const toast = useToast(); toast.success("Saved", "Your product was updated."); */
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
