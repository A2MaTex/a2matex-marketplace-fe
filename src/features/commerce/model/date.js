export const formatCommerceDate = (value, { withTime = false } = {}) => {
  if (!value) return "Unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(date);
};

// Múi giờ sàn vận hành. Một ngày người quản trị chọn trên lịch là một ngày Ở ĐÂY, không
// phải một ngày UTC — chọn 01/12 mà lấy từ 07:00 sáng 01/12 là mất trọn buổi sáng.
const MARKETPLACE_UTC_OFFSET = "+07:00";

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Cộng ngày trên LỊCH chứ không cộng 24 giờ vào một mốc: cộng theo mốc thì biên tháng và
// biên năm lệch, còn Date.UTC tự tràn sang tháng/năm sau cho đúng.
const nextCalendarDay = (day) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10);
};

/** Mốc ĐẦU một ngày theo giờ sàn, dạng ISO để gửi lên API. */
export const marketplaceDayStart = (day) => {
  if (!DAY_PATTERN.test(day)) return undefined;
  return new Date(`${day}T00:00:00.000${MARKETPLACE_UTC_OFFSET}`).toISOString();
};

/**
 * Mốc KẾT THÚC một ngày theo giờ sàn, dạng loại trừ.
 *
 * Mọi API lọc theo khoảng đều so `to` bằng `lt`, nên muốn lấy trọn ngày đã chọn thì phải
 * truyền đầu ngày hôm sau. Hai trang quản trị từng tự dựng mốc này theo UTC và cùng đánh
 * rơi bảy tiếng đầu mỗi ngày; để chung một chỗ là để không có bản thứ hai lệch đi nữa.
 */
export const marketplaceDayEndExclusive = (day) => {
  if (!DAY_PATTERN.test(day)) return undefined;
  return marketplaceDayStart(nextCalendarDay(day));
};
