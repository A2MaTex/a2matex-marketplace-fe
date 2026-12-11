import { toCommerceError } from "@/features/commerce/model/commerceError";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { EarningsContractError } from "./earningsContract";

const MESSAGES = {
  "Error.WithdrawalBelowMinimum": "The amount is below the minimum withdrawal.",
  "Error.WithdrawalInsufficientBalance": "Your balance is lower than this amount.",
  "Error.WithdrawalCooldownActive":
    "You recently requested a withdrawal. Please wait 24 hours before the next one.",
  "Error.WithdrawalProfileNotFound": "Activate your publisher account before withdrawing.",
  "Error.WithdrawalNotFound": "This withdrawal no longer exists.",
  "Error.WithdrawalNotPending": "Only pending withdrawals can be cancelled.",
  "Error.WithdrawalMinAmountUnavailable":
    "Withdrawals are temporarily unavailable. Please try again later.",
  "Error.WithdrawalIdempotencyKeyReused":
    "This request was already sent with different details. Close the dialog and try again.",
  "Error.WithdrawalIdempotencyKeyRequired": "The request could not be protected. Please try again.",
  "Error.PublisherNotActivated": "Activate your publisher account on your profile page first.",
};

/** Same shape as commerce errors: { code, status, message }. */
export const toEarningsError = (error, fallback) => {
  if (error instanceof EarningsContractError) {
    return { code: "INVALID_RESPONSE", status: null, message: "The server returned an unexpected response." };
  }
  const parsed = toCommerceError(error, fallback);
  const raw = error?.response?.data?.message;
  const code = typeof raw === "string" ? raw : typeof raw?.message === "string" ? raw.message : null;
  let message = MESSAGES[code] ?? parsed.message;
  const nextAllowedAt = error?.response?.data?.nextAllowedAt;
  if (code === "Error.WithdrawalCooldownActive" && nextAllowedAt) {
    message = `You can send one withdrawal request every 24 hours. Next request from ${formatCommerceDate(nextAllowedAt, { withTime: true })}.`;
  }
  return { ...parsed, code: code ?? parsed.code, message };
};
