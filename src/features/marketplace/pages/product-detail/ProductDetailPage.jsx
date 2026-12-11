import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiBox,
  FiCalendar,
  FiChevronRight,
  FiCode,
  FiRefreshCw,
  FiShield,
  FiUser,
} from "react-icons/fi";
import PurchaseConfirmationDialog from "@/features/commerce/components/PurchaseConfirmationDialog";
import { useProductAccess } from "@/features/commerce/hooks/useProductAccess";
import { usePurchase } from "@/features/commerce/hooks/usePurchase";
import { useAuthStore } from "@/features/auth/store/authStore";
import ProductReportEntry from "@/features/reports/ProductReportEntry";
import TopUpModal from "@/features/profile/components/top-up/TopUpModal";
import LicenseTier from "../../components/LicenseTier";
import { spendableBalance } from "@/features/commerce/model/money";
import PricingPanel from "../../components/PricingPanel";
import ProductMediaGallery from "../../components/ProductMediaGallery";
import SafeProductContent from "../../components/SafeProductContent";
import { useMarketplaceProduct } from "../../hooks/useMarketplaceProduct";
import { isUuid } from "../../model/marketplaceContract";
import {
  buildMarketplaceImageUrl,
  selectMarketplaceMedia,
} from "../../utils/marketplaceMedia";
import styles from "./ProductDetailPage.module.css";

const formatPublishedDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Publication date unavailable";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
};

const findDefaultOffer = (product) =>
  product.offers.find(
    (offer) =>
      offer.type === "SUBSCRIPTION" &&
      offer.priceAmount === product.minimumSubscriptionOffer.priceAmount &&
      offer.durationDays === product.minimumSubscriptionOffer.durationDays,
  ) ?? product.offers[0] ?? null;

function ProductIcon({ product }) {
  const [failed, setFailed] = useState(false);
  const icon = selectMarketplaceMedia(product.media).icon;
  if (!icon || failed) return <FiBox aria-hidden="true" />;
  return (
    <img
      src={buildMarketplaceImageUrl(icon.staticId, "small")}
      alt=""
      onError={() => setFailed(true)}
    />
  );
}

// `capabilities === null` nghĩa là backend chưa hề báo quyền (bản chưa có spec 015), khác hẳn
// mảng rỗng là "đã báo, không cần quyền nào". Trường hợp đó không hiện gì, vì dựng cảnh báo
// trên một thứ chưa từng được báo là cảnh báo sai trên mọi sản phẩm.
function PermissionsSection({ capabilities, unknown }) {
  if (capabilities === null) return null;

  const sensitive = capabilities.some((capability) => capability.isSensitive);

  return (
    <section className={styles.requirements} aria-labelledby="permissions-heading">
      <div className={styles.sectionHeading}>
        <span>Device access</span>
        <h2 id="permissions-heading">Permissions this product needs</h2>
      </div>

      {unknown || sensitive ? (
        <div className={styles.permissionAlert} role="note">
          <FiAlertTriangle aria-hidden="true" />
          <div>
            <strong>
              {unknown
                ? "We could not determine what this product will access"
                : "This product requests sensitive access to your device"}
            </strong>
            <p>
              {unknown
                ? "Treat it as if it can control your device. Contact the publisher before you buy."
                : "Review the list below before you buy. It runs on your own device."}
            </p>
          </div>
        </div>
      ) : null}

      {!unknown && capabilities.length === 0 ? (
        <p className={styles.muted}>This product does not request any device access.</p>
      ) : null}

      {capabilities.length > 0 ? (
        <ul className={styles.permissionList}>
          {capabilities.map((capability) => (
            <li key={capability.code}>
              {capability.isSensitive ? (
                <FiAlertTriangle className={styles.permissionSensitive} aria-hidden="true" />
              ) : (
                <FiShield aria-hidden="true" />
              )}
              <div>
                <strong>{capability.name}</strong>
                {capability.description ? <p>{capability.description}</p> : null}
              </div>
              {capability.isSensitive ? (
                <span className={styles.permissionTag}>Sensitive</span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function DetailState({ title, message, retryable, onRetry }) {
  return (
    <main className={styles.statePage}>
      <div className={styles.stateCard} role="alert">
        <FiAlertTriangle aria-hidden="true" />
        <h1>{title}</h1>
        <p>{message}</p>
        <div className={styles.stateActions}>
          <Link to="/"><FiArrowLeft aria-hidden="true" /> Marketplace</Link>
          {retryable ? (
            <button type="button" onClick={onRetry}>
              <FiRefreshCw aria-hidden="true" /> Try again
            </button>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export default function ProductDetailPage() {
  const { productId = "" } = useParams();
  const validProductId = isUuid(productId);
  const { data: product, loading, error, refetch } = useMarketplaceProduct(
    validProductId ? productId : null,
  );
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const {
    activeEntitlements,
    currentOrder,
    loading: accessLoading,
    error: accessError,
    refetch: refetchProductAccess,
  } = useProductAccess({
    productId: validProductId ? productId : null,
    enabled: isAuthenticated,
  });
  const purchase = usePurchase({
    productId,
    offers: product?.offers ?? [],
    refetchProduct: refetch,
    activeEntitlements,
  });

  useEffect(() => {
    const previousTitle = document.title;
    if (product) document.title = `${product.name} · A2MaTeX Marketplace`;
    return () => {
      document.title = previousTitle;
    };
  }, [product]);

  if (!validProductId) {
    return (
      <DetailState
        title="Invalid product link"
        message="This marketplace link does not contain a valid product identifier."
        retryable={false}
      />
    );
  }

  if (loading && !product) {
    return (
      <main className={styles.page} aria-busy="true" aria-label="Loading product">
        <div className={styles.container}>
          <div className={styles.loadingLine} />
          <div className={styles.loadingLayout}>
            <div className={styles.loadingMain} />
            <div className={styles.loadingSide} />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    const notFound = error?.status === 404 || error?.code === "Error.ProductNotFound";
    return (
      <DetailState
        title={notFound ? "Product unavailable" : "Unable to load product"}
        message={error?.message ?? "This product is not available in the marketplace."}
        retryable={Boolean(error?.retryable)}
        onRetry={refetch}
      />
    );
  }

  const defaultOffer = findDefaultOffer(product);
  const currentOfferId = currentOrder?.productOfferId ?? null;
  const selectedOffer =
    product.offers.find((offer) => offer.id === selectedOfferId) ??
    product.offers.find((offer) => offer.id === currentOfferId) ??
    defaultOffer;
  const publishedAt = formatPublishedDate(product.currentRelease.publishedAt);
  const productIcon = selectMarketplaceMedia(product.media).icon;

  return (
    <main className={styles.page}>
      <div className={styles.ambient} aria-hidden="true" />
      <div className={styles.container}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to="/">Marketplace</Link>
          <FiChevronRight aria-hidden="true" />
          <span aria-current="page">{product.name}</span>
        </nav>

        <header className={styles.heroCard}>
          <div className={styles.productIcon}><ProductIcon product={product} /></div>
          <div className={styles.heroCopy}>
            <div className={styles.badges}>
              <span>v{product.currentRelease.version}</span>
              <span className={styles.publicBadge}>Published</span>
            </div>
            <h1>{product.name}</h1>
            <p>{product.shortDescription}</p>
            <div className={styles.metaRow}>
              <Link
                className={styles.publisherLink}
                to={`/publishers/${encodeURIComponent(product.publisher.username)}`}
              >
                <FiUser aria-hidden="true" /> {product.publisher.displayName}{" "}
                <small>@{product.publisher.username}</small>
              </Link>
              <span><FiCalendar aria-hidden="true" /> {publishedAt}</span>
            </div>
          </div>
          {isAuthenticated ? (
            <ProductReportEntry
              key={`${user?.id ?? ""}:${product.id}`}
              product={{
                id: product.id,
                name: product.name,
                publisher: product.publisher.displayName || product.publisher.username,
                thumbnail: productIcon ? buildMarketplaceImageUrl(productIcon.staticId, "small") : null,
              }}
              purchaseRevision={currentOrder?.id ?? ""}
            />
          ) : null}
        </header>

        <div className={selectedOffer ? styles.layout : styles.singleLayout}>
          <div className={styles.mainColumn}>
            <ProductMediaGallery media={product.media} productName={product.name} />

            <section className={styles.requirements} aria-labelledby="requirements-heading">
              <div className={styles.sectionHeading}>
                <span>Compatibility</span>
                <h2 id="requirements-heading">Release requirements</h2>
              </div>
              <div className={styles.requirementGrid}>
                <div><FiCode aria-hidden="true" /><span>Launcher</span><strong>{product.currentRelease.minimumLauncherVersion}+</strong></div>
                <div><FiCode aria-hidden="true" /><span>Runtime</span><strong>{product.currentRelease.minimumRuntimeVersion}+</strong></div>
              </div>
            </section>

            <PermissionsSection
              capabilities={product.requiredCapabilities}
              unknown={product.requiredCapabilitiesUnknown}
            />

            <section className={styles.contentCard} aria-labelledby="description-heading">
              <div className={styles.sectionHeading}>
                <span>About this product</span>
                <h2 id="description-heading">Description</h2>
              </div>
              <SafeProductContent value={product.description} className={styles.richContent} />
            </section>

            {product.usageInstructions?.trim() ? (
              <section className={styles.contentCard} aria-labelledby="usage-heading">
                <div className={styles.sectionHeading}>
                  <span>Getting started</span>
                  <h2 id="usage-heading">Usage instructions</h2>
                </div>
                <SafeProductContent value={product.usageInstructions} className={styles.richContent} />
              </section>
            ) : null}

            {product.offers.length > 0 ? (
              <section className={styles.offerCard} aria-label="Product offers">
                <LicenseTier
                  offers={product.offers}
                  selectedOfferId={selectedOffer.id}
                  onSelect={setSelectedOfferId}
                  currentOfferId={currentOfferId}
                />
              </section>
            ) : (
              <section className={styles.contentCard}>
                <h2>No public offers</h2>
                <p className={styles.muted}>The publisher has not made an access offer available.</p>
              </section>
            )}
          </div>

          {selectedOffer ? (
            <div className={styles.sidebar}>
              <PricingPanel
                offer={selectedOffer}
                productId={product.id}
                purchase={purchase}
                isAuthenticated={isAuthenticated}
                balance={spendableBalance(user)}
                activeEntitlements={activeEntitlements}
                currentOfferId={currentOfferId}
                accessLoading={accessLoading}
                accessError={accessError}
                onRetryAccess={refetchProductAccess}
              />
            </div>
          ) : null}
        </div>
      </div>

      <PurchaseConfirmationDialog
        product={product}
        purchase={purchase}
        balance={spendableBalance(user)}
        returnTo={`/products/${product.id}`}
      />

      {purchase.topUpOpen ? (
        <TopUpModal
          // CỐ Ý là ví mua hàng, KHÔNG phải tổng: TopUpModal so số dư cũ với mới để biết
          // tiền đã về chưa. Đưa tổng vào đây là nó báo "đã nạp xong" ngay lập tức.
          balance={user?.balance ?? "0"}
          // Con số HIỂN THỊ thì là tổng, để khớp với "Available balance" ở dialog ngay dưới.
          displayBalance={spendableBalance(user)}
          onClose={purchase.closeTopUp}
          onBalanceChanged={purchase.markTopUpCompleted}
        />
      ) : null}
    </main>
  );
}
