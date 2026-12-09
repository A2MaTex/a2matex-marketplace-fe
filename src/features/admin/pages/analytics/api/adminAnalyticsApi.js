import axios from "@/lib/axios";
import {
  adminRevenueSummaryUrl,
  adminRevenueTimeseriesUrl,
  adminTopProductsUrl,
} from "./adminAnalyticsUrl";

const revenueSummary = ({ params, signal } = {}) =>
  axios.get(adminRevenueSummaryUrl, { params, signal });

const topProducts = ({ params, signal } = {}) =>
  axios.get(adminTopProductsUrl, { params, signal });

const revenueTimeseries = ({ params, signal } = {}) =>
  axios.get(adminRevenueTimeseriesUrl, { params, signal });

export const adminAnalyticsApi = { revenueSummary, topProducts, revenueTimeseries };
