import axios from "@/lib/axios";

export const publisherEarningsUrl = "/publisher-earnings";
export const publisherEarningsSummaryUrl = "/publisher-earnings/summary";
export const myWithdrawalsUrl = "/withdrawals/me";
export const withdrawalsUrl = "/withdrawals";
export const cancelWithdrawalUrl = (id) => `/withdrawals/${id}/cancel`;

const getEarnings = ({ page = 1, limit = 10, signal } = {}) =>
  axios.get(publisherEarningsUrl, { params: { page, limit }, signal });

const getSummary = ({ signal } = {}) => axios.get(publisherEarningsSummaryUrl, { signal });

const getMyWithdrawals = ({ page = 1, limit = 10, signal } = {}) =>
  axios.get(myWithdrawalsUrl, { params: { page, limit }, signal });

/** Same key + same claim returns the existing request instead of creating a new one. */
const createWithdrawal = (body, { idempotencyKey }) =>
  axios.post(withdrawalsUrl, body, { headers: { "Idempotency-Key": idempotencyKey } });

const cancelWithdrawal = (id) => axios.post(cancelWithdrawalUrl(id));

export const earningsApi = {
  getEarnings,
  getSummary,
  getMyWithdrawals,
  createWithdrawal,
  cancelWithdrawal,
};
