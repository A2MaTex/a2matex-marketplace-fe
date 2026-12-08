import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import styles from "./RevenueSplitDonut.module.css";
import {
  CHART_COLORS,
  formatBps,
  formatMoney,
  plottable,
  tooltipStyle,
} from "./chartTheme";

export default function RevenueSplitDonut({ summary }) {
  const data = [
    {
      name: "Marketplace commission",
      value: plottable(summary.commissionAmount),
      display: formatMoney(summary.commissionAmount),
      color: CHART_COLORS.gold,
    },
    {
      name: "Publisher payout",
      value: plottable(summary.publisherAmount),
      display: formatMoney(summary.publisherAmount),
      color: CHART_COLORS.green,
    },
  ];

  // Hai phần cộng lại luôn đúng bằng doanh thu — database buộc từng đơn thoả điều đó, nên
  // vòng tròn này không bao giờ hở.
  const empty = data.every((slice) => slice.value === 0);

  return (
    <div className={styles.wrap}>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={empty ? [{ name: "No revenue", value: 1, color: CHART_COLORS.grid }] : data}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={84}
            paddingAngle={empty ? 0 : 2}
            stroke="none"
          >
            {(empty ? [{ color: CHART_COLORS.grid }] : data).map((slice, index) => (
              <Cell key={index} fill={slice.color} />
            ))}
          </Pie>
          {empty ? null : (
            <Tooltip
              {...tooltipStyle}
              formatter={(_value, name, item) => [item.payload.display, name]}
            />
          )}
        </PieChart>
      </ResponsiveContainer>
      {/* Hai lát không có nhãn thì phải rê chuột mới biết xanh là phần nào — chú giải là
          thứ duy nhất đọc được ngay. */}
      {empty ? null : (
        <ul className={styles.legend}>
          {data.map((slice) => (
            <li key={slice.name}>
              <span className={styles.swatch} style={{ background: slice.color }} />
              <span className={styles.legendName}>{slice.name}</span>
              <strong>{slice.display}</strong>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.center}>
        <strong>{formatBps(summary.effectiveCommissionRateBps)}</strong>
        <small>effective commission</small>
      </div>
    </div>
  );
}
