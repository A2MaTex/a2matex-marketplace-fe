import { formatVndAmount } from "@/features/commerce/model/money";

// Lấy từ UserManage.module.css để chart không lệch tông với phần còn lại của trang admin.
export const CHART_COLORS = {
  accent: "#5fcfe8",
  gold: "#e0a84f",
  green: "#4fe081",
  grid: "#202b38",
  axis: "#6b7a8d",
  surface: "#0f141b",
  border: "#202b38",
  text: "#c9d1d9",
};

// Recharts chỉ vẽ được Number, mà tiền trong hệ thống là BigInt gửi dưới dạng chuỗi thập
// phân. Chỗ này là ranh giới: toạ độ dùng Number, còn MỌI con số hiện ra cho người đọc đều
// lấy từ chuỗi gốc qua formatVndAmount. Nên sai số của Number không bao giờ tới mắt ai —
// nó chỉ ảnh hưởng độ cao một cột ở mức dưới một đồng.
export const plottable = (decimalString) => Number(decimalString);

export const axisMoney = (value) => {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;
  return String(value);
};

export const tooltipStyle = {
  contentStyle: {
    background: CHART_COLORS.surface,
    border: `1px solid ${CHART_COLORS.border}`,
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: CHART_COLORS.text, marginBottom: 4 },
  itemStyle: { color: CHART_COLORS.text },
};

export const formatMoney = formatVndAmount;

// 2504 bps -> "25,04%". Chia bằng số nguyên rồi ghép dấu phẩy: bps đã là phần nghìn nên
// không cần số thực ở bất cứ đâu.
export const formatBps = (bps) =>
  `${Math.trunc(bps / 100)},${String(bps % 100).padStart(2, "0")}%`;
