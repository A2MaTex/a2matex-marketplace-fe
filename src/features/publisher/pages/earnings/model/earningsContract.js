const DECIMAL = /^\d+$/;

export class EarningsContractError extends Error {
  constructor(message) {
    super(message);
    this.name = "EarningsContractError";
  }
}

const amount = (value, label) => {
  if (!DECIMAL.test(String(value))) {
    throw new EarningsContractError(`${label} must be a decimal string.`);
  }
  return String(value);
};

const page = (data, parseItem, label) => {
  if (!data || !Array.isArray(data.items)) {
    throw new EarningsContractError(`The ${label} response is invalid.`);
  }
  return {
    items: data.items.map(parseItem),
    totalItems: Number(data.totalItems) || 0,
    page: Number(data.page) || 1,
    pageSize: Number(data.pageSize) || data.items.length,
    totalPages: Number(data.totalPages) || 0,
  };
};

/** GET /publisher-earnings/summary */
export const parseEarningsSummary = (payload) => {
  const data = payload?.data;
  if (!data) throw new EarningsContractError("The earnings summary is invalid.");
  return {
    orderCount: Number(data.orderCount) || 0,
    grossAmount: amount(data.grossAmount, "grossAmount"),
    commissionAmount: amount(data.commissionAmount, "commissionAmount"),
    netAmount: amount(data.netAmount, "netAmount"),
  };
};

/** GET /publisher-earnings — one paid sale each. */
export const parseEarningsPage = (payload) =>
  page(
    payload?.data,
    (item, index) => ({
      orderId: item.orderId,
      productId: item.productId,
      productName: item.productName ?? null,
      totalAmount: amount(item.totalAmount, `items[${index}].totalAmount`),
      commissionAmount: amount(item.commissionAmount, `items[${index}].commissionAmount`),
      publisherAmount: amount(item.publisherAmount, `items[${index}].publisherAmount`),
      commissionRateBps: Number(item.commissionRateBps) || 0,
      paidAt: item.paidAt,
    }),
    "earnings",
  );

const parseWithdrawal = (item, index = 0) => ({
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
});

/** GET /withdrawals/me */
export const parseWithdrawalPage = (payload) =>
  page(payload?.data, parseWithdrawal, "withdrawals");

/**
 * POST /withdrawals and POST /withdrawals/:id/cancel.
 * Withdrawals move the sales wallet only, so the API answers `earningBalanceAfter`.
 */
export const parseWithdrawalMutation = (payload) => {
  const data = payload?.data;
  if (!data) throw new EarningsContractError("The withdrawal response is invalid.");
  return {
    ...parseWithdrawal(data),
    earningBalanceAfter: amount(data.earningBalanceAfter, "earningBalanceAfter"),
  };
};

/** "1234" → "**** 1234": bank account numbers are only shown masked in lists. */
export const maskAccountNumber = (value) => {
  const text = String(value ?? "");
  return text.length <= 4 ? text : `•••• ${text.slice(-4)}`;
};

/** 1500 basis points → "15%" */
export const formatRate = (bps) => `${(bps / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;
