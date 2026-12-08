import { useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Table } from "@/common/components/ui";
import AccountLayout from "@/features/profile/components/account/AccountLayout";
import CommercePagination from "../components/CommercePagination";
import { CommerceEmpty, CommerceError } from "../components/CommercePageState";
import OrderStatusBadge from "../components/OrderStatusBadge";
import ProductStatusBadge from "../components/ProductStatusBadge";
import { useMyOrders } from "../hooks/useMyOrders";
import { formatCommerceDate } from "../model/date";
import { formatVndAmount } from "../model/money";
import { buildCommercePageSearch, parseCommercePage } from "../model/pagination";
import styles from "../components/CommercePages.module.css";

const PAGE_SIZE = 10;

const offerLabel = (snapshot) =>
  snapshot.offerType === "ONE_TIME" ? "Lifetime" : `${snapshot.durationDays} days`;

export default function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseCommercePage(searchParams.get("page") ?? "1");
  const orders = useMyOrders({ page, limit: PAGE_SIZE });
  const normalizedSearch = useMemo(() => buildCommercePageSearch(page), [page]);
  const { data, loading, error } = orders;

  useEffect(() => {
    if (normalizedSearch.toString() !== searchParams.toString()) {
      setSearchParams(normalizedSearch, { replace: true });
    }
  }, [normalizedSearch, searchParams, setSearchParams]);

  useEffect(() => {
    if (!loading && !error && page > 1 && (data.totalPages === 0 || page > data.totalPages)) {
      setSearchParams(new URLSearchParams(), { replace: true });
    }
  }, [data.totalPages, error, loading, page, setSearchParams]);

  const changePage = (nextPage) => {
    setSearchParams(buildCommercePageSearch(nextPage));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const unauthorized = error?.status === 401;

  return (
    <AccountLayout>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Orders</h2>
          <p className={styles.sectionText}>
            Every purchase with the price and access terms locked in when you paid.
          </p>
        </div>
        {!loading && !error ? (
          <span className={styles.muted}>
            {data.totalItems} {data.totalItems === 1 ? "order" : "orders"}
          </span>
        ) : null}
      </div>

      {unauthorized ? (
        <CommerceError error={error} returnTo="/orders" />
      ) : (
        <Table
          caption="Your orders"
          loading={loading}
          error={error ? error.message : undefined}
          onRetry={orders.refetch}
          rows={data.items}
          onRowClick={(order) => navigate(`/orders/${order.id}`)}
          empty={
            <CommerceEmpty
              title="No orders yet"
              message="Your purchases will appear here."
              actionLabel="Browse Marketplace"
            />
          }
          columns={[
            {
              key: "product",
              header: "Product",
              render: (order) => (
                <span className={styles.cellStack}>
                  <strong>{order.product?.name?.trim() || "Unavailable product"}</strong>
                  <ProductStatusBadge status={order.product?.status} />
                </span>
              ),
            },
            {
              key: "createdAt",
              header: "Date",
              render: (order) => formatCommerceDate(order.createdAt, { withTime: true }),
            },
            { key: "plan", header: "Plan", render: (order) => offerLabel(order.offerSnapshot) },
            { key: "status", header: "Status", render: (order) => <OrderStatusBadge status={order.status} /> },
            {
              key: "totalAmount",
              header: "Total",
              align: "right",
              mono: true,
              render: (order) => formatVndAmount(order.totalAmount),
            },
          ]}
        />
      )}

      {!loading && !error ? (
        <div className={styles.paginationRow}>
          <CommercePagination
            page={data.page}
            totalPages={data.totalPages}
            loading={loading}
            onPageChange={changePage}
          />
        </div>
      ) : null}
    </AccountLayout>
  );
}
