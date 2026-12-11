import { useState } from "react";
import { FiPause, FiPlay, FiRefreshCw } from "react-icons/fi";
import { Link, useLocation, useParams } from "react-router-dom";
import { Alert, Button, Card, PageHeader, useToast } from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { formatVndAmount } from "@/features/commerce/model/money";
import SafeProductContent from "@/features/marketplace/components/SafeProductContent";
import { buildMarketplaceImageUrl } from "@/features/marketplace/utils/marketplaceMedia";
import { ErrorState, LoadingState } from "../components/GovernanceState";
import AdminProductImage from "../components/AdminProductImage";
import ProductModerationDialog from "../components/ProductModerationDialog";
import { ProductFrame, ProductSubnav } from "../components/ProductFrame";
import StatusBadge from "../components/StatusBadge";
import {
  useAdminProduct,
  useAdminProductPublisher,
  useAdminProductRelease,
} from "../hooks/useAdminProductGovernance";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "./ProductGovernance.module.css";

const when = (value) => (value ? formatCommerceDate(value, { withTime: true }) : "—");

export default function AdminProductDetailPage() {
  const { productId } = useParams();
  const location = useLocation();
  const toast = useToast();
  const productState = useAdminProduct(productId);
  const currentReleaseState = useAdminProductRelease(
    productId,
    productState.data?.currentReleaseId,
    { enabled: Boolean(productState.data?.currentReleaseId) },
  );
  const publisherState = useAdminProductPublisher(productState.data?.publisherAccountId, {
    enabled: Boolean(productState.data?.publisherAccountId),
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const product = productState.data;
  const backTo = location.state?.from || "/admin/products";

  if (productState.loading || productState.error || !product) {
    return (
      <ProductFrame backTo={backTo} backLabel="Product Releases">
        {productState.error ? (
          <ErrorState error={productState.error} onRetry={productState.refetch} />
        ) : (
          <LoadingState label="Loading product…" />
        )}
      </ProductFrame>
    );
  }

  const canModerate = product.status === "ACTIVE" || product.status === "SUSPENDED";
  const refresh = () => {
    productState.refetch();
    currentReleaseState.refetch();
  };
  const handleSuccess = (message) => {
    setDialogOpen(false);
    toast.success(message);
    refresh();
  };

  return (
    <ProductFrame backTo={backTo} backLabel="Product Releases">
      <PageHeader
        title={
          <span className={styles.heading}>
            <AdminProductImage product={product} size="medium" />
            {product.name || "Untitled product"}
          </span>
        }
        description={product.shortDescription || "No short description."}
        meta={
          <span className={frame.badges}>
            <StatusBadge status={product.status} />
            {currentReleaseState.data ? (
              <span className={frame.sub}>Current release v{currentReleaseState.data.version}</span>
            ) : null}
          </span>
        }
        actions={
          <>
            <Button variant="secondary" leftIcon={<FiRefreshCw />} onClick={refresh}>
              Refresh
            </Button>
            {canModerate ? (
              <Button
                variant={product.status === "ACTIVE" ? "danger" : "primary"}
                leftIcon={product.status === "ACTIVE" ? <FiPause /> : <FiPlay />}
                onClick={() => setDialogOpen(true)}
              >
                {product.status === "ACTIVE" ? "Suspend" : "Reactivate"}
              </Button>
            ) : null}
          </>
        }
      />

      <ProductSubnav productId={product.id} active="overview" listFrom={backTo} />

      {product.status === "SUSPENDED" && product.statusReason ? (
        <Alert tone="warning" title="Suspended">
          {product.statusReason}
        </Alert>
      ) : null}

      <div className={styles.grid2}>
        <Card title="Details">
          <dl className={frame.facts}>
            <div>
              <dt>Slug</dt>
              <dd className={frame.mono}>{product.slug || "—"}</dd>
            </div>
            <div>
              <dt>Publisher</dt>
              <dd>
                <Link to={`/admin/publishers/${product.publisherAccountId}`}>
                  {publisherState.data?.profile?.fullName ||
                    publisherState.data?.user?.username ||
                    "Unknown publisher"}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Project</dt>
              <dd>
                {product.project.name || "Untitled project"}{" "}
                <span className={frame.sub}>({product.project.status.toLowerCase()})</span>
              </dd>
            </div>
            <div>
              <dt>Current release</dt>
              <dd>
                {currentReleaseState.data ? (
                  <Link to={`/admin/products/${product.id}/releases/${currentReleaseState.data.id}`}>
                    v{currentReleaseState.data.version}
                  </Link>
                ) : currentReleaseState.loading ? (
                  "…"
                ) : (
                  "None"
                )}
              </dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{when(product.createdAt)}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{when(product.updatedAt)}</dd>
            </div>
            {product.suspendedAt ? (
              <div>
                <dt>Suspended</dt>
                <dd>{when(product.suspendedAt)}</dd>
              </div>
            ) : null}
          </dl>
        </Card>

        <Card title="Pricing">
          {product.offers.length ? (
            <ul className={styles.offers}>
              {product.offers.map((offer) => (
                <li key={offer.id}>
                  <span className={frame.stack}>
                    <strong>{offer.type === "SUBSCRIPTION" ? "Subscription" : "One-time"}</strong>
                    <span className={frame.sub}>
                      {offer.durationDays ? `${offer.durationDays} days` : "No expiry"}
                    </span>
                  </span>
                  <strong>{formatVndAmount(offer.priceAmount)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className={frame.muted}>No offers.</p>
          )}
        </Card>
      </div>

      <Card title="Listing">
        <div className={frame.stackLg}>
          <div>
            <h3 className={frame.sectionTitle}>Description</h3>
            {product.description ? (
              <SafeProductContent value={product.description} className={styles.rich} />
            ) : (
              <p className={frame.muted}>None.</p>
            )}
          </div>
          <div>
            <h3 className={frame.sectionTitle}>How to use</h3>
            {product.usageInstructions ? (
              <SafeProductContent value={product.usageInstructions} className={styles.rich} />
            ) : (
              <p className={frame.muted}>None.</p>
            )}
          </div>
          <div>
            <h3 className={frame.sectionTitle}>Images ({product.media.length})</h3>
            {product.media.length ? (
              <div className={styles.media}>
                {[...product.media]
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((media) => (
                    <figure key={media.id}>
                      <img
                        src={buildMarketplaceImageUrl(media.staticId, "medium")}
                        alt={media.altText || `${media.type.toLowerCase()} image`}
                      />
                      <figcaption>
                        <strong>{media.type.charAt(0) + media.type.slice(1).toLowerCase()}</strong>
                        {media.altText ? ` · ${media.altText}` : " · no alt text"}
                      </figcaption>
                    </figure>
                  ))}
              </div>
            ) : (
              <p className={frame.muted}>No images.</p>
            )}
          </div>
        </div>
      </Card>

      {dialogOpen ? (
        <ProductModerationDialog
          product={product}
          currentRelease={currentReleaseState.data}
          currentReleaseLoading={currentReleaseState.loading}
          onClose={() => setDialogOpen(false)}
          onSuccess={handleSuccess}
          onVerify={refresh}
        />
      ) : null}
    </ProductFrame>
  );
}
