import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMarketplaceProductEnvelope } from "./marketplaceContract.js";

// Spec 015: backend trả `requiredCapabilities` (đã tra tên/mô tả/cờ nhạy cảm) kèm cờ
// `requiredCapabilitiesUnknown`. Mảng rỗng KHÔNG đủ kết luận sản phẩm vô hại — phải xét cờ.

const envelope = (overrides) => ({
  data: {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Product",
    slug: "product",
    shortDescription: "short",
    publisher: { username: "pub", displayName: "Publisher" },
    currentRelease: {
      id: "22222222-2222-4222-8222-222222222222",
      version: "1.0.0",
      publishedAt: "2026-12-10T00:00:00.000Z",
      minimumLauncherVersion: "1.0.0",
      minimumRuntimeVersion: "1.0.0",
    },
    minimumSubscriptionOffer: { priceAmount: "100000", durationDays: 30 },
    media: [],
    description: "description",
    usageInstructions: null,
    offers: [],
    ...overrides,
  },
});

const parse = (overrides) => parseMarketplaceProductEnvelope(envelope(overrides));

test("giữ nguyên văn tên và mô tả quyền từ danh mục", () => {
  const product = parse({
    requiredCapabilities: [
      {
        code: "android.device.control",
        name: "Android Device Control",
        description: "Allows a workflow to send interaction commands.",
        isSensitive: true,
      },
    ],
    requiredCapabilitiesUnknown: false,
  });

  assert.deepEqual(product.requiredCapabilities, [
    {
      code: "android.device.control",
      name: "Android Device Control",
      description: "Allows a workflow to send interaction commands.",
      isSensitive: true,
    },
  ]);
  assert.equal(product.requiredCapabilitiesUnknown, false);
});

test("sản phẩm không cần quyền nào: mảng rỗng, cờ tắt", () => {
  const product = parse({
    requiredCapabilities: [],
    requiredCapabilitiesUnknown: false,
  });

  assert.deepEqual(product.requiredCapabilities, []);
  assert.equal(product.requiredCapabilitiesUnknown, false);
});

test("backend không đọc được quyền: vẫn mảng rỗng NHƯNG cờ bật", () => {
  const product = parse({
    requiredCapabilities: [],
    requiredCapabilitiesUnknown: true,
  });

  // Cùng mảng rỗng với ca trên — chỉ cờ này phân biệt được hai trạng thái.
  assert.deepEqual(product.requiredCapabilities, []);
  assert.equal(product.requiredCapabilitiesUnknown, true);
});

test("backend cũ chưa trả hai trường: null, không phải mảng rỗng", () => {
  const product = parse({});

  // null = "chưa hề báo" → trang không hiện gì. Gộp với [] là nói dối rằng
  // sản phẩm không cần quyền nào.
  assert.equal(product.requiredCapabilities, null);
  assert.equal(product.requiredCapabilitiesUnknown, false);
});

test("mã quyền không tra được: name rơi về code, description null, vẫn nhạy cảm", () => {
  const product = parse({
    requiredCapabilities: [
      { code: "android.legacy.ghost", name: "android.legacy.ghost", description: null, isSensitive: true },
    ],
    requiredCapabilitiesUnknown: false,
  });

  assert.deepEqual(product.requiredCapabilities[0], {
    code: "android.legacy.ghost",
    name: "android.legacy.ghost",
    description: null,
    isSensitive: true,
  });
});

test("cờ isSensitive hỏng kiểu thì coi là nhạy cảm, không phải ngược lại", () => {
  const product = parse({
    requiredCapabilities: [{ code: "x.y", name: "X", description: null }],
    requiredCapabilitiesUnknown: false,
  });

  assert.equal(product.requiredCapabilities[0].isSensitive, true);
});

test("có danh sách quyền nhưng thiếu cờ ⇒ không xác định được", () => {
  const product = parse({
    requiredCapabilities: [
      { code: "android.device.control", name: "Android Device Control", description: "x", isSensitive: true },
    ],
  });

  assert.equal(product.requiredCapabilitiesUnknown, true);
});

test("dữ liệu quyền hỏng không được làm sập cả trang sản phẩm", () => {
  const product = parse({
    requiredCapabilities: [null, { nocode: 1 }, "rác"],
    requiredCapabilitiesUnknown: false,
  });

  // Ném lỗi ở đây là người mua thấy "Unable to load product" thay vì phần còn lại của trang.
  assert.deepEqual(product.requiredCapabilities, []);
  assert.equal(product.name, "Product");
});
