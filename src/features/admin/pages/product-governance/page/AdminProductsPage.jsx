import { useEffect, useMemo } from "react";
import { FiBox, FiRefreshCw } from "react-icons/fi";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Button, EmptyState, PageHeader, Table, TabPanel, Tabs } from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { useAdminReleasedProducts } from "../hooks/useAdminProductGovernance";
import {
  PRODUCT_STATUSES,
  productFiltersToSearchParams,
  readAdminProductFilters,
} from "../model/adminProductContract";
import { Pagination } from "../components/GovernanceState";
import AdminProductImage from "../components/AdminProductImage";
import StatusBadge from "../components/StatusBadge";
import frame from "../../../components/layout/AdminPage.module.css";

const TAB_LABELS = { DRAFT: "Draft", ACTIVE: "Active", SUSPENDED: "Suspended", ARCHIVED: "Archived" };
const TABS = [
  { id: "ALL", label: "All" },
  ...PRODUCT_STATUSES.map((status) => ({ id: status, label: TAB_LABELS[status] ?? status })),
];

const publisherName = (product) =>
  product.publisher?.profile?.fullName || product.publisher?.user?.username || "Unknown publisher";

/** Admin: products that have at least one release, with suspend / release controls. */
export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const searchKey = searchParams.toString();
  const filters = useMemo(
    () => readAdminProductFilters(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const query = useMemo(
    () => ({
      ...(filters.status ? { status: filters.status } : {}),
      page: filters.page,
      limit: filters.limit,
    }),
    [filters],
  );
  const products = useAdminReleasedProducts({ query });
  const from = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (
      products.loading ||
      products.error ||
      filters.page <= 1 ||
      products.data.totalPages === 0 ||
      filters.page <= products.data.totalPages
    )
      return;
    setSearchParams(
      productFiltersToSearchParams({ ...filters, page: Math.max(products.data.totalPages, 1) }),
      { replace: true },
    );
  }, [filters, products.data.totalPages, products.error, products.loading, setSearchParams]);

  const activeTab = filters.status || "ALL";

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Product Releases"
          description="Products that have been built at least once. Open one to suspend it, switch its current release or disable a release."
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={products.refetch}
              loading={products.loading}
            >
              Refresh
            </Button>
          }
        />

        <div>
          <Tabs
            id="product-status"
            label="Product status"
            value={activeTab}
            onChange={(id) =>
              setSearchParams(
                productFiltersToSearchParams({ ...filters, status: id === "ALL" ? "" : id, page: 1 }),
              )
            }
            items={TABS}
          />
          <TabPanel tabsId="product-status" id={activeTab} className={frame.panel}>
            <Table
              caption="Products"
              loading={products.loading}
              error={products.error?.message}
              onRetry={products.refetch}
              rows={products.data.items}
              rowKey={(row) => row.id}
              onRowClick={(product) => navigate(`/admin/products/${product.id}`, { state: { from } })}
              empty={
                <EmptyState
                  icon={<FiBox />}
                  title="No products"
                  description={
                    filters.status
                      ? "No released product has this status."
                      : "No product has a release yet."
                  }
                />
              }
              columns={[
                {
                  key: "product",
                  header: "Product",
                  render: (product) => (
                    <span className={frame.entity}>
                      <AdminProductImage product={product} />
                      <span className={frame.stack}>
                        <strong>{product.name || "Untitled product"}</strong>
                        <span className={frame.sub}>{product.slug || product.id}</span>
                      </span>
                    </span>
                  ),
                },
                { key: "status", header: "Status", render: (product) => <StatusBadge status={product.status} /> },
                {
                  key: "publisher",
                  header: "Publisher",
                  render: (product) => (
                    <span className={frame.stack}>
                      <Link
                        to={`/admin/publishers/${product.publisherAccountId}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        {publisherName(product)}
                      </Link>
                      {product.publisher?.user?.username ? (
                        <span className={frame.sub}>@{product.publisher.user.username}</span>
                      ) : null}
                    </span>
                  ),
                },
                { key: "project", header: "Project", render: (product) => product.project.name || "Untitled project" },
                {
                  key: "release",
                  header: "Current release",
                  mono: true,
                  render: (product) =>
                    product.currentRelease ? (
                      `v${product.currentRelease.version}`
                    ) : (
                      <span className={frame.sub}>None</span>
                    ),
                },
                {
                  key: "updated",
                  header: "Updated",
                  render: (product) => formatCommerceDate(product.updatedAt, { withTime: true }),
                },
              ]}
            />
            <Pagination
              page={products.data.page}
              totalPages={products.data.totalPages}
              totalItems={products.data.totalItems}
              limit={products.data.limit}
              onChange={(page) => setSearchParams(productFiltersToSearchParams({ ...filters, page }))}
            />
          </TabPanel>
        </div>
      </div>
    </div>
  );
}
