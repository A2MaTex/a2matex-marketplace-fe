import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FiChevronLeft, FiChevronRight, FiFlag } from "react-icons/fi";
import axios from "@/lib/axios";
import { adminProductApi } from "@/features/admin/pages/product-governance/api/adminProductApi";
import { isUuid } from "@/features/marketplace/model/marketplaceContract";
import { publisherProductApi } from "@/features/publisher/pages/api/product/api";
import { listReceivedReports } from "./reportApi";
import ReportDetailDialog from "./ReportDetailDialog";
import { ReportStatus, ReportToast } from "./ReportFeedback";
import { formatReportDate, REPORT_STATUSES, reportDeadline, reportErrorMessage } from "./reportPresentation";
import useReportResource from "./useReportResource";
import styles from "./Reports.module.css";

const PAGE_SIZE = 10;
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
    <div className={styles.deadline}>
      <time dateTime={report.expiresAt}>{formatReportDate(report.expiresAt)}</time>
      {countdown ? <small className={countdown.urgent ? styles.deadlineUrgent : styles.muted}>{countdown.label}</small> : null}
    </div>
  );
}

export default function ReceivedReportsPage({ inbox }) {
  const admin = inbox === "admin";
  const path = `/${inbox}/reports`;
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
  const updateSearch = (changes, replace = false) => {
    const next = new URLSearchParams(search);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setSearch(next, { replace });
  };
  const detailLink = (reportId) => {
    const next = new URLSearchParams(search);
    next.set("reportId", reportId);
    return `${path}?${next.toString()}`;
  };
  const notification = toast ? <ReportToast message={toast} onClose={() => setToast(null)} /> : null;
  const columns = ["Reporter", ...(admin ? ["Report type"] : []), "Product", "Content", "Status", "Created at", "Response deadline", "Action"];

  return (
    <div className={styles.inboxPage}>
      <section className={styles.main} aria-labelledby="received-reports-title">
        <h1 id="received-reports-title">Reports</h1>
        <div className={styles.filters}>
          <label>Status
            <select value={status} onChange={(event) => updateSearch({ status: event.target.value, page: null })}>
              {Object.entries(REPORT_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              <option value="ALL">All statuses</option>
            </select>
          </label>
          {admin ? (
            <label>Report type
              <select value={scope} onChange={(event) => updateSearch({
                scope: event.target.value, page: null,
                ...(event.target.value === "SYSTEM" ? { productId: null } : {}),
              })}>
                <option value="">All report types</option>
                <option value="SYSTEM">System report</option>
                <option value="PRODUCT">Product report</option>
              </select>
            </label>
          ) : null}
          <label>Product
            <select value={selectedProduct}
              disabled={scope === "SYSTEM" || products.loading || !!products.error || !products.data?.length}
              onChange={(event) => updateSearch({ productId: event.target.value, page: null })}>
              <option value="">{products.loading ? "Loading products…" : "All products"}</option>
              {products.data?.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        </div>
        {products.error ? <p className={styles.fieldError} role="alert">
          {reportErrorMessage(products.error, "Unable to load the product filter.")}{" "}
          <button type="button" className={styles.textButton} onClick={products.refresh}>Retry products</button>
        </p> : null}
        {loading ? (
          <div className={styles.skeleton} role="status" aria-label="Loading reports">
            {[0, 1, 2].map((row) => <div key={row} />)}
          </div>
        ) : reports.error ? (
          <div className={styles.listState} role="alert">
            <p>{reportErrorMessage(reports.error, "Unable to load received reports.")}</p>
            <button type="button" className={styles.button} onClick={reports.refresh}>Try again</button>
          </div>
        ) : reports.data?.items.length ? (
          <div className={styles.tablePanel}>
            <table className={`${styles.table} ${styles.inboxTable}`} aria-label="Received reports">
              <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
              <tbody>{reports.data.items.map((row) => {
                const action = row.status === "PENDING" ? "Review" : "View details";
                return (
                  <tr key={row.id}>
                    <td data-label="Reporter">@{row.reporter.username}</td>
                    {admin ? <td data-label="Report type">{row.product ? "Product" : "System"}</td> : null}
                    <td data-label="Product">{row.product ? row.product.name ?? "Unnamed product" : "—"}</td>
                    <td data-label="Content"><span className={styles.preview}>{row.contentPreview}</span></td>
                    <td data-label="Status"><ReportStatus status={row.status} /></td>
                    <td data-label="Created at"><time dateTime={row.createdAt}>{formatReportDate(row.createdAt)}</time></td>
                    <td data-label="Response deadline"><Deadline report={row} now={now} /></td>
                    <td data-label="Action"><Link to={detailLink(row.id)} aria-label={`${action} for report ${row.id}`}>{action}</Link></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : (
          <div className={styles.listState}>
            <FiFlag aria-hidden="true" />
            <p>{page === 1 && status === "PENDING" && !scope && !selectedProduct ? "No pending reports." : "No reports match this page or filters."}</p>
            {page > 1 ? <button type="button" className={styles.button} onClick={() => updateSearch({ page: null })}>Back to first page</button> : null}
          </div>
        )}
        {!loading && !reports.error && reports.data?.items.length > 0 && reports.data.pagination.totalPages > 1 ? (
          <nav className={styles.pagination} aria-label="Report pages">
            <button type="button" className={styles.iconButton} aria-label="Previous page" disabled={page <= 1} onClick={() => updateSearch({ page: page > 2 ? page - 1 : null })}><FiChevronLeft /></button>
            <span>Page {page} of {reports.data.pagination.totalPages}</span>
            <button type="button" className={styles.iconButton} aria-label="Next page" disabled={page >= reports.data.pagination.totalPages} onClick={() => updateSearch({ page: page + 1 })}><FiChevronRight /></button>
          </nav>
        ) : null}
        {id ? <ReportDetailDialog key={id} id={id} inbox={inbox}
          onClose={() => updateSearch({ reportId: null }, true)}
          onAnswered={() => { setToast("Response submitted"); reports.refresh(); }}
          onChanged={reports.refresh} notification={notification} /> : notification}
      </section>
    </div>
  );
}
