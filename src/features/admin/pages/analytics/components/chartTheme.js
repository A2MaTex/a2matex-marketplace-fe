import { formatVndAmount } from "@/features/commerce/model/money";

// Theme tokens, so the charts follow light/dark like the rest of the Admin Hub.
// SVG fill/stroke accept var() because Recharts writes them as presentation attributes.
export const CHART_COLORS = {
  accent: "var(--color-primary)",
  gold: "var(--color-warning)",
  green: "var(--color-success)",
  grid: "var(--color-border)",
  axis: "var(--color-text-subtle)",
  surface: "var(--color-surface-raised)",
  border: "var(--color-border)",
  text: "var(--color-text)",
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
