import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiBarChart2, FiRefreshCw } from "react-icons/fi";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  StatCard,
  TextField,
} from "@/common/components/ui";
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
import { formatBps } from "./components/chartTheme";
import frame from "../../components/layout/AdminPage.module.css";
import styles from "./AdminAnalyticsPage.module.css";

const positivePage = (value) => {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

const titleCase = (value) =>
  value.charAt(0) + value.slice(1).toLowerCase();

const BUCKET_OPTIONS = TIMESERIES_BUCKETS.map((bucket) => ({
  value: bucket,
  label: TIMESERIES_BUCKET_LABELS[bucket],
}));
const SORT_OPTIONS = TOP_PRODUCT_SORT_FIELDS.map((field) => ({
  value: field,
  label: TOP_PRODUCT_SORT_LABELS[field],
}));
const ORDER_OPTIONS = [
  { value: "desc", label: "Highest first" },
  { value: "asc", label: "Lowest first" },
];
const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  ...PRODUCT_STATUSES.map((status) => ({ value: status, label: titleCase(status) })),
];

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
  const loading = summary.loading || ranking.loading || trend.loading;
  const error = summary.error || ranking.error || trend.error;

  const refetchAll = () => {
    summary.refetch();
    ranking.refetch();
    trend.refetch();
  };

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Revenue & products"
          description="Paid orders, the marketplace's commission and what publishers earned."
          meta={<span className={frame.sub}>{rangeLabel}</span>}
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={refetchAll}
              loading={loading}
              disabled={!validFilters}
            >
              Refresh
            </Button>
          }
        />

        <form className={styles.filters} onSubmit={applyFilters} noValidate>
          <FormField label="From">
            <Input type="date" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} />
          </FormField>
          <FormField label="To">
            <Input type="date" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} />
          </FormField>
          <FormField label="Chart interval">
            <Select
              value={filters.bucket}
              options={BUCKET_OPTIONS}
              onChange={(event) => updateFilter("bucket", event.target.value)}
            />
          </FormField>
          <FormField label="Rank by">
            <Select
              value={filters.sortBy}
              options={SORT_OPTIONS}
              onChange={(event) => updateFilter("sortBy", event.target.value)}
            />
          </FormField>
          <FormField label="Order">
            <Select
              value={filters.order}
              options={ORDER_OPTIONS}
              onChange={(event) => updateFilter("order", event.target.value)}
            />
          </FormField>
          <FormField label="Product status">
            <Select
              value={filters.status}
              options={STATUS_OPTIONS}
              onChange={(event) => updateFilter("status", event.target.value)}
            />
          </FormField>
          <TextField
            label="Publisher ID"
            value={filters.publisherUserId}
            onChange={(event) => updateFilter("publisherUserId", event.target.value)}
            placeholder="Full publisher ID"
          />
          <div className={styles.filterActions}>
            <Button type="submit">Apply</Button>
            {hasFilters ? (
              <Button variant="ghost" onClick={clearFilters}>
                Clear
              </Button>
            ) : null}
          </div>
        </form>

        {filterError || urlError ? (
          <Alert
            tone="danger"
            action={
              urlError && !filterError ? (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null
            }
          >
            {filterError || urlError}
          </Alert>
        ) : null}

        {error ? (
          <ErrorState
            title={error.status === 403 ? "Permission required" : "Unable to load revenue figures"}
            message={error.message}
            onRetry={error.retryable ? refetchAll : undefined}
          />
        ) : !validFilters ? null : (
          <>
            {/* The totals take only the date range; the ranking also takes status and
                publisher. Say so, or readers subtract one from the other. */}
            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={frame.sectionTitle}>Totals for {rangeLabel.toLowerCase()}</h2>
                {narrowedBeyondDate ? (
                  <span className={frame.sub}>Date range only. The status and publisher filters apply to the ranking.</span>
                ) : null}
              </div>
              <div className={styles.kpis}>
                <StatCard
                  loading={summary.loading}
                  label="Revenue"
                  value={formatVndAmount(summary.data.grossAmount)}
                  hint={`${summary.data.orderCount} paid orders`}
                />
                <StatCard
                  loading={summary.loading}
                  label="Marketplace commission"
                  value={formatVndAmount(summary.data.commissionAmount)}
                  hint={`${formatBps(summary.data.effectiveCommissionRateBps)} effective rate`}
                />
                <StatCard
                  loading={summary.loading}
                  label="Publisher earnings"
                  value={formatVndAmount(summary.data.publisherAmount)}
                  hint="Credited to publisher wallets"
                />
                <StatCard
                  loading={summary.loading}
                  label="Average order"
                  value={formatVndAmount(summary.data.avgOrderValue)}
                  hint="Revenue ÷ paid orders"
                />
                <StatCard
                  loading={summary.loading}
                  label="Buyers"
                  value={summary.data.distinctBuyers}
                  hint={`${summary.data.distinctProducts} apps sold`}
                />
                <StatCard
                  loading={summary.loading}
                  label="Earning publishers"
                  value={summary.data.distinctPublishers}
                  hint="Made at least one sale"
                />
              </div>
            </section>

            <div className={styles.charts}>
              <Card
                title={`${TIMESERIES_BUCKET_LABELS[applied.bucket]} revenue and commission`}
                actions={trend.data.timezone ? <span className={frame.sub}>{trend.data.timezone}</span> : null}
              >
                {trend.loading ? (
                  <Skeleton height={220} />
                ) : trend.data.items.length === 0 ? (
                  <EmptyState compact title="No paid orders" description="Nothing was sold in this range." />
                ) : (
                  <RevenueTrendChart series={trend.data} />
                )}
              </Card>
              <Card title="Commission vs earnings">
                {summary.loading ? <Skeleton height={220} /> : <RevenueSplitDonut summary={summary.data} />}
              </Card>
            </div>

            <Card
              padding="none"
              title={`Apps by ${TOP_PRODUCT_SORT_LABELS[applied.sortBy]?.toLowerCase()}${narrowedBeyondDate ? " (filtered)" : ""}`}
              className={styles.rankingCard}
            >
              {ranking.loading ? (
                <div className={styles.rankingBody}>
                  <Skeleton height={180} />
                </div>
              ) : ranking.data.items.length === 0 ? (
                <EmptyState
                  icon={<FiBarChart2 />}
                  title="No app sold in this range"
                  description="Only apps with at least one paid order appear here."
                  action={
                    hasFilters ? (
                      <Button variant="secondary" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : null
                  }
                />
              ) : (
                <>
                  {/* The bar chart draws only the rows on this page, so it lives with the table. */}
                  <div className={styles.rankingBody}>
                    <TopProductsBarChart items={ranking.data.items} sortBy={applied.sortBy} />
                  </div>
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th className={styles.rank}>#</th>
                          <th>App</th>
                          <th>Publisher</th>
                          <th className={styles.num}>Buyers</th>
                          <th className={styles.num}>Purchases</th>
                          <th className={styles.num}>Revenue</th>
                          <th className={styles.num}>Commission</th>
                          <th className={styles.num}>Earnings</th>
                          <th>Last sale</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ranking.data.items.map((row, index) => (
                          <tr key={row.productId}>
                            <td className={styles.rank}>{firstResult + index}</td>
                            <td>
                              <span className={frame.stack}>
                                <strong>{row.productName ?? "Unnamed app"}</strong>
                                <span className={frame.badges}>
                                  <span className={frame.sub}>{row.slug ?? row.productId.slice(0, 8)}</span>
                                  {row.productStatus !== "ACTIVE" ? (
                                    <Badge tone="warning">{titleCase(row.productStatus)}</Badge>
                                  ) : null}
                                </span>
                              </span>
                            </td>
                            <td>{row.publisher.username ?? "—"}</td>
                            <td className={styles.num}>{row.distinctBuyers}</td>
                            <td className={styles.num}>{row.orderCount}</td>
                            <td className={`${styles.num} ${styles.strong}`}>{formatVndAmount(row.grossAmount)}</td>
                            <td className={styles.num}>{formatVndAmount(row.commissionAmount)}</td>
                            <td className={styles.num}>{formatVndAmount(row.publisherAmount)}</td>
                            <td>{formatCommerceDate(row.lastPaidAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                      {/* Totals of the whole filtered set, not this page. */}
                      <tfoot>
                        <tr>
                          <td />
                          <td>All {ranking.data.totalItems} apps</td>
                          <td />
                          <td className={styles.num}>{ranking.data.totals.distinctBuyers}</td>
                          <td className={styles.num}>{ranking.data.totals.orderCount}</td>
                          <td className={`${styles.num} ${styles.strong}`}>
                            {formatVndAmount(ranking.data.totals.grossAmount)}
                          </td>
                          <td className={styles.num}>{formatVndAmount(ranking.data.totals.commissionAmount)}</td>
                          <td className={styles.num}>{formatVndAmount(ranking.data.totals.publisherAmount)}</td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  {ranking.data.totalPages > 1 ? (
                    <div className={styles.rankingFoot}>
                      <Pagination
                        page={ranking.data.page}
                        pageCount={ranking.data.totalPages}
                        total={ranking.data.totalItems}
                        pageSize={ranking.data.pageSize}
                        onChange={changePage}
                      />
                    </div>
                  ) : null}
                </>
              )}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
