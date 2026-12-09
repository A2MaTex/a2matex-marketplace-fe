import assert from "node:assert/strict";
import test from "node:test";
import { CommerceContractError } from "@/features/commerce/model/commerceContract";
import {
  parseRevenueSummaryEnvelope,
  parseRevenueTimeseriesEnvelope,
  parseTopProductsEnvelope,
} from "./adminAnalyticsContract.js";

const summary = () => ({
  data: {
    range: { from: null, to: null },
    orderCount: 7,
    distinctBuyers: 2,
    distinctProducts: 3,
    distinctPublishers: 2,
    grossAmount: "1010000",
    commissionAmount: "253000",
    publisherAmount: "757000",
    avgOrderValue: "144285",
    effectiveCommissionRateBps: 2504,
  },
});

const ranking = () => ({
  data: {
    items: [
      {
        productId: "11111111-1111-4111-8111-111111111111",
        productName: "Alpha Remover",
        slug: "alpha-remover",
        productStatus: "ACTIVE",
        publisher: { userId: "22222222-2222-4222-8222-222222222222", username: "pub012" },
        orderCount: 4,
        distinctBuyers: 2,
        grossAmount: "410000",
        commissionAmount: "123000",
        publisherAmount: "287000",
        firstPaidAt: "2026-12-01T03:00:00.000Z",
        lastPaidAt: "2026-12-05T16:30:00.000Z",
      },
    ],
    totals: {
      orderCount: 7,
      distinctBuyers: 2,
      grossAmount: "1010000",
      commissionAmount: "253000",
      publisherAmount: "757000",
    },
    totalItems: 3,
    page: 1,
    pageSize: 10,
    totalPages: 1,
  },
});

const trend = () => ({
  data: {
    bucket: "day",
    timezone: "Asia/Ho_Chi_Minh",
    items: [
      {
        bucketStart: "2026-12-01",
        orderCount: 2,
        grossAmount: "110000",
        commissionAmount: "33000",
        publisherAmount: "77000",
      },
    ],
  },
});

const rejects = (fn, why) => assert.throws(fn, CommerceContractError, why);

test("nhận payload đúng của cả ba endpoint", () => {
  assert.equal(parseRevenueSummaryEnvelope(summary()).grossAmount, "1010000");
  assert.equal(parseTopProductsEnvelope(ranking()).totals.distinctBuyers, 2);
  assert.equal(parseRevenueTimeseriesEnvelope(trend()).items[0].bucketStart, "2026-12-01");
});

test("giữ tiền dưới dạng chuỗi, không ép sang Number", () => {
  const parsed = parseRevenueSummaryEnvelope(summary());
  // Trần giá đã vượt Number.MAX_SAFE_INTEGER nên ép sang Number là mất chính xác âm thầm.
  assert.equal(typeof parsed.grossAmount, "string");
  assert.equal(typeof parseTopProductsEnvelope(ranking()).items[0].grossAmount, "string");
});

test("từ chối tiền gửi dưới dạng Number", () => {
  const bad = summary();
  bad.data.grossAmount = 1010000;
  rejects(() => parseRevenueSummaryEnvelope(bad));
});

test("từ chối khi thiếu khối totals", () => {
  const bad = ranking();
  delete bad.data.totals;
  rejects(() => parseTopProductsEnvelope(bad));
});

test("từ chối bucketStart dạng timestamp thay vì ngày lịch", () => {
  const bad = trend();
  // Trả timestamptz về thì client đổi vùng lần nữa và ô "hôm nay" lệch bảy tiếng.
  bad.data.items[0].bucketStart = "2026-12-01T00:00:00.000Z";
  rejects(() => parseRevenueTimeseriesEnvelope(bad));
});

test("từ chối độ rộng ô không hỗ trợ", () => {
  const bad = trend();
  bad.data.bucket = "hour";
  rejects(() => parseRevenueTimeseriesEnvelope(bad));
});

test("phân biệt trường null hợp lệ với trường bị thiếu hẳn", () => {
  const withNull = ranking();
  withNull.data.items[0].productName = null;
  assert.equal(parseTopProductsEnvelope(withNull).items[0].productName, null);

  const missing = ranking();
  delete missing.data.items[0].productName;
  rejects(() => parseTopProductsEnvelope(missing));
});

test("từ chối trạng thái sản phẩm lạ", () => {
  const bad = ranking();
  bad.data.items[0].productStatus = "DELETED";
  rejects(() => parseTopProductsEnvelope(bad));
});
