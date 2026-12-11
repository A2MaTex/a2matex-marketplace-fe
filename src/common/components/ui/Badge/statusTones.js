/**
 * One status vocabulary for products, projects, submissions, releases,
 * entitlements, orders, withdrawals and users.
 */
const STATUS_TONES = {
  // In progress / waiting
  DRAFT: "neutral",
  QUEUED: "info",
  PENDING: "info",
  PENDING_SCAN: "info",
  SCANNING: "info",
  RUNNING: "info",
  BUILDING: "info",
  PROCESSING: "info",
  READY_FOR_REVIEW: "warning",
  IN_REVIEW: "warning",
  UNDER_REVIEW: "warning",
  CHANGES_REQUESTED: "warning",
  SUBMITTED: "warning",
  // Good
  ACTIVE: "success",
  APPROVED: "success",
  PASSED: "success",
  PUBLISHED: "success",
  COMPLETED: "success",
  SUCCEEDED: "success",
  PAID: "success",
  READY: "success",
  ENABLED: "success",
  // Ended / inactive
  ARCHIVED: "neutral",
  DISABLED: "neutral",
  EXPIRED: "neutral",
  CANCELLED: "neutral",
  CANCELED: "neutral",
  INACTIVE: "neutral",
  // Bad
  REJECTED: "danger",
  FAILED: "danger",
  FAILED_VALIDATION: "danger",
  BUILD_FAILED: "danger",
  ERROR: "danger",
  REVOKED: "danger",
  SUSPENDED: "danger",
  BANNED: "danger",
  BLOCKED: "danger",
  LOCKED: "danger",
};

/** "READY_FOR_REVIEW" → "Ready for review" */
export const statusLabel = (status) =>
  String(status)
    .toLowerCase()
    .split("_")
    .map((word, index) =>
      index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word,
    )
    .join(" ");

export const statusTone = (status) =>
  STATUS_TONES[String(status ?? "").toUpperCase()] ?? "neutral";

