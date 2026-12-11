import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  SORT_FIELD_METRICS,
  TOP_PRODUCT_SORT_LABELS,
} from "../model/adminAnalyticsContract";
import {
  CHART_COLORS,
  axisMoney,
  formatMoney,
  plottable,
  tooltipStyle,
} from "./chartTheme";

const truncate = (value, max = 22) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

export default function TopProductsBarChart({ items, sortBy }) {
  const metric = SORT_FIELD_METRICS[sortBy] ?? SORT_FIELD_METRICS.gross;
  const label = TOP_PRODUCT_SORT_LABELS[sortBy] ?? "Revenue recognised";

  // Vẽ đúng thứ tự API trả về: xếp hạng là việc của database, không phải của chart. Sắp lại
  // ở đây là mở đường cho bảng và chart nói hai thứ tự khác nhau trên cùng một màn.
  const data = items.map((row) => ({
    name: truncate(row.productName ?? "Unnamed app"),
    value: metric.money ? plottable(row[metric.key]) : row[metric.key],
    display: metric.money ? formatMoney(row[metric.key]) : String(row[metric.key]),
    // App không còn ACTIVE tô màu khác: nó vẫn trong bảng xếp hạng vì từng mang tiền về,
    // nhưng người đọc cần thấy ngay là nó không còn bán được.
    inactive: row.productStatus !== "ACTIVE",
  }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 38 + 30)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 16, bottom: 4, left: 8 }}
      >
        <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
        <XAxis
          type="number"
          stroke={CHART_COLORS.axis}
          tick={{ fontSize: 11 }}
          tickFormatter={metric.money ? axisMoney : undefined}
          allowDecimals={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          stroke={CHART_COLORS.axis}
          tick={{ fontSize: 11 }}
          width={150}
        />
        <Tooltip
          {...tooltipStyle}
          formatter={(_value, _name, item) => [item.payload.display, label]}
        />
        <Bar dataKey="value" name={label} radius={[0, 4, 4, 0]} barSize={18}>
          {data.map((row) => (
            <Cell
              key={row.name}
              fill={row.inactive ? CHART_COLORS.gold : CHART_COLORS.accent}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
