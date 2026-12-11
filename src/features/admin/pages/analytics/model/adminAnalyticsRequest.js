import { isCommerceUuid } from "@/features/commerce/model/commerceContract";
import {
  marketplaceDayEndExclusive,
  marketplaceDayStart,
} from "@/features/commerce/model/date";
import {
  PRODUCT_STATUSES,
  TIMESERIES_BUCKETS,
  TOP_PRODUCT_SORT_FIELDS,
} from "./adminAnalyticsContract";

export const TOP_PRODUCTS_PAGE_SIZE = 10;

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (value) => DAY_PATTERN.test(value) && !Number.isNaN(Date.parse(value));

export const readAnalyticsFilters = (searchParams) => ({
  from: searchParams.get("from") ?? "",
  to: searchParams.get("to") ?? "",
  status: searchParams.get("status") ?? "",
  publisherUserId: searchParams.get("publisherUserId") ?? "",
  sortBy: searchParams.get("sortBy") ?? "gross",
  bucket: searchParams.get("bucket") ?? "day",
  order: searchParams.get("order") ?? "desc",
});

export const validateAnalyticsFilters = ({
  from,
  to,
  status,
  publisherUserId,
  sortBy,
  order,
  bucket,
}) => {
  if (from && !isDay(from)) return "The start date is not a valid date.";
  if (to && !isDay(to)) return "The end date is not a valid date.";
  if (from && to && from > to) return "The start date must not be after the end date.";
  if (status && !PRODUCT_STATUSES.includes(status)) return "Unknown product status.";
  if (publisherUserId && !isCommerceUuid(publisherUserId))
    return "Publisher filter must be a valid UUID.";
  if (sortBy && !TOP_PRODUCT_SORT_FIELDS.includes(sortBy)) return "Unknown sort field.";
  if (order && !["desc", "asc"].includes(order)) return "Unknown sort direction.";
  if (bucket && !TIMESERIES_BUCKETS.includes(bucket)) return "Unknown chart interval.";
  return "";
};

// Khoảng ngày là thứ duy nhất summary nhận: nó là tổng toàn sàn, không chịu lọc app hay
// publisher. Để nó nhận thêm thì hai con số trên cùng một màn hình sẽ nói hai chuyện khác.
export const buildSummaryQuery = (filters) => ({
  ...(filters.from ? { from: marketplaceDayStart(filters.from) } : {}),
  ...(filters.to ? { to: marketplaceDayEndExclusive(filters.to) } : {}),
});

export const buildTopProductsQuery = ({ page, filters }) => ({
  page,
  limit: TOP_PRODUCTS_PAGE_SIZE,
  sortBy: filters.sortBy,
  order: filters.order,
  ...(filters.from ? { from: marketplaceDayStart(filters.from) } : {}),
  ...(filters.to ? { to: marketplaceDayEndExclusive(filters.to) } : {}),
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.publisherUserId ? { publisherUserId: filters.publisherUserId } : {}),
});

// Chuỗi thời gian chỉ nhận khoảng ngày và độ rộng ô, giống summary: nó là đường doanh thu
// toàn sàn, không phải của một app hay một publisher.
export const buildTimeseriesQuery = (filters) => ({
  bucket: filters.bucket,
  ...(filters.from ? { from: marketplaceDayStart(filters.from) } : {}),
  ...(filters.to ? { to: marketplaceDayEndExclusive(filters.to) } : {}),
});
