import {
  CommerceContractError,
  isCommerceUuid,
} from "@/features/commerce/model/commerceContract";
import { isDecimalString } from "@/features/commerce/model/money";

// Trục xếp hạng. Thứ tự ở đây là thứ tự hiện trong ô chọn, nên "gross" đứng đầu: câu hỏi
// hay gặp nhất là app nào thu được nhiều nhất.
export const TOP_PRODUCT_SORT_FIELDS = [
  "gross",
  "commission",
  "net",
  "orders",
  "buyers",
];

export const TOP_PRODUCT_SORT_LABELS = {
  gross: "Revenue recognised",
  commission: "Marketplace commission",
  net: "Publisher payout",
  orders: "Purchases",
  buyers: "Distinct buyers",
};

export const PRODUCT_STATUSES = ["DRAFT", "ACTIVE", "SUSPENDED", "ARCHIVED"];

export const TIMESERIES_BUCKETS = ["day", "week", "month"];

export const TIMESERIES_BUCKET_LABELS = {
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
};

// Mỗi trục xếp hạng vẽ bằng một cột khác nhau, và hai trong năm trục KHÔNG phải tiền —
// nên chart phải biết định dạng nào áp cho cột nào, không thì "19 người mua" hiện ra "19 ₫".
export const SORT_FIELD_METRICS = {
  gross: { key: "grossAmount", money: true },
  commission: { key: "commissionAmount", money: true },
  net: { key: "publisherAmount", money: true },
  orders: { key: "orderCount", money: false },
  buyers: { key: "distinctBuyers", money: false },
};

const STATUS_VALUES = new Set(PRODUCT_STATUSES);

const own = (record, key) => Object.prototype.hasOwnProperty.call(record, key);

const object = (value, label) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new CommerceContractError(`${label} must be an object.`);
  }
  return value;
};

const uuid = (value, label) => {
  if (!isCommerceUuid(value)) {
    throw new CommerceContractError(`${label} must be a UUID.`);
  }
  return value;
};

const string = (value, label) => {
  if (typeof value !== "string") {
    throw new CommerceContractError(`${label} must be a string.`);
  }
  return value;
};

// Tiền là BigInt phía server nên đi dây dưới dạng chuỗi thập phân. Không ép sang Number ở
// bất cứ đâu: trần giá đã vượt Number.MAX_SAFE_INTEGER.
const decimal = (value, label) => {
  if (!isDecimalString(value)) {
    throw new CommerceContractError(`${label} must be a decimal string.`);
  }
  return value;
};

const isoDate = (value, label) => {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    throw new CommerceContractError(`${label} must be an ISO date.`);
  }
  return value;
};

const integer = (value, label, minimum = 0) => {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new CommerceContractError(
      `${label} must be a safe integer greater than or equal to ${minimum}.`,
    );
  }
  return value;
};

const nullableString = (record, key, label) => {
  if (!own(record, key)) {
    throw new CommerceContractError(`${label} is required and may be null.`);
  }
  return record[key] === null ? null : string(record[key], label);
};

const nullableIsoDate = (record, key, label) => {
  if (!own(record, key)) {
    throw new CommerceContractError(`${label} is required and may be null.`);
  }
  return record[key] === null ? null : isoDate(record[key], label);
};

export const parseRevenueSummaryEnvelope = (payload) => {
  const envelope = object(payload, "revenueSummary envelope");
  const data = object(envelope.data, "revenueSummary.data");
  const range = object(data.range, "revenueSummary.data.range");

  return {
    range: {
      from: nullableIsoDate(range, "from", "revenueSummary.data.range.from"),
      to: nullableIsoDate(range, "to", "revenueSummary.data.range.to"),
    },
    orderCount: integer(data.orderCount, "revenueSummary.data.orderCount"),
    distinctBuyers: integer(data.distinctBuyers, "revenueSummary.data.distinctBuyers"),
    distinctProducts: integer(data.distinctProducts, "revenueSummary.data.distinctProducts"),
    distinctPublishers: integer(
      data.distinctPublishers,
      "revenueSummary.data.distinctPublishers",
    ),
    grossAmount: decimal(data.grossAmount, "revenueSummary.data.grossAmount"),
    commissionAmount: decimal(data.commissionAmount, "revenueSummary.data.commissionAmount"),
    publisherAmount: decimal(data.publisherAmount, "revenueSummary.data.publisherAmount"),
    avgOrderValue: decimal(data.avgOrderValue, "revenueSummary.data.avgOrderValue"),
    effectiveCommissionRateBps: integer(
      data.effectiveCommissionRateBps,
      "revenueSummary.data.effectiveCommissionRateBps",
    ),
  };
};

const parseTopProduct = (value, label) => {
  const row = object(value, label);
  const publisher = object(row.publisher, `${label}.publisher`);

  return {
    productId: uuid(row.productId, `${label}.productId`),
    // name và slug nullable vì cột trong database là nullable, không phải vì sẽ gặp: app
    // phải ACTIVE mới bán được, mà app ACTIVE luôn có tên.
    productName: nullableString(row, "productName", `${label}.productName`),
    slug: nullableString(row, "slug", `${label}.slug`),
    productStatus: (() => {
      if (!STATUS_VALUES.has(row.productStatus)) {
        throw new CommerceContractError(`${label}.productStatus is unsupported.`);
      }
      return row.productStatus;
    })(),
    publisher: {
      userId: uuid(publisher.userId, `${label}.publisher.userId`),
      username: nullableString(publisher, "username", `${label}.publisher.username`),
    },
    orderCount: integer(row.orderCount, `${label}.orderCount`),
    distinctBuyers: integer(row.distinctBuyers, `${label}.distinctBuyers`),
    grossAmount: decimal(row.grossAmount, `${label}.grossAmount`),
    commissionAmount: decimal(row.commissionAmount, `${label}.commissionAmount`),
    publisherAmount: decimal(row.publisherAmount, `${label}.publisherAmount`),
    firstPaidAt: isoDate(row.firstPaidAt, `${label}.firstPaidAt`),
    lastPaidAt: isoDate(row.lastPaidAt, `${label}.lastPaidAt`),
  };
};

export const parseTopProductsEnvelope = (payload) => {
  const envelope = object(payload, "topProducts envelope");
  const data = object(envelope.data, "topProducts.data");
  const totals = object(data.totals, "topProducts.data.totals");
  if (!Array.isArray(data.items)) {
    throw new CommerceContractError("topProducts.data.items must be an array.");
  }

  return {
    items: data.items.map((item, index) =>
      parseTopProduct(item, `topProducts.data.items[${index}]`),
    ),
    // Tổng của CẢ TẬP đã lọc, không phải của trang đang xem.
    totals: {
      orderCount: integer(totals.orderCount, "topProducts.data.totals.orderCount"),
      distinctBuyers: integer(totals.distinctBuyers, "topProducts.data.totals.distinctBuyers"),
      grossAmount: decimal(totals.grossAmount, "topProducts.data.totals.grossAmount"),
      commissionAmount: decimal(
        totals.commissionAmount,
        "topProducts.data.totals.commissionAmount",
      ),
      publisherAmount: decimal(
        totals.publisherAmount,
        "topProducts.data.totals.publisherAmount",
      ),
    },
    totalItems: integer(data.totalItems, "topProducts.data.totalItems"),
    page: integer(data.page, "topProducts.data.page", 1),
    pageSize: integer(data.pageSize, "topProducts.data.pageSize", 1),
    totalPages: integer(data.totalPages, "topProducts.data.totalPages"),
  };
};

const BUCKET_VALUES = new Set(TIMESERIES_BUCKETS);
const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export const parseRevenueTimeseriesEnvelope = (payload) => {
  const envelope = object(payload, "revenueTimeseries envelope");
  const data = object(envelope.data, "revenueTimeseries.data");
  if (!BUCKET_VALUES.has(data.bucket)) {
    throw new CommerceContractError("revenueTimeseries.data.bucket is unsupported.");
  }
  if (!Array.isArray(data.items)) {
    throw new CommerceContractError("revenueTimeseries.data.items must be an array.");
  }

  return {
    bucket: data.bucket,
    timezone: string(data.timezone, "revenueTimeseries.data.timezone"),
    items: data.items.map((value, index) => {
      const label = `revenueTimeseries.data.items[${index}]`;
      const point = object(value, label);
      // bucketStart là NGÀY LỊCH giờ Việt Nam, không phải timestamp. Nhận đúng YYYY-MM-DD
      // để không ai vô tình đưa nó qua new Date() rồi lệch múi giờ lần nữa.
      if (typeof point.bucketStart !== "string" || !DAY_ONLY.test(point.bucketStart)) {
        throw new CommerceContractError(`${label}.bucketStart must be YYYY-MM-DD.`);
      }
      return {
        bucketStart: point.bucketStart,
        orderCount: integer(point.orderCount, `${label}.orderCount`),
        grossAmount: decimal(point.grossAmount, `${label}.grossAmount`),
        commissionAmount: decimal(point.commissionAmount, `${label}.commissionAmount`),
        publisherAmount: decimal(point.publisherAmount, `${label}.publisherAmount`),
      };
    }),
  };
};
