import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  MdChevronLeft,
  MdChevronRight,
  MdOutlineInsights,
  MdOutlineLeaderboard,
  MdRefresh,
} from "react-icons/md";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { formatVndAmount } from "@/features/commerce/model/money";
import {
  PRODUCT_STATUSES,
  TIMESERIES_BUCKETS,
  TIMESERIES_BUCKET_LABELS,
  TOP_PRODUCT_SORT_FIELDS,
  TOP_PRODUCT_SORT_LABELS,
} from "./model/adminAnalyticsContract";
import {
  buildSummaryQuery,
  buildTimeseriesQuery,
  buildTopProductsQuery,
  readAnalyticsFilters,
  validateAnalyticsFilters,
} from "./model/adminAnalyticsRequest";
import { useAnalyticsResource } from "./hooks/useAnalyticsResource";
import {
  RANKING_RESOURCE,
  SUMMARY_RESOURCE,
  TREND_RESOURCE,
} from "./hooks/analyticsResources";
import RevenueTrendChart from "./components/RevenueTrendChart";
import TopProductsBarChart from "./components/TopProductsBarChart";
import RevenueSplitDonut from "./components/RevenueSplitDonut";
import base from "../user-manage/page/UserManage.module.css";
import { formatBps } from "./components/chartTheme";
import styles from "./AdminAnalyticsPage.module.css";

const positivePage = (value) => {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

const titleCase = (value) =>
  value.charAt(0) + value.slice(1).toLowerCase();

function KpiCard({ label, value, hint, tone }) {
  return (
    <div className={`${styles.kpiCard} ${tone ? styles[tone] : ""}`}>
      <span className={styles.kpiLabel}>{label}</span>
      <strong className={styles.kpiValue}>{value}</strong>
      {hint ? <small className={styles.kpiHint}>{hint}</small> : null}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const page = positivePage(searchParams.get("page"));
  const applied = useMemo(
    () => readAnalyticsFilters(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchKey],
  );
  const [filters, setFilters] = useState(applied);
  const [filterError, setFilterError] = useState("");

  useEffect(() => {
    queueMicrotask(() => setFilters(applied));
  }, [applied]);

  const urlError = validateAnalyticsFilters(applied);
  const validFilters = !urlError;

  // Phụ thuộc theo TỪNG TRƯỜNG chứ không theo cả `applied`: `applied` đổi tham chiếu khi bất
  // kỳ tham số URL nào đổi, nên đổi mỗi ô "Rank by" cũng khiến summary và chart gọi lại —
  // hai request thừa cho một thao tác không liên quan đến chúng.
  const summaryQuery = useMemo(
    () => buildSummaryQuery(applied),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applied.from, applied.to],
  );
  const rankingQuery = useMemo(
    () => buildTopProductsQuery({ page, filters: applied }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      page,
      applied.from,
      applied.to,
      applied.sortBy,
      applied.order,
      applied.status,
      applied.publisherUserId,
    ],
  );

  const summary = useAnalyticsResource({
    ...SUMMARY_RESOURCE,
    query: summaryQuery,
    enabled: validFilters,
  });
  const ranking = useAnalyticsResource({
    ...RANKING_RESOURCE,
    query: rankingQuery,
    enabled: validFilters,
  });
  const trendQuery = useMemo(
    () => buildTimeseriesQuery(applied),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applied.from, applied.to, applied.bucket],
  );
  const trend = useAnalyticsResource({
    ...TREND_RESOURCE,
    query: trendQuery,
    enabled: validFilters,
  });

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setFilterError("");
  };

  const applyFilters = (event) => {
    event.preventDefault();
    const next = {
      ...filters,
      publisherUserId: filters.publisherUserId.trim(),
    };
    const message = validateAnalyticsFilters(next);
    if (message) {
      setFilterError(message);
      return;
    }
    const params = new URLSearchParams();
    Object.entries(next).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    setFilterError("");
    setSearchParams(params);
  };

  const clearFilters = () => {
    setFilters({
      bucket: "day",
      from: "",
      to: "",
      status: "",
      publisherUserId: "",
      sortBy: "gross",
      order: "desc",
    });
    setFilterError("");
    setSearchParams(new URLSearchParams());
  };

  // sortBy/order luôn có giá trị nên không tính là "đang lọc": chỉ các tiêu chí thu hẹp
  // tập dữ liệu mới bật nút xoá lọc.
  const hasFilters = Boolean(
    applied.from || applied.to || applied.status || applied.publisherUserId,
  );
  const narrowedBeyondDate = Boolean(applied.status || applied.publisherUserId);
  const rangeLabel = hasFilters && (applied.from || applied.to)
    ? `${applied.from || "beginning"} → ${applied.to || "today"}`
    : "All time";

  const changePage = (nextPage) => {
    const next = new URLSearchParams(searchKey);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
  };

  const firstResult = ranking.data.totalItems
    ? (ranking.data.page - 1) * ranking.data.pageSize + 1
    : 0;
  const lastResult = Math.min(
    ranking.data.page * ranking.data.pageSize,
    ranking.data.totalItems,
  );
  const loading = summary.loading || ranking.loading || trend.loading;
  const error = summary.error || ranking.error || trend.error;

  const refetchAll = () => {
    summary.refetch();
    ranking.refetch();
    trend.refetch();
  };

  return (
    <div className={base.page}>
      <header className={base.pageHeader}>
        <div>
          <span className={base.eyebrow}>Overview</span>
          <h1>Revenue &amp; Products</h1>
        </div>
        <div className={base.headerActions}>
          <span className={base.totalBadge}>
            <MdOutlineInsights aria-hidden="true" />
            {loading ? "Loading" : rangeLabel}
          </span>
          <button
            type="button"
            className={base.secondaryButton}
            onClick={refetchAll}
            disabled={loading || !validFilters}
          >
            <MdRefresh aria-hidden="true" /> Refresh
          </button>
        </div>
      </header>

      <form className={base.filters} onSubmit={applyFilters} noValidate>
        <div className={base.filterHeading}>
          <div>
            <span>Filters</span>
          </div>
          {hasFilters ? (
            <button type="button" onClick={clearFilters}>
              Clear all
            </button>
          ) : null}
        </div>
        <div className={`${base.filterGrid} ${styles.filterGrid}`}>
          <label className={base.field}>
            <span>From</span>
            <input
              type="date"
              value={filters.from}
              onChange={(event) => updateFilter("from", event.target.value)}
            />
          </label>
          <label className={base.field}>
            <span>To</span>
            <input
              type="date"
              value={filters.to}
              onChange={(event) => updateFilter("to", event.target.value)}
            />
          </label>
          <label className={base.field}>
            <span>Chart interval</span>
            <select
              value={filters.bucket}
              onChange={(event) => updateFilter("bucket", event.target.value)}
            >
              {TIMESERIES_BUCKETS.map((bucket) => (
                <option key={bucket} value={bucket}>
                  {TIMESERIES_BUCKET_LABELS[bucket]}
                </option>
              ))}
            </select>
          </label>
          <label className={base.field}>
            <span>Rank by</span>
            <select
              value={filters.sortBy}
              onChange={(event) => updateFilter("sortBy", event.target.value)}
            >
              {TOP_PRODUCT_SORT_FIELDS.map((field) => (
                <option key={field} value={field}>
                  {TOP_PRODUCT_SORT_LABELS[field]}
                </option>
              ))}
            </select>
          </label>
          <label className={base.field}>
            <span>Direction</span>
            <select
              value={filters.order}
              onChange={(event) => updateFilter("order", event.target.value)}
            >
              <option value="desc">Highest first</option>
              <option value="asc">Lowest first</option>
            </select>
          </label>
          <label className={base.field}>
            <span>Product status</span>
            <select
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              <option value="">Any status</option>
              {PRODUCT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {titleCase(status)}
                </option>
              ))}
            </select>
          </label>
          <label className={base.field}>
            <span>Publisher UUID</span>
            <input
              value={filters.publisherUserId}
              onChange={(event) => updateFilter("publisherUserId", event.target.value)}
              placeholder="Filter the ranking by exact Publisher UUID"
            />
          </label>
          <button type="submit" className={base.primaryButton}>
            Apply filters
          </button>
        </div>
        {filterError || urlError ? (
          <p className={base.formError} role="alert">
            {filterError || urlError}
          </p>
        ) : null}
      </form>

      {error ? (
        <div className={base.statePanel} role="alert">
          <div className={base.stateIcon}>!</div>
          <h3>
            {error.status === 403
              ? "Administrator permission required"
              : "Unable to load revenue figures"}
          </h3>
          <p>{error.message}</p>
          {error.retryable ? (
            <button type="button" className={base.secondaryButton} onClick={refetchAll}>
              Try again
            </button>
          ) : null}
        </div>
      ) : !validFilters ? (
        <div className={base.statePanel}>
          <div className={base.stateIcon}>!</div>
          <h3>Invalid URL filters</h3>
          <p>{urlError}</p>
          <button type="button" className={base.secondaryButton} onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Khối này CHỈ nhận lọc ngày, còn bảng dưới nhận cả status và publisher. Hai
              khối trả lời hai câu khác nhau, nên phải nói ra: để hai con số tiền cạnh nhau
              mà không ghi phạm vi là mời người đọc trừ chúng cho nhau rồi kết luận sai. */}
          <div className={styles.sectionHeader}>
            <div>
              <span className={base.eyebrow}>Marketplace</span>
              <h2>Totals for {rangeLabel.toLowerCase()}</h2>
            </div>
            {narrowedBeyondDate ? (
              <span className={styles.scopeNote}>
                Date range only — ignores the status and publisher filters below
              </span>
            ) : null}
          </div>

          <section className={styles.kpiGrid} aria-live="polite">
            {summary.loading ? (
              Array.from({ length: 6 }, (_, index) => (
                <div key={index} className={`${styles.kpiCard} ${styles.kpiSkeleton}`} />
              ))
            ) : (
              <>
                <KpiCard
                  label="Revenue recognised"
                  value={formatVndAmount(summary.data.grossAmount)}
                  hint={`${summary.data.orderCount} paid orders`}
                  tone="primary"
                />
                <KpiCard
                  label="Marketplace commission"
                  value={formatVndAmount(summary.data.commissionAmount)}
                  hint={`${formatBps(summary.data.effectiveCommissionRateBps)} effective rate`}
                />
                <KpiCard
                  label="Publisher payout"
                  value={formatVndAmount(summary.data.publisherAmount)}
                  hint="Credited to publisher wallets"
                />
                <KpiCard
                  label="Average order"
                  value={formatVndAmount(summary.data.avgOrderValue)}
                  hint="Revenue ÷ paid orders"
                />
                <KpiCard
                  label="Distinct buyers"
                  value={summary.data.distinctBuyers}
                  hint={`${summary.data.distinctProducts} apps sold`}
                />
                <KpiCard
                  label="Earning publishers"
                  value={summary.data.distinctPublishers}
                  hint="Took at least one sale"
                />
              </>
            )}
          </section>

          <section className={styles.chartGrid}>
            <article className={styles.chartCard}>
              <header className={styles.chartHeader}>
                <div>
                  <span className={base.eyebrow}>Trend</span>
                  <h3>
                    {TIMESERIES_BUCKET_LABELS[applied.bucket]} revenue and commission
                  </h3>
                </div>
                {trend.data.timezone ? (
                  <small className={styles.chartNote}>
                    Buckets cut in {trend.data.timezone}
                  </small>
                ) : null}
              </header>
              {trend.loading ? (
                <div className={styles.chartSkeleton} aria-busy="true" />
              ) : trend.data.items.length === 0 ? (
                <p className={styles.chartEmpty}>No paid order in this range yet.</p>
              ) : (
                <RevenueTrendChart series={trend.data} />
              )}
            </article>

            <article className={styles.chartCard}>
              <header className={styles.chartHeader}>
                <div>
                  <span className={base.eyebrow}>Split</span>
                  <h3>Commission vs payout</h3>
                </div>
              </header>
              {summary.loading ? (
                <div className={styles.chartSkeleton} aria-busy="true" />
              ) : (
                <RevenueSplitDonut summary={summary.data} />
              )}
            </article>
          </section>

          <section className={base.directory} aria-live="polite">
            <div className={base.directoryHeader}>
              <div>
                <span className={base.eyebrow}>Ranking</span>
                <h2>
                  Apps by {TOP_PRODUCT_SORT_LABELS[applied.sortBy]?.toLowerCase()}
                  {narrowedBeyondDate ? " (filtered)" : ""}
                </h2>
              </div>
              {!ranking.loading ? (
                <span>
                  {firstResult}–{lastResult} of {ranking.data.totalItems}
                </span>
              ) : null}
            </div>

            {!ranking.loading && ranking.data.items.length > 0 ? (
              <div className={styles.rankingChart}>
                <TopProductsBarChart
                  items={ranking.data.items}
                  sortBy={applied.sortBy}
                />
              </div>
            ) : null}

            {ranking.loading ? (
              <div className={base.loadingState} aria-busy="true">
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className={base.skeletonRow} />
                ))}
                <span className={base.srOnly}>Loading the product ranking…</span>
              </div>
            ) : ranking.data.items.length === 0 ? (
              <div className={base.statePanel}>
                <div className={base.emptyIcon}>
                  <MdOutlineLeaderboard aria-hidden="true" />
                </div>
                <h3>No app sold in this range</h3>
                <p>
                  Only apps with at least one paid order appear here. Widen the date
                  range, or wait for the first sale.
                </p>
                {hasFilters ? (
                  <button
                    type="button"
                    className={base.secondaryButton}
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
            ) : (
              <div className={base.tableWrap}>
                <table className={`${base.table} ${styles.rankingTable}`}>
                  <thead>
                    <tr>
                      <th className={styles.rankCol}>#</th>
                      <th>App</th>
                      <th>Publisher</th>
                      <th className={styles.numeric}>Buyers</th>
                      <th className={styles.numeric}>Purchases</th>
                      <th className={styles.numeric}>Revenue</th>
                      <th className={styles.numeric}>Commission</th>
                      <th className={styles.numeric}>Payout</th>
                      <th>Last sale</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranking.data.items.map((row, index) => (
                      <tr key={row.productId}>
                        <td className={styles.rankCol}>
                          {firstResult + index}
                        </td>
                        <td>
                          <div className={styles.appCell}>
                            <strong>{row.productName ?? "Unnamed app"}</strong>
                            <small>
                              {row.slug ?? row.productId.slice(0, 8)}
                              {row.productStatus !== "ACTIVE" ? (
                                <span className={styles.statusFlag}>
                                  {titleCase(row.productStatus)}
                                </span>
                              ) : null}
                            </small>
                          </div>
                        </td>
                        <td>{row.publisher.username ?? "—"}</td>
                        <td className={styles.numeric}>{row.distinctBuyers}</td>
                        <td className={styles.numeric}>{row.orderCount}</td>
                        <td className={`${styles.numeric} ${styles.strong}`}>
                          {formatVndAmount(row.grossAmount)}
                        </td>
                        <td className={styles.numeric}>
                          {formatVndAmount(row.commissionAmount)}
                        </td>
                        <td className={styles.numeric}>
                          {formatVndAmount(row.publisherAmount)}
                        </td>
                        <td>{formatCommerceDate(row.lastPaidAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                  {/* Tổng của CẢ TẬP đã lọc, không phải của trang đang xem — nên nó
                      không bằng tổng các dòng ở trên khi có nhiều trang. */}
                  <tfoot>
                    <tr className={styles.totalsRow}>
                      <td />
                      <td>All {ranking.data.totalItems} apps in filter</td>
                      <td />
                      <td className={styles.numeric}>
                        {ranking.data.totals.distinctBuyers}
                      </td>
                      <td className={styles.numeric}>
                        {ranking.data.totals.orderCount}
                      </td>
                      <td className={`${styles.numeric} ${styles.strong}`}>
                        {formatVndAmount(ranking.data.totals.grossAmount)}
                      </td>
                      <td className={styles.numeric}>
                        {formatVndAmount(ranking.data.totals.commissionAmount)}
                      </td>
                      <td className={styles.numeric}>
                        {formatVndAmount(ranking.data.totals.publisherAmount)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {!ranking.loading && ranking.data.totalPages > 1 ? (
              <footer className={base.pagination}>
                <span>
                  Page {ranking.data.page} of {ranking.data.totalPages}
                </span>
                <div>
                  <button
                    type="button"
                    onClick={() => changePage(page - 1)}
                    disabled={page <= 1}
                    aria-label="Previous page"
                  >
                    <MdChevronLeft aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => changePage(page + 1)}
                    disabled={page >= ranking.data.totalPages}
                    aria-label="Next page"
                  >
                    <MdChevronRight aria-hidden="true" />
                  </button>
                </div>
              </footer>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
