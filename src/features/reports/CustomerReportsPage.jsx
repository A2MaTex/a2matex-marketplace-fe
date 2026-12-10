import { useCallback, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FiChevronLeft, FiChevronRight, FiFilePlus, FiFlag } from "react-icons/fi";
import hubStyles from "@/features/publisher/components/PublisherHubLayout/PublisherHubLayout.module.css";
import { listCustomerReports } from "./reportApi";
import ReportComposer from "./ReportComposer";
import ReportDetailDialog from "./ReportDetailDialog";
import { ReportStatus, ReportToast } from "./ReportFeedback";
import { formatReportDate, recipientLabel, reportErrorMessage, reportLink, REPORT_STATUSES } from "./reportPresentation";
import useReportResource, { useReportEligibility } from "./useReportResource";
import styles from "./Reports.module.css";

export function CustomerReportsLayout() {
  const navItemClass = ({ isActive }) =>
    isActive ? `${hubStyles.navItem} ${hubStyles.navItemActive}` : hubStyles.navItem;

  return (
    <div className={styles.page}>
      <aside className={`${hubStyles.sidebar} ${styles.sidebar}`}>
        <nav className={`${hubStyles.navigation} ${styles.sidebarNavigation}`} aria-label="Reports navigation">
          <div className={hubStyles.group}>
            <p className={hubStyles.groupLabel}>Reports</p>
            <div className={hubStyles.groupItems}>
              <NavLink to="/reports" end className={navItemClass}>
                <FiFlag aria-hidden="true" size={17} />
                <span>My reports</span>
              </NavLink>
              <NavLink to="/reports/create" className={navItemClass}>
                <FiFilePlus aria-hidden="true" size={17} />
                <span>Create system report</span>
              </NavLink>
            </div>
          </div>
        </nav>
      </aside>
      <Outlet />
    </div>
  );
}

export function CreateSystemReportPage() {
  const navigate = useNavigate();
  const eligibility = useReportEligibility(null);
  return (
    <section className={styles.main} aria-labelledby="create-system-report">
      <h1 id="create-system-report">Create system report</h1>
      <div className={styles.formPanel}>
        <ReportComposer eligibility={eligibility}
          onCancel={() => navigate("/reports")}
          onCreated={(report) => navigate(reportLink(report.id), { replace: true, state: { reportCreated: true } })}
        />
      </div>
    </section>
  );
}

const columns = ["Product", "Content", "Recipient", "Status", "Created at", "Action"];
const LIMIT = 10;

export default function CustomerReportsPage() {
  const [search, setSearch] = useSearchParams();
  const location = useLocation();
  const [toast, setToast] = useState(() => location.state?.reportCreated ? "Report submitted" : null);
  const pageNumber = Number(search.get("page"));
  const page = Number.isInteger(pageNumber) && pageNumber > 0 && pageNumber <= 1_000_000 ? pageNumber : 1;
  const status = Object.hasOwn(REPORT_STATUSES, search.get("status")) ? search.get("status") : "";
  const scope = ["SYSTEM", "PRODUCT"].includes(search.get("scope")) ? search.get("scope") : "";
  const recipient = ["ADMIN", "PUBLISHER"].includes(search.get("receiverType")) ? search.get("receiverType") : "";
  const id = search.get("reportId");
  const load = useCallback((signal) => listCustomerReports({
    page, limit: LIMIT, status: status || undefined, scope: scope || undefined, receiverType: recipient || undefined,
  }, signal), [page, status, scope, recipient]);
  const { data, loading, error, refresh } = useReportResource(
    JSON.stringify([page, status, scope, recipient]), load,
  );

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
    return `/reports?${next.toString()}`;
  };

  const notification = toast ? <ReportToast message={toast} onClose={() => setToast(null)} /> : null;

  return (
    <section className={styles.main} aria-labelledby="my-reports">
      <h1 id="my-reports">My reports</h1>
      <div className={styles.filters}>
        <label>Status
          <select value={status} onChange={(event) => updateSearch({ status: event.target.value, page: null })}>
            <option value="">All statuses</option>
            {Object.entries(REPORT_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Report type
          <select value={scope} onChange={(event) => updateSearch({ scope: event.target.value, page: null })}>
            <option value="">All report types</option>
            <option value="SYSTEM">System report</option>
            <option value="PRODUCT">Product report</option>
          </select>
        </label>
        <label>Recipient
          <select value={recipient} onChange={(event) => updateSearch({ receiverType: event.target.value, page: null })}>
            <option value="">All recipients</option>
            <option value="ADMIN">Admin</option>
            <option value="PUBLISHER">Publisher</option>
          </select>
        </label>
      </div>
      {loading ? (
        <div className={styles.skeleton} role="status" aria-label="Loading reports">
          {[0, 1, 2, 3].map((row) => <div key={row} />)}
        </div>
      ) : null}
      {error ? (
        <div className={styles.listState} role="alert">
          <p>{reportErrorMessage(error, "Unable to load your reports.")}</p>
          <button type="button" className={styles.button} onClick={refresh}>Try again</button>
        </div>
      ) : null}
      {data && !loading && !error ? (
        data.items.length ? (
          <div className={styles.tablePanel}>
            <table className={styles.table} aria-label="My reports">
              <thead><tr>{columns.map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id}>
                    <td data-label="Product">{row.product ? row.product.name ?? "Product report" : "System report"}</td>
                    <td data-label="Content"><span className={styles.preview}>{row.contentPreview}</span></td>
                    <td data-label="Recipient">{recipientLabel(row.receiver)}</td>
                    <td data-label="Status"><ReportStatus status={row.status} /></td>
                    <td data-label="Created at"><time dateTime={row.createdAt}>{formatReportDate(row.createdAt)}</time></td>
                    <td data-label="Action"><Link to={detailLink(row.id)} aria-label={`View details for report ${row.id}`}>View details</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.listState}>
            <FiFlag aria-hidden="true" />
            <p>{status || scope || recipient ? "No reports match these filters." : page > 1 ? "No reports on this page." : "You haven’t submitted a report yet."}</p>
            {page > 1 ? <button type="button" className={styles.button} onClick={() => updateSearch({ page: null })}>Back to first page</button>
              : !status && !scope && !recipient ? <Link to="/reports/create">Create system report</Link> : null}
          </div>
        )
      ) : null}
      {data && !loading && !error && data.pagination.totalPages > 1 && data.items.length ? (
        <nav className={styles.pagination} aria-label="Report pages">
          <button type="button" className={styles.iconButton} aria-label="Previous page" disabled={page <= 1} onClick={() => updateSearch({ page: page - 1 })}><FiChevronLeft /></button>
          <span>Page {page} of {data.pagination.totalPages}</span>
          <button type="button" className={styles.iconButton} aria-label="Next page" disabled={page >= data.pagination.totalPages} onClick={() => updateSearch({ page: page + 1 })}><FiChevronRight /></button>
        </nav>
      ) : null}
      {id ? <ReportDetailDialog key={id} id={id} onClose={() => updateSearch({ reportId: null }, true)}
        onWithdrawn={() => { setToast("Report withdrawn"); refresh(); }}
        onChanged={refresh}
        notification={notification} /> : notification}
    </section>
  );
}
