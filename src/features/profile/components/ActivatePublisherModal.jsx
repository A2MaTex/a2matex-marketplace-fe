import { useEffect, useMemo, useState } from "react";
import DOMPurify from "dompurify";
import { BsRocketTakeoff, BsXLg, BsCheckLg, BsFileText } from "react-icons/bs";
import { FiRefreshCw, FiAlertTriangle } from "react-icons/fi";
import { termApi } from "@/features/term/termApi";
import { profileApi } from "../api/profileApi";
import styles from "./ActivatePublisherModal.module.css";
import TERM_TYPE from "@/constants/term";
import { translateError } from "@lib/errorMessageHandler";

// DEF-014
const toMessage = (data, fallback) => {
  const message = data?.message;
  if (Array.isArray(message)) {
    const missing = message
      .filter((item) => item.message === "Error.PublisherProfileIncomplete")
      .map((item) => String(item.path).split(".").pop());
    if (missing.length)
      return `Please complete your profile: ${missing.join(", ")}.`; // MSG15
    return message.map((item) => translateError(item.message)).join(" ");
  }
  return message ? translateError(message) : fallback;
};

/**
 * Props:
 *  onSuccess() — called after activation succeeds
 *  onClose()   — called to close the modal
 */
const ActivatePublisherModal = ({ onSuccess, onClose }) => {
  const [term, setTerm] = useState(null);
  const [loadingTerm, setLoadingTerm] = useState(true);
  const [termError, setTermError] = useState("");

  const [accepted, setAccepted] = useState(false);
  const [activating, setActivating] = useState(false);
  const [activateError, setActivateError] = useState("");

  /* fetch current term on mount */
  useEffect(() => {
    const fetchTerm = async () => {
      try {
        setLoadingTerm(true);
        const res = await termApi.getCurrentTerms(TERM_TYPE.PUBLISHER_TERMS);
        setTerm(res.data?.data ?? res.data);
      } catch (err) {
        // DEF-014
        const msg =
          err?.response?.status === 404
            ? "Publisher registration is temporarily unavailable." // MSG16
            : toMessage(err?.response?.data, "Could not load the terms. Please try again.");
        setTermError(msg);
      } finally {
        setLoadingTerm(false);
      }
    };
    fetchTerm();
  }, []);

  const handleActivate = async () => {
    if (!accepted || !term?.id) return;
    setActivating(true);
    setActivateError("");
    try {
      await profileApi.activatePublisherAccount(term.id);
      onSuccess();
    } catch (err) {
      // DEF-014
      setActivateError(
        toMessage(err?.response?.data, "Activation failed. Please try again."),
      );
    } finally {
      setActivating(false);
    }
  };

  // Terms are admin-authored HTML; sanitize before rendering.
  const safeTermHtml = useMemo(
    () =>
      DOMPurify.sanitize(term?.content ?? "", {
        FORBID_TAGS: ["form", "iframe", "object", "embed", "style", "script"],
        FORBID_ATTR: ["style"],
      }),
    [term?.content],
  );

  const formattedDate = term?.publishedAt
    ? new Date(term.publishedAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div
      className={styles.overlay}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pub-modal-title"
      >
        {/* ── Header ── */}
        <div className={styles.header}>
          <span className={styles.headerTitle} id="pub-modal-title">
            <BsRocketTakeoff aria-hidden="true" /> Activate publisher account
          </span>
          <button
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close"
            disabled={activating}
          >
            <BsXLg size={13} />
          </button>
        </div>

        {/* ── Body ── */}
        <div className={styles.body}>
          {loadingTerm ? (
            <div className={styles.loadingState}>
              <FiRefreshCw size={22} className={styles.spinIcon} />
              <span>Loading terms…</span>
            </div>
          ) : termError ? (
            <div className={styles.errorState}>
              <FiAlertTriangle size={18} />
              <span>{termError}</span>
            </div>
          ) : (
            <>
              {/* Term meta */}
              <div className={styles.termMeta}>
                <BsFileText size={13} />
                <span className={styles.termTitle}>{term.title}</span>
                {term.version && (
                  <span className={styles.termVersion}>{term.version}</span>
                )}
                {formattedDate && (
                  <span className={styles.termDate}>
                    Published {formattedDate}
                  </span>
                )}
              </div>

              <div
                className={styles.termContent}
                dangerouslySetInnerHTML={{ __html: safeTermHtml }}
              />
              {/* Checkbox */}
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  disabled={activating}
                />
                <span className={styles.checkboxText}>
                  I have read and agree to the Publisher Terms
                </span>
              </label>

              {/* Activate error */}
              {activateError && (
                <p className={styles.errorMsg}>
                  <FiAlertTriangle size={12} /> {activateError}
                </p>
              )}
            </>
          )}
        </div>

        {/* ── Footer ── */}
        <div className={styles.footer}>
          <button
            className={styles.btnGhost}
            onClick={onClose}
            disabled={activating}
          >
            Cancel
          </button>
          <button
            className={styles.btnPrimary}
            onClick={handleActivate}
            disabled={!accepted || activating || loadingTerm || !!termError}
          >
            {activating ? (
              <>
                <FiRefreshCw size={13} className={styles.spinIcon} />{" "}
                Activating…
              </>
            ) : (
              <>
                <BsCheckLg aria-hidden="true" /> Accept and activate
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActivatePublisherModal;
