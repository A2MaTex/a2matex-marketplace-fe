import { useEffect, useMemo, useState } from "react";
import { FiKey, FiPlus, FiRefreshCw } from "react-icons/fi";
import { useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  EmptyState,
  PageHeader,
  Pagination,
  Table,
  TextField,
  useToast,
} from "@/common/components/ui";
import { isCommerceUuid } from "@/features/commerce/model/commerceContract";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { buildAdminEntitlementQuery } from "./model/adminEntitlementRequest";
import { useAdminEntitlements } from "./hooks/useAdminEntitlements";
import { useAdminEntitlementReferences } from "./hooks/useAdminEntitlementReferences";
import AdminEntitlementStatus from "./components/AdminEntitlementStatus";
import EntitlementDetailDrawer from "./components/EntitlementDetailDrawer";
import GrantEntitlementDialog from "./components/GrantEntitlementDialog";
import RevokeEntitlementDialog from "./components/RevokeEntitlementDialog";
import frame from "../../components/layout/AdminPage.module.css";
import styles from "./EntitlementManagementPage.module.css";

const PAGE_SIZE = 20;
const positivePage = (value) => {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

const referenceName = (reference, kind) => {
  if (reference?.status === "loading") return "…";
  return reference?.name || `Unknown ${kind}`;
};

function Reference({ reference, kind }) {
  return (
    <span className={frame.stack}>
      <strong>{referenceName(reference, kind)}</strong>
      {reference?.secondary ? <span className={frame.sub}>{reference.secondary}</span> : null}
    </span>
  );
}

/** Admin: who has access to which product, and grant or revoke it. */
export default function EntitlementManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const searchKey = searchParams.toString();
  const page = positivePage(searchParams.get("page"));
  const customerId = searchParams.get("customerId") ?? "";
  const productId = searchParams.get("productId") ?? "";
  const [filters, setFilters] = useState({ customerId, productId });
  const [syncedKey, setSyncedKey] = useState(`${customerId}|${productId}`);
  const [filterError, setFilterError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [grantOpen, setGrantOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState(null);

  // Keep the form in step with the URL (back/forward, clear).
  if (syncedKey !== `${customerId}|${productId}`) {
    setSyncedKey(`${customerId}|${productId}`);
    setFilters({ customerId, productId });
  }

  const validFilters =
    (!customerId || isCommerceUuid(customerId)) && (!productId || isCommerceUuid(productId));
  const query = useMemo(
    () =>
      buildAdminEntitlementQuery({
        page,
        limit: PAGE_SIZE,
        customerId: validFilters ? customerId : undefined,
        productId: validFilters ? productId : undefined,
      }),
    [customerId, page, productId, validFilters],
  );
  const entitlements = useAdminEntitlements({ query, enabled: validFilters });
  const references = useAdminEntitlementReferences(entitlements.data.items);

  useEffect(() => {
    if (
      entitlements.loading ||
      entitlements.error ||
      page <= 1 ||
      (entitlements.data.totalPages > 0 && page <= entitlements.data.totalPages)
    ) {
      return;
    }
    const next = new URLSearchParams(searchKey);
    const lastPage = Math.max(entitlements.data.totalPages, 1);
    if (lastPage > 1) next.set("page", String(lastPage));
    else next.delete("page");
    setSearchParams(next, { replace: true });
  }, [entitlements.data.totalPages, entitlements.error, entitlements.loading, page, searchKey, setSearchParams]);

  const applyFilters = (event) => {
    event.preventDefault();
    const nextCustomerId = filters.customerId.trim();
    const nextProductId = filters.productId.trim();
    if (nextCustomerId && !isCommerceUuid(nextCustomerId)) {
      setFilterError({ field: "customerId", message: "Enter a full customer ID." });
      return;
    }
    if (nextProductId && !isCommerceUuid(nextProductId)) {
      setFilterError({ field: "productId", message: "Enter a full product ID." });
      return;
    }
    const next = new URLSearchParams();
    if (nextCustomerId) next.set("customerId", nextCustomerId);
    if (nextProductId) next.set("productId", nextProductId);
    setFilterError(null);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setFilters({ customerId: "", productId: "" });
    setFilterError(null);
    setSearchParams(new URLSearchParams());
  };

  const changePage = (nextPage) => {
    const next = new URLSearchParams(searchKey);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
  };

  const refreshAll = () => {
    entitlements.refetch();
    references.refetch();
  };

  const done = (title, body) => {
    setGrantOpen(false);
    setRevokeTarget(null);
    setSelected(null);
    refreshAll();
    toast.success(title, body);
  };

  const needsCheck = (body) => {
    refreshAll();
    toast.info("Check the result", body);
  };

  const hasFilters = Boolean(customerId || productId);
  const setFilter = (field) => (event) => {
    setFilters((current) => ({ ...current, [field]: event.target.value }));
    setFilterError(null);
  };

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Entitlements"
          description="Who can use which product. Grant access without a purchase, or revoke it."
          actions={
            <>
              <Button
                variant="secondary"
                leftIcon={<FiRefreshCw />}
                onClick={refreshAll}
                loading={entitlements.loading}
                disabled={!validFilters}
              >
                Refresh
              </Button>
              <Button leftIcon={<FiPlus />} onClick={() => setGrantOpen(true)}>
                Grant access
              </Button>
            </>
          }
        />

        <form className={styles.filters} onSubmit={applyFilters} noValidate>
          <TextField
            label="Customer ID"
            value={filters.customerId}
            onChange={setFilter("customerId")}
            placeholder="Full customer ID"
            error={filterError?.field === "customerId" ? filterError.message : undefined}
          />
          <TextField
            label="Product ID"
            value={filters.productId}
            onChange={setFilter("productId")}
            placeholder="Full product ID"
            error={filterError?.field === "productId" ? filterError.message : undefined}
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

        {!validFilters ? (
          <Alert
            tone="danger"
            title="The link has a broken filter"
            action={
              <Button size="sm" variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          >
            A customer or product ID in the address is not valid.
          </Alert>
        ) : null}

        <div>
          <Table
            caption="Entitlements"
            loading={entitlements.loading}
            error={entitlements.error?.message}
            onRetry={entitlements.error?.retryable ? entitlements.refetch : undefined}
            rows={validFilters ? entitlements.data.items : []}
            rowKey={(row) => row.id}
            onRowClick={setSelected}
            empty={
              <EmptyState
                icon={<FiKey />}
                title={hasFilters ? "No matches" : "No entitlements yet"}
                description={
                  hasFilters
                    ? "No access matches these IDs."
                    : "Access appears here after a purchase or a grant."
                }
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            }
            columns={[
              {
                key: "product",
                header: "Product",
                render: (item) => <Reference kind="product" reference={references.products[item.productId]} />,
              },
              {
                key: "customer",
                header: "Customer",
                render: (item) => <Reference kind="customer" reference={references.customers[item.customerId]} />,
              },
              { key: "status", header: "Status", render: (item) => <AdminEntitlementStatus status={item.status} /> },
              {
                key: "source",
                header: "Source",
                render: (item) => (item.grantSource === "ORDER" ? "Purchase" : "Admin grant"),
              },
              {
                key: "expires",
                header: "Expires",
                render: (item) => (item.expiresAt ? formatCommerceDate(item.expiresAt) : "Never"),
              },
            ]}
          />
          {validFilters && !entitlements.error && entitlements.data.totalPages > 1 ? (
            <div className={frame.pagination}>
              <Pagination
                page={entitlements.data.page}
                pageCount={entitlements.data.totalPages}
                total={entitlements.data.totalItems}
                pageSize={entitlements.data.pageSize}
                onChange={changePage}
              />
            </div>
          ) : null}
        </div>
      </div>

      {grantOpen ? (
        <GrantEntitlementDialog
          defaults={{ customerId, productId }}
          onClose={() => setGrantOpen(false)}
          onSuccess={() => done("Access granted", "The list has been refreshed.")}
          onVerify={() => needsCheck("We couldn't confirm the grant. The list has been refreshed.")}
        />
      ) : null}
      {selected ? (
        <EntitlementDetailDrawer
          entitlement={selected}
          customerReference={references.customers[selected.customerId]}
          productReference={references.products[selected.productId]}
          onClose={() => setSelected(null)}
          onRevoke={() => {
            setRevokeTarget(selected);
            setSelected(null);
          }}
        />
      ) : null}
      {revokeTarget ? (
        <RevokeEntitlementDialog
          entitlement={revokeTarget}
          customerReference={references.customers[revokeTarget.customerId]}
          productReference={references.products[revokeTarget.productId]}
          onClose={() => setRevokeTarget(null)}
          onSuccess={() => done("Access revoked", "The customer can no longer run this product.")}
          onVerify={(conflict) =>
            needsCheck(
              conflict
                ? "Someone else changed this access. The list has been refreshed."
                : "We couldn't confirm the revoke. The list has been refreshed.",
            )
          }
        />
      ) : null}
    </div>
  );
}
