import assert from "node:assert/strict";
import { test } from "node:test";
import { spendableBalance } from "./money.js";

// Backend tách ví từ spec 014: `balance` = ví mua hàng (tiền nạp, KHÔNG rút được),
// `earningBalance` = ví bán hàng (tiêu được VÀ rút được). Chốt chặn "không đủ tiền" ở server
// so với TỔNG hai ví, nên mọi chỗ hiển thị "số dư khả dụng" phải dùng hàm này.

test("cộng cả hai ví", () => {
  assert.equal(spendableBalance({ balance: 30000, earningBalance: 100000 }), "130000");
});

test("nhận chuỗi thập phân, không chỉ number", () => {
  assert.equal(spendableBalance({ balance: "30000", earningBalance: "100000" }), "130000");
});

test("thiếu earningBalance thì coi như 0 — không được ra NaN", () => {
  assert.equal(spendableBalance({ balance: 500000 }), "500000");
});

test("user chưa đăng nhập ra 0 thay vì nổ", () => {
  assert.equal(spendableBalance(undefined), "0");
  assert.equal(spendableBalance(null), "0");
});

test("vượt Number.MAX_SAFE_INTEGER vẫn chính xác", () => {
  // Giá trần của BE là BIGINT; cộng bằng Number sẽ làm tròn và mất tiền.
  assert.equal(
    spendableBalance({ balance: "9007199254740993", earningBalance: "1" }),
    "9007199254740994",
  );
});

test("giá trị rác không làm hỏng phép cộng", () => {
  assert.equal(spendableBalance({ balance: -5, earningBalance: "abc" }), "0");
});
