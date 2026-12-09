import { toEarningsError } from "@/features/publisher/pages/earnings/model/earningsError";

const MESSAGES = {
  "Error.WithdrawalNotFound": "This withdrawal no longer exists.",
  "Error.WithdrawalNotPending": "Only pending requests can be approved. Refresh the list.",
  "Error.WithdrawalNotApproved": "Only approved requests can be marked as paid. Refresh the list.",
  "Error.WithdrawalCannotReject": "Paid, rejected or cancelled requests cannot be rejected.",
  "Error.WithdrawalRejectionReasonRequired": "Enter a reason for the publisher.",
  "Error.WithdrawalTransferRefRequired": "Enter the bank transfer reference.",
};

export const toAdminWithdrawalError = (error, fallback) => {
  const parsed = toEarningsError(error, fallback);
  return { ...parsed, message: MESSAGES[parsed.code] ?? parsed.message };
};
