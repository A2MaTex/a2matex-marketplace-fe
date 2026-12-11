import { EarningsContractError } from "@/features/publisher/pages/earnings/model/earningsContract";

const DECIMAL = /^\d+$/;

const amount = (value, label) => {
  if (!DECIMAL.test(String(value))) {
    throw new EarningsContractError(`${label} must be a decimal string.`);
  }
  return String(value);
};

export const parseAdminWithdrawal = (item, index = 0) => {
  if (!item?.id) throw new EarningsContractError(`items[${index}] is invalid.`);
  return {
    id: item.id,
    amount: amount(item.amount, `items[${index}].amount`),
    status: item.status,
    bankAccountNumber: item.bankAccountNumber,
    bankName: item.bankName,
    bankAccountHolder: item.bankAccountHolder,
    bankTransferRef: item.bankTransferRef ?? null,
    rejectionReason: item.rejectionReason ?? null,
    createdAt: item.createdAt,
    processedAt: item.processedAt ?? null,
    publisher: {
      userId: item.publisher?.userId ?? null,
      fullName: item.publisher?.fullName || "Unknown publisher",
      email: item.publisher?.email ?? null,
    },
  };
};

/** GET /admin/withdrawals */
export const parseAdminWithdrawalPage = (payload) => {
  const data = payload?.data;
  if (!data || !Array.isArray(data.items)) {
    throw new EarningsContractError("The withdrawal list is invalid.");
  }
  return {
    items: data.items.map(parseAdminWithdrawal),
    totalItems: Number(data.totalItems) || 0,
    page: Number(data.page) || 1,
    pageSize: Number(data.pageSize) || data.items.length,
    totalPages: Number(data.totalPages) || 0,
  };
};

/** The next steps an admin can take on a request. */
export const withdrawalActions = (status) => ({
  approve: status === "PENDING",
  markPaid: status === "APPROVED",
  // Money has not left the platform yet, so an approval can still be withdrawn.
  reject: status === "PENDING" || status === "APPROVED",
});
