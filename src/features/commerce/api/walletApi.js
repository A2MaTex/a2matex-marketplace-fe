import axios from "@/lib/axios";

export const getMyWalletTransactionsUrl = "/wallet-transactions";

const getMine = ({ page = 1, limit = 10, signal } = {}) =>
  axios.get(getMyWalletTransactionsUrl, { params: { page, limit }, signal });

export const walletApi = { getMine };
