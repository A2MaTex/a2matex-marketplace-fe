import { adminAnalyticsApi } from "../api/adminAnalyticsApi";
import {
  parseRevenueSummaryEnvelope,
  parseRevenueTimeseriesEnvelope,
  parseTopProductsEnvelope,
} from "../model/adminAnalyticsContract";
import { TOP_PRODUCTS_PAGE_SIZE } from "../model/adminAnalyticsRequest";

// Hằng số ở tầng module, không dựng lại mỗi lần render: useAnalyticsResource đưa emptyValue
// vào dependency của effect, nên một object mới mỗi render là một vòng lặp vô hạn.
export const EMPTY_SUMMARY = Object.freeze({
  range: { from: null, to: null },
  orderCount: 0,
  distinctBuyers: 0,
  distinctProducts: 0,
  distinctPublishers: 0,
  grossAmount: "0",
  commissionAmount: "0",
  publisherAmount: "0",
  avgOrderValue: "0",
  effectiveCommissionRateBps: 0,
});

export const EMPTY_RANKING = Object.freeze({
  items: [],
  totals: {
    orderCount: 0,
    distinctBuyers: 0,
    grossAmount: "0",
    commissionAmount: "0",
    publisherAmount: "0",
  },
  totalItems: 0,
  page: 1,
  pageSize: TOP_PRODUCTS_PAGE_SIZE,
  totalPages: 0,
});

export const EMPTY_TREND = Object.freeze({ bucket: "day", timezone: "", items: [] });

export const SUMMARY_RESOURCE = {
  fetcher: adminAnalyticsApi.revenueSummary,
  parse: parseRevenueSummaryEnvelope,
  emptyValue: EMPTY_SUMMARY,
  errorMessage: "The revenue figures could not be loaded.",
};

export const RANKING_RESOURCE = {
  fetcher: adminAnalyticsApi.topProducts,
  parse: parseTopProductsEnvelope,
  emptyValue: EMPTY_RANKING,
  errorMessage: "The product ranking could not be loaded.",
};

export const TREND_RESOURCE = {
  fetcher: adminAnalyticsApi.revenueTimeseries,
  parse: parseRevenueTimeseriesEnvelope,
  emptyValue: EMPTY_TREND,
  errorMessage: "The revenue trend could not be loaded.",
};
