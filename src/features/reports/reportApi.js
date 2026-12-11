import axios from "@/lib/axios";

export const getEligibility = (productId, signal) =>
  axios.get("/reports/eligibility", {
    params: productId ? { productId } : undefined,
    signal,
  }).then(({ data }) => data.data);

export const listCustomerReports = (filters, signal) =>
  axios.get("/customer/reports", { params: filters, signal }).then(({ data }) => data.data);

export const listReceivedReports = (inbox, filters, signal) =>
  axios.get(`/${inbox}/reports`, { params: filters, signal }).then(({ data }) => data.data);

export const getReport = (id, signal) =>
  axios.get(`/reports/${encodeURIComponent(id)}`, { signal }).then(({ data }) => data.data);

export const withdrawReport = (id) =>
  axios.put(`/reports/${encodeURIComponent(id)}/cancel`, undefined, {
    skipServerErrorRetry: true,
  }).then(({ data }) => data.data);

export const answerReport = (id, payload) =>
  axios.post(`/reports/${encodeURIComponent(id)}/answer`, payload, {
    skipServerErrorRetry: true,
  }).then(({ data }) => data.data);

export const createReport = (payload, key) =>
  axios.post("/reports", payload, {
    headers: { "Idempotency-Key": key },
    skipServerErrorRetry: true,
  }).then(({ data }) => data.data);

export function uploadReportImage(file, signal, onUploadProgress) {
  const form = new FormData();
  form.append("image", file);
  return axios.postForm("/reports/attachments", form, {
    signal, onUploadProgress, skipServerErrorRetry: true,
  }).then(({ data }) => data.data.staticId);
}
