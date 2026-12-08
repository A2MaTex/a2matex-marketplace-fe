import { Link, useParams } from "react-router-dom";
import { Breadcrumbs, Card } from "@/common/components/ui";
import AccountLayout from "@/features/profile/components/account/AccountLayout";
import { CommerceError, CommerceLoading } from "../components/CommercePageState";
import OrderStatusBadge from "../components/OrderStatusBadge";
import ProductStatusBadge from "../components/ProductStatusBadge";
import { useOrderDetail } from "../hooks/useOrderDetail";
import { formatCommerceDate } from "../model/date";
import { formatVndAmount } from "../model/money";
import styles from "../components/CommercePages.module.css";

const offerTypeLabel = (type) => (type === "ONE_TIME" ? "One-time payment" : "Subscription");

export default function OrderDetailPage() {
  const { orderId = "" } = useParams();
  const order = useOrderDetail(orderId);
  const data = order.data;
  const productName = data?.product?.name?.trim() || "Unavailable product";

  return (
    <AccountLayout>
      <Breadcrumbs
        items={[{ label: "Orders", to: "/orders" }, { label: data ? productName : "Order" }]}
      />

      <div className={styles.detailBody}>
        {order.loading ? <CommerceLoading label="Loading order" rows={2} /> : null}
        {!order.loading && order.error ? (
          <CommerceError
            error={order.error}
            onRetry={order.error.status === 404 ? null : order.refetch}
            returnTo={`/orders/${orderId}`}
          />
        ) : null}

        {!order.loading && !order.error && data ? (
          <>
            <div className={styles.detailHeader}>
              <div>
                <h2 className={styles.sectionTitle}>{productName}</h2>
                <p className={styles.sectionText}>
                  Order <span className={styles.mono}>{data.id}</span>
                </p>
              </div>
              <div className={styles.badges}>
                <ProductStatusBadge status={data.product.status} />
                <OrderStatusBadge status={data.status} />
              </div>
            </div>

            <div className={styles.detailGrid}>
              <Card title="Payment">
                <dl className={styles.detailList}>
                  <div>
                    <dt>Paid on</dt>
                    <dd>{formatCommerceDate(data.createdAt, { withTime: true })}</dd>
                  </div>
                  <div>
                    <dt>Unit price</dt>
                    <dd className={styles.mono}>{formatVndAmount(data.unitPriceAmount)}</dd>
                  </div>
                  <div className={styles.total}>
                    <dt>Total paid</dt>
                    <dd className={styles.mono}>{formatVndAmount(data.totalAmount)}</dd>
                  </div>
                </dl>
              </Card>

              <Card title="Plan at time of purchase">
                <dl className={styles.detailList}>
                  <div>
                    <dt>Product</dt>
                    <dd>
                      <Link className={styles.link} to={`/products/${data.product.id}`}>
                        {productName}
                      </Link>
                    </dd>
                  </div>
                  <div>
                    <dt>Plan</dt>
                    <dd>{offerTypeLabel(data.offerSnapshot.offerType)}</dd>
                  </div>
                  <div>
                    <dt>Access period</dt>
                    <dd>
                      {data.offerSnapshot.offerType === "ONE_TIME"
                        ? "Lifetime"
                        : `${data.offerSnapshot.durationDays} days`}
                    </dd>
                  </div>
                  <div>
                    <dt>Listed price</dt>
                    <dd className={styles.mono}>{formatVndAmount(data.offerSnapshot.priceAmount)}</dd>
                  </div>
                </dl>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </AccountLayout>
  );
}
