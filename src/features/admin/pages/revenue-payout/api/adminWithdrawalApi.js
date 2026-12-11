import axios from "@/lib/axios";

export const adminWithdrawalsUrl = "/admin/withdrawals";

/**
 * `status` is one WithdrawalRequestStatus or undefined for all.
 * The API takes a list of statuses. A single `status=X` currently fails on the
 * backend (500: the value reaches Prisma as a string), so the status is always
 * sent in list form (`status=X&status=X`), which the API accepts.
 */
const list = ({ page = 1, limit = 10, status, signal } = {}) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) {
    params.append("status", status);
    params.append("status", status);
  }
  return axios.get(`${adminWithdrawalsUrl}?${params}`, { signal });
};

const approve = (id) => axios.post(`${adminWithdrawalsUrl}/${id}/approve`);

const reject = (id, reason) => axios.post(`${adminWithdrawalsUrl}/${id}/reject`, { reason });

const markPaid = (id, bankTransferRef) =>
  axios.post(`${adminWithdrawalsUrl}/${id}/mark-paid`, { bankTransferRef });

export const adminWithdrawalApi = { list, approve, reject, markPaid };
