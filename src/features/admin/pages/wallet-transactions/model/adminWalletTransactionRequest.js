import { isCommerceUuid } from "@/features/commerce/model/commerceContract";
import {
  marketplaceDayEndExclusive,
  marketplaceDayStart,
} from "@/features/commerce/model/date";
import { WALLET_TRANSACTION_TYPES } from "./adminWalletTransactionContract";

export const LEDGER_PAGE_SIZE = 20;

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (value) => DAY_PATTERN.test(value) && !Number.isNaN(Date.parse(value));

export const readLedgerFilters = (searchParams) => ({
  userId: searchParams.get("userId") ?? "",
  type: searchParams.get("type") ?? "",
  from: searchParams.get("from") ?? "",
  to: searchParams.get("to") ?? "",
});

export const validateLedgerFilters = ({ userId, type, from, to }) => {
  if (userId && !isCommerceUuid(userId)) return "User filter must be a valid UUID.";
  if (type && !WALLET_TRANSACTION_TYPES.includes(type)) return "Unknown transaction type.";
  if (from && !isDay(from)) return "The start date is not a valid date.";
  if (to && !isDay(to)) return "The end date is not a valid date.";
  if (from && to && from > to) return "The start date must not be after the end date.";
  return "";
};

export const buildLedgerQuery = ({ page, filters }) => ({
  page,
  limit: LEDGER_PAGE_SIZE,
  ...(filters.userId ? { userId: filters.userId } : {}),
  ...(filters.type ? { types: filters.type } : {}),
  ...(filters.from ? { from: marketplaceDayStart(filters.from) } : {}),
  ...(filters.to ? { to: marketplaceDayEndExclusive(filters.to) } : {}),
});
