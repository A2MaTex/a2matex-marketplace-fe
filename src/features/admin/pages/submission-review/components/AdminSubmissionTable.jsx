import { FiImage, FiInbox } from "react-icons/fi";
import { useLocation, useNavigate } from "react-router-dom";
import { EmptyState, Pagination, Table } from "@/common/components/ui";
import StaticImage from "@/features/publisher/pages/components/StaticImage";
import { formatAdminSubmissionDate } from "../model/adminSubmissionPresentation";
import { useAdminSubmissionReferences } from "../hooks/useAdminSubmissionReferences";
import ScanStatusBadge from "./ScanStatusBadge";
import ScanSummary from "./ScanSummary";
import SubmissionStatusBadge from "./SubmissionStatusBadge";
import frame from "../../../components/layout/AdminPage.module.css";

const ProductIcon = ({ item }) =>
  item.product.iconStaticId ? (
    <StaticImage
      staticId={item.product.iconStaticId}
      variant="small"
      alt=""
      className={frame.entityIcon}
    />
  ) : (
    <span className={frame.entityIcon} aria-hidden="true">
      <FiImage />
    </span>
  );

export default function AdminSubmissionTable({
  data,
  loading,
  error,
  onRetry,
  filtered,
  onPageChange,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const references = useAdminSubmissionReferences({
    userIds: data.items.map((item) => item.createdById),
  });
  const returnTo = `${location.pathname}${location.search}`;

  return (
    <>
      <Table
        caption="Submissions"
        loading={loading && data.items.length === 0}
        error={error?.message}
        onRetry={onRetry}
        rows={data.items}
        rowKey={(row) => row.id}
        onRowClick={(row) =>
          navigate(`/admin/submissions/${row.id}`, { state: { from: returnTo } })
        }
        empty={
          <EmptyState
            icon={<FiInbox />}
            title="No submissions"
            description={
              filtered
                ? "Nothing matches this status. Try another tab."
                : "Publishers have not submitted anything yet."
            }
          />
        }
        columns={[
          {
            key: "product",
            header: "Product",
            render: (item) => (
              <span className={frame.entity}>
                <ProductIcon item={item} />
                <span className={frame.stack}>
                  <strong>{item.product.name}</strong>
                  <span className={frame.sub}>{item.product.slug}</span>
                </span>
              </span>
            ),
          },
          { key: "version", header: "Version", mono: true, render: (item) => `v${item.requestedVersion}` },
          {
            key: "by",
            header: "Submitted by",
            render: (item) => {
              const user = references.users[item.createdById];
              return (
                <span className={frame.stack}>
                  <span>{user?.name ?? "…"}</span>
                  {user?.secondary ? <span className={frame.sub}>{user.secondary}</span> : null}
                </span>
              );
            },
          },
          { key: "status", header: "Review", render: (item) => <SubmissionStatusBadge status={item.status} /> },
          { key: "scan", header: "Scan", render: (item) => <ScanStatusBadge status={item.scanStatus} /> },
          { key: "findings", header: "Findings", render: (item) => <ScanSummary summary={item.scanSummary} compact /> },
          {
            key: "updated",
            header: "Updated",
            render: (item) => {
              const at = item.updatedAt ?? item.createdAt;
              return (
                <time dateTime={at} title={at}>
                  {formatAdminSubmissionDate(at)}
                </time>
              );
            },
          },
        ]}
      />
      {data.totalPages > 1 ? (
        <div className={frame.pagination}>
          <Pagination
            page={data.page}
            pageCount={data.totalPages}
            total={data.totalItems}
            pageSize={data.limit}
            onChange={onPageChange}
          />
        </div>
      ) : null}
    </>
  );
}
