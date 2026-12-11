import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CHART_COLORS,
  axisMoney,
  formatMoney,
  plottable,
  tooltipStyle,
} from "./chartTheme";

// Nhãn trục X là ngày lịch giờ VN dạng YYYY-MM-DD; cắt bớt để không chồng chữ, và KHÔNG
// đưa qua new Date() — làm vậy là đổi vùng lần thứ hai và ô ngày lệch bảy tiếng.
const tickLabel = (bucketStart, bucket) =>
  bucket === "month" ? bucketStart.slice(0, 7) : bucketStart.slice(5);

export default function RevenueTrendChart({ series }) {
  const data = series.items.map((point) => ({
    bucketStart: point.bucketStart,
    label: tickLabel(point.bucketStart, series.bucket),
    gross: plottable(point.grossAmount),
    commission: plottable(point.commissionAmount),
    grossText: formatMoney(point.grossAmount),
    commissionText: formatMoney(point.commissionAmount),
    orderCount: point.orderCount,
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
        <defs>
          <linearGradient id="grossFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.accent} stopOpacity={0.35} />
            <stop offset="100%" stopColor={CHART_COLORS.accent} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis
          dataKey="label"
          stroke={CHART_COLORS.axis}
          tick={{ fontSize: 11 }}
          minTickGap={18}
        />
        <YAxis
          stroke={CHART_COLORS.axis}
          tick={{ fontSize: 11 }}
          tickFormatter={axisMoney}
          width={52}
        />
        <Tooltip
          {...tooltipStyle}
          // Số trong tooltip lấy từ chuỗi thập phân gốc, không từ toạ độ đã ép Number.
          formatter={(_value, name, item) => [
            name === "Commission" ? item.payload.commissionText : item.payload.grossText,
            name,
          ]}
          labelFormatter={(_label, payload) =>
            payload?.[0]
              ? `${payload[0].payload.bucketStart} · ${payload[0].payload.orderCount} orders`
              : ""
          }
        />
        <Legend wrapperStyle={{ fontSize: 12, color: CHART_COLORS.text }} />
        <Area
          type="monotone"
          dataKey="gross"
          name="Revenue recognised"
          stroke={CHART_COLORS.accent}
          strokeWidth={2}
          fill="url(#grossFill)"
        />
        <Area
          type="monotone"
          dataKey="commission"
          name="Commission"
          stroke={CHART_COLORS.gold}
          strokeWidth={1.5}
          fill="none"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
