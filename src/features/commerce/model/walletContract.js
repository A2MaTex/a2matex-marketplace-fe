const DECIMAL = /^\d+$/;
const TYPES = new Set([
  "TOPUP",
  "PURCHASE",
  "EARNING",
  "COMMISSION",
  "ADMIN_GRANT",
  "ISSUED_CREDIT",
  "WITHDRAWAL",
  "WITHDRAWAL_REVERSAL",
]);

export class WalletContractError extends Error {
  constructor(message) {
    super(message);
    this.name = "WalletContractError";
  }
}

const parseTransaction = (item, index) => {
  if (!item || typeof item !== "object") {
    throw new WalletContractError(`items[${index}] must be an object.`);
  }
  if (!TYPES.has(item.type)) throw new WalletContractError(`items[${index}].type is not supported.`);
  if (item.direction !== "CREDIT" && item.direction !== "DEBIT") {
    throw new WalletContractError(`items[${index}].direction is invalid.`);
  }
  if (!DECIMAL.test(item.amount) || !DECIMAL.test(item.balanceAfter)) {
    throw new WalletContractError(`items[${index}] amounts must be decimal strings.`);
  }
  return {
    id: item.id,
    type: item.type,
    direction: item.direction,
    amount: item.amount,
    balanceAfter: item.balanceAfter,
    orderId: item.orderId ?? null,
    topUpTransactionId: item.topUpTransactionId ?? null,
    note: item.note ?? null,
    createdAt: item.createdAt,
  };
};

/** Parses GET /wallet-transactions → { items, totalItems, page, pageSize, totalPages }. */
export const parseWalletPageEnvelope = (payload) => {
  const data = payload?.data;
  if (!data || !Array.isArray(data.items)) {
    throw new WalletContractError("The wallet response is invalid.");
  }
  return {
    items: data.items.map(parseTransaction),
    totalItems: Number(data.totalItems) || 0,
    page: Number(data.page) || 1,
    pageSize: Number(data.pageSize) || data.items.length,
    totalPages: Number(data.totalPages) || 0,
  };
};

export const WALLET_TYPE_LABELS = {
  TOPUP: "Top-up",
  PURCHASE: "Purchase",
  EARNING: "Sale earning",
  COMMISSION: "Platform fee",
  ADMIN_GRANT: "Credit from admin",
  ISSUED_CREDIT: "Issued credit",
  WITHDRAWAL: "Withdrawal",
  WITHDRAWAL_REVERSAL: "Withdrawal returned",
};
