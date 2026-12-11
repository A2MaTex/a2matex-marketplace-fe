const DECIMAL_PATTERN = /^\d+$/;

export const isDecimalString = (value) =>
  typeof value === "string" && DECIMAL_PATTERN.test(value);

export const normalizeDecimalString = (value, fallback = "0") => {
  if (isDecimalString(value)) return value;
  if (typeof value === "bigint" && value >= 0n) return value.toString();
  if (Number.isSafeInteger(value) && value >= 0) return String(value);
  return fallback;
};

export const formatVndAmount = (value) => {
  const amount = normalizeDecimalString(value);
  return `${new Intl.NumberFormat("vi-VN").format(BigInt(amount))} ₫`;
};

export const formatBalance = (value) =>
  new Intl.NumberFormat("vi-VN").format(
    BigInt(normalizeDecimalString(value)),
  );

export const isZeroAmount = (value) =>
  isDecimalString(value) && BigInt(value) === 0n;

// Tổng tiền TIÊU ĐƯỢC của một người: ví mua hàng + ví bán hàng.
//
// Sau khi backend tách ví (spec 014), `balance` chỉ còn là ví mua hàng — tiền nạp vào, không
// rút ra được. `earningBalance` là tiền bán hàng: tiêu được VÀ rút được. Chốt chặn "không đủ
// tiền" ở server so với TỔNG hai ví, nên mọi chỗ hiển thị "số dư khả dụng" phải dùng tổng,
// nếu không nhà phát hành sẽ thấy hụt đúng bằng phần họ kiếm được.
export const spendableBalance = (source) =>
  (
    BigInt(normalizeDecimalString(source?.balance)) +
    BigInt(normalizeDecimalString(source?.earningBalance))
  ).toString();
