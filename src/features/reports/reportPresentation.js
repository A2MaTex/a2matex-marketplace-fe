import DOMPurify from "dompurify";

export const REPORT_EDITOR_TOOLBAR = [
  ["font", ["bold", "italic", "underline", "clear"]],
  ["para", ["ul", "ol"]],
  ["insert", ["link"]],
  ["history", ["undo", "redo"]],
];

export const REPORT_STATUSES = {
  PENDING: "Pending",
  ANSWERED: "Answered",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};
export const REPORT_STATUS_MESSAGES = {
  PENDING: "Awaiting response.",
  REJECTED: "This report was automatically rejected because the recipient did not respond within 5 days. You may submit a new report if the issue persists.",
  CANCELLED: "This report has been withdrawn by the reporter.",
};

const messages = {
  ENTITLEMENT_REQUIRED: "You must have purchased this product to report it.",
  CANNOT_REPORT_OWN_PRODUCT: "You cannot send a report to yourself as the Publisher.",
  RECEIVER_UNAVAILABLE: "The Publisher is currently unavailable.",
  PENDING_PRODUCT_REPORT_EXISTS: "You already have a pending report for this product.",
  INVALID_REPORT_CONTENT: "Enter between 1 and 10,000 visible characters.",
  INVALID_REPORT_IMAGES: "Check that each attachment is a valid, uploaded report image.",
  IDEMPOTENCY_KEY_CONFLICT: "This submission key belongs to a different request. Check My reports before submitting again.",
  REPORT_ALREADY_RESOLVED: "This report has already been resolved.",
  REPORT_EXPIRED: "The report deadline has passed.",
  REPORT_NOT_FOUND: "This report is unavailable.",
  PRODUCT_NOT_FOUND: "This product is unavailable.",
  FORBIDDEN: "You do not have access to this action.",
};

export function formatReportDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function reportDeadline(expiresAt, now) {
  const remaining = Date.parse(expiresAt) - now;
  if (!Number.isFinite(remaining)) return null;
  if (remaining <= 0) return { label: "Deadline passed", urgent: true };
  const minutes = Math.floor(remaining / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const label = days > 0 ? `${days}d ${hours}h left`
    : hours > 0 ? `${hours}h ${minutes % 60}m left`
      : minutes > 0 ? `${minutes}m left` : "Less than 1m left";
  return { label, urgent: remaining < 24 * 60 * 60 * 1000 };
}

export function reportErrorInfo(error) {
  const status = error?.response?.status;
  return { code: error?.response?.data?.code, status, ambiguous: !status || status >= 500 };
}

export function reportMessage(code, eligibility) {
  if (code === "REPORT_DAILY_LIMIT_REACHED") {
    const reset = eligibility?.dailyLimitResetsAt;
    return reset
      ? `Daily report limit reached. Your quota resets ${formatReportDate(reset)}.`
      : "Daily report limit reached.";
  }
  return Object.hasOwn(messages, code) ? messages[code] : null;
}

export function reportErrorMessage(error, fallback) {
  const { code, status } = reportErrorInfo(error);
  return reportMessage(code) ?? (
    status === 403 ? messages.FORBIDDEN :
    status === 404 ? messages.REPORT_NOT_FOUND :
    status === 401 ? "Sign in again to continue." : fallback
  );
}

export function sanitizeReportHtml(value) {
  return DOMPurify.sanitize(value ?? "", {
    ALLOWED_TAGS: ["a", "b", "blockquote", "br", "code", "em", "h1", "h2", "h3", "i", "li", "ol", "p", "pre", "s", "strong", "u", "ul"],
    ALLOWED_ATTR: ["href"],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:https?:\/\/|mailto:)/i,
  });
}

export function visibleReportLength(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const text = doc.body.textContent.replace(/[\p{Default_Ignorable_Code_Point}\p{Cc}]/gu, "").trim();
  return Array.from(text).length;
}

export const reportLink = (id) => `/reports?reportId=${encodeURIComponent(id)}`;
export const recipientLabel = (receiver) =>
  receiver.type === "ADMIN" ? "Admin" : receiver.username ? `@${receiver.username}` : "Publisher";
