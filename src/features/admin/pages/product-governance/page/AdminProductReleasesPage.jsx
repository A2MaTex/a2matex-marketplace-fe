import { useEffect, useMemo } from "react";
import { FiPackage, FiRefreshCw } from "react-icons/fi";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button, EmptyState, PageHeader, Table } from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { ErrorState, LoadingState, Pagination } from "../components/GovernanceState";
import { ProductFrame, ProductSubnav } from "../components/ProductFrame";
import StatusBadge from "../components/StatusBadge";
import { useAdminProduct, useAdminProductReleases } from "../hooks/useAdminProductGovernance";
import {
  readReleasePagination,
  releasePaginationToSearchParams,
} from "../model/adminProductContract";
import frame from "../../../components/layout/AdminPage.module.css";

const when = (value) => (value ? formatCommerceDate(value, { withTime: true }) : "—");

export default function AdminProductReleasesPage() {
  const { productId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const pagination = useMemo(
    () => readReleasePagination(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const query = useMemo(() => ({ page: pagination.page, limit: pagination.limit }), [pagination]);
  const product = useAdminProduct(productId);
  const releases = useAdminProductReleases(productId, { query });
  const listFrom = location.state?.productListFrom || "/admin/products";

  useEffect(() => {
    if (
      releases.loading ||
      releases.error ||
      pagination.page <= 1 ||
      releases.data.totalPages === 0 ||
      pagination.page <= releases.data.totalPages
    )
      return;
    setSearchParams(
      releasePaginationToSearchParams({ ...pagination, page: Math.max(releases.data.totalPages, 1) }),
      { replace: true },
    );
  }, [pagination, releases.data.totalPages, releases.error, releases.loading, setSearchParams]);

  if (product.loading || product.error) {
    return (
      <ProductFrame backTo={listFrom} backLabel="Product Releases">
        {product.error ? (
          <ErrorState error={product.error} onRetry={product.refetch} />
        ) : (
          <LoadingState label="Loading product…" />
        )}
      </ProductFrame>
    );
  }

  const openRelease = (release) =>
    navigate(`/admin/products/${productId}/releases/${release.id}`, {
      state: { from: `${location.pathname}${location.search}`, productListFrom: listFrom },
    });

  return (
    <ProductFrame backTo={listFrom} backLabel="Product Releases">
      <PageHeader
        title={product.data?.name || "Untitled product"}
        description="Every build of this product. Open a release to make it current or disable it."
        meta={<StatusBadge status={product.data?.status} />}
        actions={
          <Button
            variant="secondary"
            leftIcon={<FiRefreshCw />}
            onClick={releases.refetch}
            loading={releases.loading}
          >
            Refresh
          </Button>
        }
      />

      <ProductSubnav productId={productId} active="releases" listFrom={listFrom} />

      <div>
        <Table
          caption="Releases"
          loading={releases.loading}
          error={releases.error?.message}
          onRetry={releases.refetch}
          rows={releases.data.items}
          rowKey={(row) => row.id}
          onRowClick={openRelease}
          empty={<EmptyState icon={<FiPackage />} title="No releases" description="This product has not been built yet." />}
          columns={[
            {
              key: "version",
              header: "Version",
              render: (release) => (
                <span className={frame.stack}>
                  <strong className={frame.mono}>v{release.version || "?"}</strong>
                  {release.isCurrent ? <span className={frame.sub}>Current</span> : null}
                </span>
              ),
            },
            { key: "status", header: "Status", render: (release) => <StatusBadge status={release.status} /> },
            {
              key: "minimum",
              header: "Requires",
              render: (release) => (
                <span className={frame.stack}>
                  <span className={frame.sub}>Launcher {release.minimumLauncherVersion}</span>
                  <span className={frame.sub}>Runtime {release.minimumRuntimeVersion}</span>
                </span>
              ),
            },
            {
              key: "failure",
              header: "Build error",
              render: (release) =>
                release.buildFailureCode ? (
                  <span className={frame.mono}>{release.buildFailureCode}</span>
                ) : (
                  <span className={frame.sub}>—</span>
                ),
            },
            { key: "published", header: "Published", render: (release) => when(release.publishedAt) },
            {
              key: "submission",
              header: <span className="visually-hidden">Submission</span>,
              align: "right",
              render: (release) => (
                <Link
                  to={`/admin/submissions/${release.submissionId}`}
                  onClick={(event) => event.stopPropagation()}
                >
                  Submission
                </Link>
              ),
            },
          ]}
        />
        <Pagination
          page={releases.data.page}
          totalPages={releases.data.totalPages}
          totalItems={releases.data.totalItems}
          limit={releases.data.limit}
          onChange={(page) => setSearchParams(releasePaginationToSearchParams({ ...pagination, page }))}
        />
      </div>
    </ProductFrame>
  );
}
