import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiFlag, FiRefreshCw } from "react-icons/fi";
import axios from "@/lib/axios";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  FormField,
  PageHeader,
  Pagination,
  Select,
  Table,
  TabPanel,
  Tabs,
} from "@/common/components/ui";
import adminFrame from "@/features/admin/components/layout/AdminPage.module.css";
import work from "@/features/publisher/pages/PublisherWorkPage.module.css";
import { adminProductApi } from "@/features/admin/pages/product-governance/api/adminProductApi";
import { isUuid } from "@/features/marketplace/model/marketplaceContract";
import { publisherProductApi } from "@/features/publisher/pages/api/product/api";
import { listReceivedReports } from "./reportApi";
import ReportDetailDialog from "./ReportDetailDialog";
import { ReportToast } from "./ReportFeedback";
import { formatReportDate, REPORT_STATUSES, reportDeadline, reportErrorMessage } from "./reportPresentation";
import useReportResource from "./useReportResource";
import styles from "./Reports.module.css";

const PAGE_SIZE = 10;

const STATUS_TONES = { PENDING: "warning", ANSWERED: "success", REJECTED: "danger", CANCELLED: "neutral" };
const STATUS_TABS = [
  ...Object.entries(REPORT_STATUSES).map(([id, label]) => ({ id, label })),
  { id: "ALL", label: "All" },
];
const SCOPE_OPTIONS = [
  { value: "", label: "All report types" },
  { value: "SYSTEM", label: "System report" },
  { value: "PRODUCT", label: "Product report" },
];
const PRODUCTS_PER_PAGE = 100;

async function getProductOptions(inbox, signal) {
  let accountId;
  if (inbox === "publisher") {
    const { data } = await axios.get("/publishers/me", { signal });
    accountId = data.data.publisherAccount?.id;
    if (!accountId) return [];
  }
  const options = new Map();
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page += 1) {
    const params = { page, limit: PRODUCTS_PER_PAGE };
    const response = inbox === "admin"
      ? await adminProductApi.list({ params, signal })
      : await publisherProductApi.getProducts({ ...params, signal });
    const { items, totalPages: pages } = response.data.data;
    totalPages = pages;
    for (const item of items) {
      // A user with both roles may receive the unrestricted catalogue from /products.
      if (inbox === "admin" || item.publisherAccountId === accountId) {
        options.set(item.id, item.name ?? item.project?.name ?? "Unnamed product");
      }
    }
  }
  return [...options].sort((a, b) => a[1].localeCompare(b[1]));
}

function Deadline({ report, now }) {
  const countdown = report.status === "PENDING" ? reportDeadline(report.expiresAt, now) : null;
  return (
    <span className={styles.cellStack}>
      <time dateTime={report.expiresAt}>{formatReportDate(report.expiresAt)}</time>
      {countdown ? (
        <span className={countdown.urgent ? styles.cellUrgent : styles.cellSub}>{countdown.label}</span>
      ) : null}
    </span>
  );
}

function ReportStatusBadge({ status }) {
  return (
    <Badge tone={STATUS_TONES[status] ?? "neutral"} dot>
      {REPORT_STATUSES[status] ?? status}
    </Badge>
  );
}

export default function ReceivedReportsPage({ inbox }) {
  const admin = inbox === "admin";
  const [search, setSearch] = useSearchParams();
  const [toast, setToast] = useState(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const pageNumber = Number(search.get("page"));
  const page = Number.isInteger(pageNumber) && pageNumber > 0 && pageNumber <= 1_000_000 ? pageNumber : 1;
  const statusParam = search.get("status");
  const status = statusParam === "ALL" || Object.hasOwn(REPORT_STATUSES, statusParam) ? statusParam : "PENDING";
  const scopeParam = search.get("scope");
  const scope = admin && ["SYSTEM", "PRODUCT"].includes(scopeParam) ? scopeParam : "";
  const rawProduct = search.get("productId");
  const productFilter = scope !== "SYSTEM" && isUuid(rawProduct) ? rawProduct.toLowerCase() : "";
  const id = search.get("reportId");
  const loadProducts = useCallback((signal) => getProductOptions(inbox, signal), [inbox]);
  const products = useReportResource(inbox, loadProducts);
  const selectedProduct = products.data?.some(([productId]) => productId === productFilter) ? productFilter : "";
  const loadReports = useCallback((signal) => listReceivedReports(inbox, {
    page, limit: PAGE_SIZE, status: status === "ALL" ? undefined : status,
    scope: scope || undefined, productId: selectedProduct || undefined,
  }, signal), [inbox, page, status, scope, selectedProduct]);
  const waitForProduct = !!productFilter && products.loading && !products.data;
  const reports = useReportResource(waitForProduct ? null : JSON.stringify([inbox, page, status, scope, selectedProduct]), loadReports);
  const loading = waitForProduct || reports.loading;
  const rows = reports.data?.items ?? [];
  const pagination = reports.data?.pagination;
  const totalPages = pagination?.totalPages ?? 0;
  const totalItems = pagination?.totalItems ?? pagination?.total;

  const updateSearch = (changes, replace = false) => {
    const next = new URLSearchParams(search);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setSearch(next, { replace });
  };
  const notification = toast ? <ReportToast message={toast} onClose={() => setToast(null)} /> : null;
  const filtered = status !== "PENDING" || !!scope || !!selectedProduct;

  const columns = [
    {
      key: "reporter",
      header: "Reporter",
      render: (row) => <strong>@{row.reporter.username}</strong>,
    },
    ...(admin
      ? [{ key: "scope", header: "Report type", render: (row) => (row.product ? "Product" : "System") }]
      : []),
    {
      key: "product",
      header: "Product",
      render: (row) =>
        row.product ? row.product.name ?? "Unnamed product" : <span className={styles.cellSub}>—</span>,
    },
    {
      key: "content",
      header: "Content",
      render: (row) => <span className={styles.preview}>{row.contentPreview}</span>,
    },
    { key: "status", header: "Status", render: (row) => <ReportStatusBadge status={row.status} /> },
    {
      key: "created",
      header: "Created at",
      render: (row) => <time dateTime={row.createdAt}>{formatReportDate(row.createdAt)}</time>,
    },
    { key: "deadline", header: "Response deadline", render: (row) => <Deadline report={row} now={now} /> },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (row) => (
        <Button
          size="sm"
          variant={row.status === "PENDING" ? "primary" : "secondary"}
          aria-label={`${row.status === "PENDING" ? "Review" : "View details"} for report ${row.id}`}
          onClick={(event) => {
            event.stopPropagation();
            updateSearch({ reportId: row.id });
          }}
        >
          {row.status === "PENDING" ? "Review" : "View"}
        </Button>
      ),
    },
  ];

  const refreshAll = () => {
    reports.refresh();
    if (products.error) products.refresh();
  };
  const productDisabled = scope === "SYSTEM" || products.loading || !!products.error || !products.data?.length;
  const productOptions = (
    <>
      <option value="">{products.loading ? "Loading products…" : "All products"}</option>
      {products.data?.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
    </>
  );
  const changeStatus = (next) => updateSearch({ status: next === "PENDING" ? null : next, page: null });

  const productsAlert = products.error ? (
    <Alert
      tone="danger"
      action={<Button size="sm" variant="secondary" onClick={products.refresh}>Retry products</Button>}
    >
      {reportErrorMessage(products.error, "Unable to load the product filter.")}
    </Alert>
  ) : null;

  const table = (
    <Table
      caption="Received reports"
      loading={loading}
      error={reports.error ? reportErrorMessage(reports.error, "Unable to load received reports.") : undefined}
      onRetry={reports.refresh}
      rows={rows}
      rowKey={(row) => row.id}
      onRowClick={(row) => updateSearch({ reportId: row.id })}
      empty={
        <EmptyState
          icon={<FiFlag />}
          title={filtered || page > 1 ? "No matching reports" : "No pending reports"}
          description={
            page > 1
              ? "This page is empty."
              : filtered
                ? "No report matches these filters."
                : "New reports that need a response will appear here."
          }
          action={
            page > 1 ? (
              <Button variant="secondary" onClick={() => updateSearch({ page: null })}>
                Back to first page
              </Button>
            ) : null
          }
        />
      }
      columns={columns}
    />
  );

  const pager = !loading && !reports.error && rows.length > 0 && totalPages > 1 ? (
    <div className={styles.kitPagination}>
      <Pagination
        page={page}
        pageCount={totalPages}
        total={totalItems}
        pageSize={totalItems != null ? PAGE_SIZE : undefined}
        onChange={(next) => updateSearch({ page: next > 1 ? next : null })}
      />
    </div>
  ) : null;

  const dialog = id ? (
    <ReportDetailDialog
      key={id}
      id={id}
      inbox={inbox}
      onClose={() => updateSearch({ reportId: null }, true)}
      onAnswered={() => { setToast("Response submitted"); reports.refresh(); }}
      onChanged={reports.refresh}
      notification={notification}
    />
  ) : notification;

  // Publisher Hub: the full-bleed Submissions & Scans frame (header bar, filter toolbar, body).
  if (!admin) {
    return (
      <div className={`${work.page} publisher-surface-flat`}>
        <header className={work.pageHeader}>
          <div>
            <p className={work.eyebrow}>Customer feedback</p>
            <h1>Reports</h1>
            <span>Reports customers sent about your products. Respond before the deadline or they are rejected automatically.</span>
          </div>
          <div className={work.headerActions}>
            <button type="button" className={work.secondaryButton} onClick={refreshAll} disabled={loading}>
              <FiRefreshCw aria-hidden="true" /> Refresh
            </button>
          </div>
        </header>

        <section className={work.toolbar} aria-label="Report filters">
          <div className={work.filters}>
            {STATUS_TABS.map((tab) => (
              <button
                type="button"
                key={tab.id}
                className={status === tab.id ? work.filterActive : ""}
                aria-pressed={status === tab.id}
                onClick={() => changeStatus(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <label className={`${work.toolbarField} ${work.toolbarEnd}`}>
            <span>Product</span>
            <select
              value={selectedProduct}
              disabled={productDisabled}
              onChange={(event) => updateSearch({ productId: event.target.value, page: null })}
            >
              {productOptions}
            </select>
          </label>
        </section>

        <div className={work.body}>
          {productsAlert}
          {table}
          {pager}
        </div>
        {dialog}
      </div>
    );
  }

  return (
    <div className={adminFrame.page}>
      <div className={adminFrame.inner}>
        <PageHeader
          title="Reports"
          description="System and product reports sent to the admin team. Open one to read the details and respond before its deadline."
          actions={
            <Button variant="secondary" leftIcon={<FiRefreshCw />} onClick={refreshAll} loading={loading}>
              Refresh
            </Button>
          }
        />

        <div>
          <Tabs
            id="report-status"
            label="Report status"
            value={status}
            onChange={changeStatus}
            items={STATUS_TABS}
          />
          <TabPanel tabsId="report-status" id={status} className={styles.kitPanel}>
            <div className={styles.kitToolbar}>
              <FormField label="Report type">
                <Select
                  value={scope}
                  options={SCOPE_OPTIONS}
                  onChange={(event) => updateSearch({
                    scope: event.target.value, page: null,
                    ...(event.target.value === "SYSTEM" ? { productId: null } : {}),
                  })}
                />
              </FormField>
              <FormField label="Product">
                <Select
                  value={selectedProduct}
                  disabled={productDisabled}
                  onChange={(event) => updateSearch({ productId: event.target.value, page: null })}
                >
                  {productOptions}
                </Select>
              </FormField>
              {scope || selectedProduct ? (
                <Button variant="ghost" onClick={() => updateSearch({ scope: null, productId: null, page: null })}>
                  Clear filters
                </Button>
              ) : null}
            </div>
            {productsAlert}
            {table}
            {pager}
          </TabPanel>
        </div>
        {dialog}
      </div>
    </div>
  );
}
